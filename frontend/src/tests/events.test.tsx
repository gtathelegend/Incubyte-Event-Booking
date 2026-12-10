import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { bookingsApi } from "../api/bookings";
import { ApiError, TOKEN_STORAGE_KEY } from "../api/client";
import { eventsApi } from "../api/events";
import type { EventItem } from "../types/api";

vi.mock("../api/events", () => ({
  eventsApi: {
    list: vi.fn(),
    search: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("../api/bookings", () => ({
  bookingsApi: {
    bookEvent: vi.fn(),
    addSeats: vi.fn(),
    getMyBookings: vi.fn().mockResolvedValue([]),
    cancelBooking: vi.fn(),
  },
}));

function makeFakeJwt(role: "user" | "admin" = "user"): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = btoa(JSON.stringify({ sub: "user-1", role, exp }));
  return `${header}.${payload}.sig`;
}

const sampleEvents: EventItem[] = [
  {
    id: "ev-1",
    event_code: "EVT-101",
    name: "React Summit",
    venue: "San Francisco Hall",
    category: "Technology",
    event_datetime: "2027-06-15T18:00:00Z",
    ticket_price: "99.00",
    total_seats: 100,
    available_seats: 12,
    description: "Frontend engineering conference",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "ev-2",
    event_code: "EVT-202",
    name: "Jazz Nights",
    venue: "Blue Note",
    category: "Music",
    event_datetime: "2027-07-01T20:00:00Z",
    ticket_price: "45.00",
    total_seats: 50,
    available_seats: 5,
    description: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

describe("Event Discovery, Search & Booking Flow", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(TOKEN_STORAGE_KEY, makeFakeJwt("user"));
    vi.clearAllMocks();
  });

  it("shows loading state, renders event cards, and handles empty & error states", async () => {
    let resolveFirst!: (val: EventItem[]) => void;
    vi.mocked(eventsApi.list).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        })
    );

    render(
      <MemoryRouter initialEntries={["/events"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
    resolveFirst(sampleEvents);

    expect(await screen.findByText("React Summit")).toBeInTheDocument();
    expect(screen.getByText("EVT-101")).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();
    expect(screen.getByText("Jazz Nights")).toBeInTheDocument();

    // Empty state
    vi.mocked(eventsApi.list).mockResolvedValueOnce([]);
    render(
      <MemoryRouter initialEntries={["/events"]}>
        <App />
      </MemoryRouter>
    );
    expect(await screen.findByText(/no events available/i)).toBeInTheDocument();

    // Error state
    vi.mocked(eventsApi.list).mockRejectedValueOnce(new ApiError(500, "Failed to load events."));
    render(
      <MemoryRouter initialEntries={["/events"]}>
        <App />
      </MemoryRouter>
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(/failed to load events/i);
  });

  it("searches with combined filters, clears filters, and paginates", async () => {
    const user = userEvent.setup();
    const fullPage = Array.from({ length: 12 }, (_, idx) => ({
      ...sampleEvents[0],
      id: `ev-page-${idx}`,
      event_code: `EVT-P-${idx}`,
      name: idx === 0 ? "React Summit" : `Conf ${idx}`,
    }));
    vi.mocked(eventsApi.list).mockResolvedValue(fullPage);
    vi.mocked(eventsApi.search).mockResolvedValue([sampleEvents[1]]);

    render(
      <MemoryRouter initialEntries={["/events"]}>
        <App />
      </MemoryRouter>
    );
    expect(await screen.findByText("React Summit")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search by name/i), "Jazz");
    await user.type(screen.getByLabelText(/category/i), "Music");

    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Jazz",
          category: "Music",
        })
      );
    });
    expect(await screen.findByText("Jazz Nights")).toBeInTheDocument();
    expect(screen.queryByText("React Summit")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    await waitFor(() => {
      expect(screen.getByText("React Summit")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(eventsApi.list).toHaveBeenCalledWith(12, 12);
    });
  });

  it("validates booking quantity, books tickets, handles API errors, and refreshes availability", async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.list)
      .mockResolvedValueOnce(sampleEvents)
      .mockResolvedValueOnce([
        sampleEvents[0],
        { ...sampleEvents[1], available_seats: 3 },
      ]);
    vi.mocked(bookingsApi.bookEvent)
      .mockRejectedValueOnce(new ApiError(409, "Only 1 seat(s) available."))
      .mockResolvedValueOnce({
        id: "bk-1",
        user_id: "user-1",
        event_id: "ev-2",
        tickets: 2,
        total_price: "90.00",
        booked_at: new Date().toISOString(),
        status: "confirmed",
        cancelled_at: null,
      });

    render(
      <MemoryRouter initialEntries={["/events"]}>
        <App />
      </MemoryRouter>
    );

    const bookButtons = await screen.findAllByRole("button", { name: /book tickets/i });
    await user.click(bookButtons[1]); // Jazz Nights (5 available, $45.00)

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, "6");
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    expect(screen.getByText(/cannot exceed 5 available seats/i)).toBeInTheDocument();
    expect(bookingsApi.bookEvent).not.toHaveBeenCalled();

    await user.clear(qtyInput);
    await user.type(qtyInput, "2");
    expect(screen.getByText(/\$90\.00/)).toBeInTheDocument();

    // First API call fails with 409
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/only 1 seat/i);

    // Second API call succeeds and refreshes event availability
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(/booking confirmed/i);
    expect(await screen.findByText(/3 seats left/i)).toBeInTheDocument();
  });
});

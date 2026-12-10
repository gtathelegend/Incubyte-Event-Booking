import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { bookingsApi } from "../api/bookings";
import { ApiError, TOKEN_STORAGE_KEY } from "../api/client";
import type { BookingHistoryItem } from "../types/api";

vi.mock("../api/bookings", () => ({
  bookingsApi: {
    bookEvent: vi.fn(),
    addSeats: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

vi.mock("../api/events", () => ({
  eventsApi: {
    list: vi.fn().mockResolvedValue([]),
    search: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

function makeFakeJwt(role: "user" | "admin" = "user"): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = btoa(JSON.stringify({ sub: "user-1", role, exp }));
  return `${header}.${payload}.sig`;
}

const sampleBookings: BookingHistoryItem[] = [
  {
    id: "bk-1",
    user_id: "user-1",
    event_id: "ev-1",
    tickets: 2,
    total_price: "150.00",
    booked_at: "2026-12-10T10:00:00Z",
    status: "confirmed",
    cancelled_at: null,
    event: {
      id: "ev-1",
      event_code: "EVT-101",
      name: "React Summit",
      venue: "San Francisco Hall",
      category: "Technology",
      event_datetime: "2027-06-15T18:00:00Z",
      ticket_price: "99.00",
    },
  },
  {
    id: "bk-2",
    user_id: "user-1",
    event_id: "ev-2",
    tickets: 1,
    total_price: "45.00",
    booked_at: "2026-12-09T10:00:00Z",
    status: "cancelled",
    cancelled_at: "2026-12-09T12:00:00Z",
    event: {
      id: "ev-2",
      event_code: "EVT-202",
      name: "Jazz Nights",
      venue: "Blue Note",
      category: "Music",
      event_datetime: "2027-07-01T20:00:00Z",
      ticket_price: "45.00",
    },
  },
];

describe("My Bookings & Cancellation", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(TOKEN_STORAGE_KEY, makeFakeJwt("user"));
    vi.clearAllMocks();
  });

  it("renders booking history with stored total_price, distinct statuses, and empty state", async () => {
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValueOnce(sampleBookings);

    render(
      <MemoryRouter initialEntries={["/bookings"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("React Summit")).toBeInTheDocument();
    expect(screen.getByText("EVT-101")).toBeInTheDocument();
    // Stored total_price ($150.00), NOT 2 * $99.00 ($198.00)
    expect(screen.getByText("$150.00")).toBeInTheDocument();
    expect(screen.getByText("confirmed")).toBeInTheDocument();
    expect(screen.getByText("cancelled")).toBeInTheDocument();

    // Only 1 cancel button (for the confirmed booking, not the cancelled one)
    expect(screen.getAllByRole("button", { name: /cancel booking/i })).toHaveLength(1);

    // Empty state
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValueOnce([]);
    render(
      <MemoryRouter initialEntries={["/bookings"]}>
        <App />
      </MemoryRouter>
    );
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });

  it("confirms cancellation through a dialog, handles failure and success", async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.getMyBookings)
      .mockResolvedValueOnce(sampleBookings)
      .mockResolvedValueOnce([
        { ...sampleBookings[0], status: "cancelled", cancelled_at: "2026-12-10T11:00:00Z" },
        sampleBookings[1],
      ]);
    vi.mocked(bookingsApi.cancelBooking)
      .mockRejectedValueOnce(new ApiError(409, "Cannot cancel a booking after the event has started."))
      .mockResolvedValueOnce({
        ...sampleBookings[0],
        status: "cancelled",
        cancelled_at: "2026-12-10T11:00:00Z",
      });

    render(
      <MemoryRouter initialEntries={["/bookings"]}>
        <App />
      </MemoryRouter>
    );

    const cancelBtn = await screen.findByRole("button", { name: /cancel booking/i });
    await user.click(cancelBtn);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /confirm cancellation/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/after the event has started/i);

    await user.click(screen.getByRole("button", { name: /cancel booking/i }));
    await user.click(screen.getByRole("button", { name: /confirm cancellation/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/booking cancelled/i);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /cancel booking/i })).not.toBeInTheDocument();
    });
  });
});

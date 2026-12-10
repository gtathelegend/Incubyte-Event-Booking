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
    search: vi.fn().mockResolvedValue([]),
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

function makeFakeJwt(role: "user" | "admin"): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = btoa(JSON.stringify({ sub: "admin-1", role, exp }));
  return `${header}.${payload}.sig`;
}

const sampleEvent: EventItem = {
  id: "ev-1",
  event_code: "ADM-101",
  name: "Cloud Expo",
  venue: "Expo Center",
  category: "Technology",
  event_datetime: "2027-08-10T10:00:00Z",
  ticket_price: "120.00",
  total_seats: 100,
  available_seats: 85,
  description: "Cloud architecture summit",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

describe("Admin Dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("denies regular users access to admin dashboard", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeFakeJwt("user"));
    vi.mocked(eventsApi.list).mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: /discover events/i })).toBeInTheDocument();
  });

  it("creates, edits, adds seats, and deletes events with confirmation and error handling", async () => {
    const user = userEvent.setup();
    localStorage.setItem(TOKEN_STORAGE_KEY, makeFakeJwt("admin"));
    vi.mocked(eventsApi.list).mockResolvedValue([sampleEvent]);
    vi.mocked(eventsApi.create).mockResolvedValue({
      ...sampleEvent,
      id: "ev-2",
      event_code: "ADM-202",
      name: "AI Live",
    });
    vi.mocked(eventsApi.update).mockResolvedValue({
      ...sampleEvent,
      name: "Cloud Expo Updated",
    });
    vi.mocked(bookingsApi.addSeats).mockResolvedValue({
      ...sampleEvent,
      total_seats: 125,
      available_seats: 110,
    });
    vi.mocked(eventsApi.remove)
      .mockRejectedValueOnce(new ApiError(409, "Cannot delete an event with existing bookings."))
      .mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Cloud Expo")).toBeInTheDocument();
    expect(screen.getByText("85 / 100")).toBeInTheDocument();

    // Create event (no available_seats field exposed)
    await user.click(screen.getByRole("button", { name: /create event/i }));
    expect(screen.queryByLabelText(/available seats/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/event code/i), "ADM-202");
    await user.type(screen.getByLabelText(/^name$/i), "AI Live");
    await user.type(screen.getByLabelText(/venue/i), "Main Hall");
    await user.type(screen.getByLabelText(/category/i), "Technology");
    await user.type(screen.getByLabelText(/event date/i), "2027-09-01T14:00");
    await user.type(screen.getByLabelText(/ticket price/i), "99.00");
    await user.type(screen.getByLabelText(/total seats/i), "50");
    await user.click(screen.getByRole("button", { name: /save event/i }));

    await waitFor(() => {
      expect(eventsApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          event_code: "ADM-202",
          name: "AI Live",
          total_seats: 50,
        })
      );
    });

    // Edit event
    await user.click(screen.getByRole("button", { name: /edit/i }));
    const nameInput = screen.getByLabelText(/^name$/i);
    await user.clear(nameInput);
    await user.type(nameInput, "Cloud Expo Updated");
    await user.click(screen.getByRole("button", { name: /save event/i }));

    await waitFor(() => {
      expect(eventsApi.update).toHaveBeenCalledWith(
        "ev-1",
        expect.objectContaining({ name: "Cloud Expo Updated" })
      );
    });

    // Add seats
    await user.click(screen.getByRole("button", { name: /add seats/i }));
    await user.clear(screen.getByLabelText(/seats to add/i));
    await user.type(screen.getByLabelText(/seats to add/i), "25");
    await user.click(screen.getByRole("button", { name: /confirm add seats/i }));

    await waitFor(() => {
      expect(bookingsApi.addSeats).toHaveBeenCalledWith("ev-1", { seats: 25 });
    });

    // Delete failure (existing bookings) -> then success
    await user.click(screen.getByRole("button", { name: /delete/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/existing bookings/i);

    await user.click(screen.getByRole("button", { name: /delete/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(/event deleted/i);
  });
});

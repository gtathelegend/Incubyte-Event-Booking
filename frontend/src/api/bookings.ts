import { apiRequest } from "./client";
import type {
  AddSeatsRequest,
  BookEventRequest,
  BookingHistoryItem,
  BookingResponse,
  EventItem,
} from "../types/api";

export const bookingsApi = {
  bookEvent(eventId: string, payload: BookEventRequest): Promise<BookingResponse> {
    return apiRequest<BookingResponse>(`/events/${eventId}/book`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  addSeats(eventId: string, payload: AddSeatsRequest): Promise<EventItem> {
    return apiRequest<EventItem>(`/events/${eventId}/add-seats`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getMyBookings(limit = 20, offset = 0): Promise<BookingHistoryItem[]> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return apiRequest<BookingHistoryItem[]>(`/bookings/me?${params.toString()}`);
  },

  cancelBooking(bookingId: string): Promise<BookingResponse> {
    return apiRequest<BookingResponse>(`/bookings/${bookingId}/cancel`, {
      method: "POST",
    });
  },
};

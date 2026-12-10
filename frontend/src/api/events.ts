import { apiRequest } from "./client";
import type {
  EventCreateRequest,
  EventItem,
  EventSearchParams,
  EventUpdateRequest,
} from "../types/api";

export const eventsApi = {
  list(limit = 12, offset = 0): Promise<EventItem[]> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return apiRequest<EventItem[]>(`/events?${params.toString()}`);
  },

  search(filters: EventSearchParams): Promise<EventItem[]> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        params.set(key, String(value).trim());
      }
    });
    return apiRequest<EventItem[]>(`/events/search?${params.toString()}`);
  },

  create(payload: EventCreateRequest): Promise<EventItem> {
    return apiRequest<EventItem>("/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(eventId: string, payload: EventUpdateRequest): Promise<EventItem> {
    return apiRequest<EventItem>(`/events/${eventId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  remove(eventId: string): Promise<void> {
    return apiRequest<void>(`/events/${eventId}`, {
      method: "DELETE",
    });
  },
};

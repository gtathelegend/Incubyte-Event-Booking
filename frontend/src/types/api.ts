export type UserRole = "user" | "admin";
export type BookingStatus = "confirmed" | "cancelled";

export interface AuthUser {
  id: string;
  role: UserRole;
  exp: number;
}

export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
}

export interface UserResponse {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface EventItem {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_datetime: string;
  ticket_price: string;
  total_seats: number;
  available_seats: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventCreateRequest {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_datetime: string;
  ticket_price: string;
  total_seats: number;
  description?: string | null;
}

export interface EventUpdateRequest {
  event_code?: string;
  name?: string;
  venue?: string;
  category?: string;
  event_datetime?: string;
  ticket_price?: string;
  total_seats?: number;
  description?: string | null;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  min_price?: string;
  max_price?: string;
  limit?: number;
  offset?: number;
}

export interface BookEventRequest {
  tickets: number;
}

export interface AddSeatsRequest {
  seats: number;
}

export interface BookingResponse {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: string;
  booked_at: string;
  status: BookingStatus;
  cancelled_at: string | null;
}

export interface BookingEventSummary {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_datetime: string;
  ticket_price: string;
}

export interface BookingHistoryItem extends BookingResponse {
  event: BookingEventSummary;
}

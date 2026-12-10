import { useEffect, useState, type FormEvent } from "react";
import { bookingsApi } from "../../api/bookings";
import { ApiError } from "../../api/client";
import { Alert } from "../../components/common/Alert";
import type { BookingResponse, EventItem } from "../../types/api";
import { formatCurrency, formatDateTime } from "../../utils/format";

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess: (booking: BookingResponse, eventName: string) => void;
}

export function BookingModal({ event, onClose, onSuccess }: BookingModalProps) {
  const [ticketsInput, setTicketsInput] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setTicketsInput("1");
    setError(null);
  }, [event?.id]);

  useEffect(() => {
    if (!event) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [event, isSubmitting, onClose]);

  if (!event) return null;

  const parsedTickets = Number(ticketsInput);
  const isValidWholeNumber = Number.isInteger(parsedTickets) && parsedTickets >= 1;
  const estimatedTotal = isValidWholeNumber
    ? Number(event.ticket_price) * parsedTickets
    : 0;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!isValidWholeNumber) {
      setError("Please enter a positive whole number of tickets.");
      return;
    }
    if (parsedTickets > event.available_seats) {
      setError(`Requested quantity cannot exceed ${event.available_seats} available seats.`);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const booking = await bookingsApi.bookEvent(event.id, { tickets: parsedTickets });
      onSuccess(booking, event.name);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to complete booking. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 id="booking-modal-title" className="text-xl font-bold text-slate-900">
          Book tickets: {event.name}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {event.venue} &middot; {formatDateTime(event.event_datetime)}
        </p>
        <p className="mt-1 text-sm font-medium text-emerald-700">
          {event.available_seats} seats available at {formatCurrency(event.ticket_price)} each
        </p>

        {error && (
          <div className="mt-4">
            <Alert variant="error" message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="ticket_quantity" className="block text-sm font-medium text-slate-700">
              Number of tickets
            </label>
            <input
              id="ticket_quantity"
              type="number"
              min={1}
              step={1}
              value={ticketsInput}
              onChange={(e) => setTicketsInput(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
            <span className="font-medium text-slate-600">Estimated total</span>
            <span className="text-base font-bold text-slate-900">
              {formatCurrency(estimatedTotal)}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
            >
              {isSubmitting ? "Booking..." : "Confirm booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

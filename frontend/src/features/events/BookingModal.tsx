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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0C]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#0D0D0C]/12 bg-[#FBF6EF] p-6 shadow-xl">
        <h2 id="booking-modal-title" className="text-xl font-semibold tracking-tight text-[#0D0D0C]">
          Book tickets: {event.name}
        </h2>
        <p className="mt-1 text-sm text-[#0D0D0C]/65">
          {event.venue} &middot; {formatDateTime(event.event_datetime)}
        </p>
        <p className="mt-1 text-sm font-medium text-[#1D4428]">
          {event.available_seats} seats available at {formatCurrency(event.ticket_price)} each
        </p>

        {error && (
          <div className="mt-4">
            <Alert variant="error" message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="ticket_quantity" className="block text-sm font-medium text-[#0D0D0C]">
              Number of tickets
            </label>
            <input
              id="ticket_quantity"
              type="number"
              min={1}
              step={1}
              value={ticketsInput}
              onChange={(e) => setTicketsInput(e.target.value)}
              className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm shadow-xs focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#0D0D0C]/10 bg-white px-4 py-3 text-sm">
            <span className="font-medium text-[#0D0D0C]/65">Estimated total</span>
            <span className="text-base font-semibold text-[#0D0D0C]">
              {formatCurrency(estimatedTotal)}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-[7px] border-[1.4px] border-[#0D0D0C]/25 bg-white px-4 py-2 text-sm font-medium text-[#0D0D0C] hover:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-[7px] bg-[#0D0D0C] px-4 py-2 text-sm font-semibold text-[#FBF6EF] hover:bg-[#0D0D0C]/85 focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] focus:ring-offset-2 disabled:opacity-50"
            >
              {isSubmitting ? "Booking..." : "Confirm booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { eventsApi } from "../../api/events";
import { Alert } from "../../components/common/Alert";
import type { EventItem } from "../../types/api";
import { toLocalDateTimeInputValue } from "../../utils/format";

interface EventFormModalProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem, isEdit: boolean) => void;
}

export function EventFormModal({ open, editingEvent, onClose, onSaved }: EventFormModalProps) {
  const [eventCode, setEventCode] = useState("");
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("");
  const [eventDatetime, setEventDatetime] = useState("");
  const [ticketPrice, setTicketPrice] = useState("");
  const [totalSeats, setTotalSeats] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEvent) {
      setEventCode(editingEvent.event_code);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setEventDatetime(toLocalDateTimeInputValue(editingEvent.event_datetime));
      setTicketPrice(editingEvent.ticket_price);
      setTotalSeats(String(editingEvent.total_seats));
      setDescription(editingEvent.description ?? "");
    } else {
      setEventCode("");
      setName("");
      setVenue("");
      setCategory("");
      setEventDatetime("");
      setTicketPrice("");
      setTotalSeats("");
      setDescription("");
    }
  }, [open, editingEvent]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !category.trim() || !eventDatetime) {
      setError("Please fill in all required event fields.");
      return;
    }

    const parsedSeats = Number(totalSeats);
    if (!Number.isInteger(parsedSeats) || parsedSeats <= 0) {
      setError("Total seats must be a positive whole number.");
      return;
    }

    const parsedPrice = Number(ticketPrice);
    if (ticketPrice.trim() === "" || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError("Ticket price must be a non-negative number.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const isoDatetime = new Date(eventDatetime).toISOString();
      const payload = {
        event_code: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim(),
        event_datetime: isoDatetime,
        ticket_price: parsedPrice.toFixed(2),
        total_seats: parsedSeats,
        description: description.trim() ? description.trim() : null,
      };

      const saved = editingEvent
        ? await eventsApi.update(editingEvent.id, payload)
        : await eventsApi.create(payload);

      onSaved(saved, editingEvent !== null);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Failed to save event.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 id="event-form-title" className="text-xl font-bold text-slate-900">
          {editingEvent ? "Edit event" : "Create event"}
        </h2>

        {editingEvent && (
          <p className="mt-1 text-xs text-slate-500">
            Current seat availability: {editingEvent.available_seats} / {editingEvent.total_seats}
          </p>
        )}

        {error && (
          <div className="mt-4">
            <Alert variant="error" message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev_code" className="block text-sm font-medium text-slate-700">
                Event code
              </label>
              <input
                id="ev_code"
                type="text"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="ev_category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <input
                id="ev_category"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev_name" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="ev_name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev_venue" className="block text-sm font-medium text-slate-700">
                Venue
              </label>
              <input
                id="ev_venue"
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="ev_datetime" className="block text-sm font-medium text-slate-700">
                Event date &amp; time
              </label>
              <input
                id="ev_datetime"
                type="datetime-local"
                required
                value={eventDatetime}
                onChange={(e) => setEventDatetime(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev_price" className="block text-sm font-medium text-slate-700">
                Ticket price
              </label>
              <input
                id="ev_price"
                type="number"
                min={0}
                step="0.01"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="ev_total_seats" className="block text-sm font-medium text-slate-700">
                Total seats
              </label>
              <input
                id="ev_total_seats"
                type="number"
                min={1}
                step={1}
                required
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev_description" className="block text-sm font-medium text-slate-700">
              Description (optional)
            </label>
            <textarea
              id="ev_description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Save event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

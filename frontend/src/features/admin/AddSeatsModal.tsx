import { useEffect, useState, type FormEvent } from "react";
import { bookingsApi } from "../../api/bookings";
import { ApiError } from "../../api/client";
import { Alert } from "../../components/common/Alert";
import type { EventItem } from "../../types/api";

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onAdded: (updated: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onAdded }: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState("10");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setSeatsInput("10");
    setError(null);
  }, [event?.id]);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const parsedSeats = Number(seatsInput);
    if (!Number.isInteger(parsedSeats) || parsedSeats <= 0) {
      setError("Seats to add must be a positive whole number.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const updated = await bookingsApi.addSeats(event.id, { seats: parsedSeats });
      onAdded(updated);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Failed to add seats.");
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
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#0D0D0C]/12 bg-[#FBF6EF] p-6 shadow-xl">
        <h2 id="add-seats-title" className="text-lg font-semibold tracking-tight text-[#0D0D0C]">
          Add seats: {event.name}
        </h2>
        <p className="mt-1 text-sm text-[#0D0D0C]/65">
          Current availability: {event.available_seats} / {event.total_seats}
        </p>

        {error && (
          <div className="mt-4">
            <Alert variant="error" message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <label htmlFor="seats_to_add" className="block text-sm font-medium text-[#0D0D0C]">
              Seats to add
            </label>
            <input
              id="seats_to_add"
              type="number"
              min={1}
              step={1}
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-[7px] border-[1.4px] border-[#0D0D0C]/25 bg-white px-4 py-2 text-sm font-medium text-[#0D0D0C] hover:border-[#0D0D0C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-[7px] bg-[#0D0D0C] px-4 py-2 text-sm font-semibold text-[#FBF6EF] hover:bg-[#0D0D0C]/85 disabled:opacity-50"
            >
              {isSubmitting ? "Adding..." : "Confirm add seats"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

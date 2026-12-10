import { useCallback, useEffect, useState } from "react";
import { bookingsApi } from "../../api/bookings";
import { ApiError } from "../../api/client";
import { Alert } from "../../components/common/Alert";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import type { BookingHistoryItem } from "../../types/api";
import { formatCurrency, formatDateTime } from "../../utils/format";

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingHistoryItem | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await bookingsApi.getMyBookings(50, 0);
      setBookings(items);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Failed to load booking history.");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget || isCancelling) return;
    setIsCancelling(true);
    setError(null);
    try {
      await bookingsApi.cancelBooking(cancelTarget.id);
      setSuccessMessage(`Booking cancelled for ${cancelTarget.event.name}.`);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      setCancelTarget(null);
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to cancel booking. Please try again.");
      }
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your confirmed and cancelled ticket reservations.
        </p>
      </div>

      {successMessage && (
        <Alert
          variant="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
        />
      )}

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-900">No bookings yet.</p>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events to reserve your first ticket.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === "confirmed";
            const isUpcoming = new Date(booking.event.event_datetime).getTime() > Date.now();
            const canCancel = isConfirmed && isUpcoming;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isConfirmed
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {booking.event.event_code}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900">{booking.event.name}</h2>

                  <p className="text-sm text-slate-600">
                    {booking.event.venue} &middot; {formatDateTime(booking.event.event_datetime)}
                  </p>

                  <p className="text-xs text-slate-500">
                    Booked on {formatDateTime(booking.booked_at)}
                    {booking.cancelled_at &&
                      ` · Cancelled on ${formatDateTime(booking.cancelled_at)}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-medium text-slate-700">
                      {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
                    </div>
                    <div className="text-lg font-bold text-slate-900">
                      {formatCurrency(booking.total_price)}
                    </div>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel booking"
        description={
          cancelTarget
            ? `Are you sure you want to cancel ${cancelTarget.tickets} ticket(s) for ${cancelTarget.event.name}?`
            : ""
        }
        confirmLabel="Confirm cancellation"
        cancelLabel="Keep booking"
        isSubmitting={isCancelling}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setCancelTarget(null)}
      />
    </section>
  );
}

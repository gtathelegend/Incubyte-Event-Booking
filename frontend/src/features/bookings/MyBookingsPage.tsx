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
      <div className="relative overflow-hidden rounded-3xl border border-[#0D0D0C]/10 vela-grad-sage px-6 py-8 sm:px-10">
        <div className="vela-grain pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative z-10">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/56">
            Reservations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#0D0D0C] sm:text-4xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#0D0D0C]/65">
            Review your confirmed and cancelled ticket reservations.
          </p>
        </div>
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
        <div className="rounded-2xl border border-[#0D0D0C]/10 bg-white/80 p-12 text-center text-sm text-[#0D0D0C]/60">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#0D0D0C]/20 bg-white/60 p-12 text-center">
          <p className="text-base font-medium text-[#0D0D0C]">No bookings yet.</p>
          <p className="mt-1 text-sm text-[#0D0D0C]/56">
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
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#0D0D0C]/10 bg-white/85 p-6 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isConfirmed
                          ? "bg-[#DFE9D4] text-[#1D4428]"
                          : "bg-[#0D0D0C]/8 text-[#0D0D0C]/60"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-mono text-xs text-[#0D0D0C]/50">
                      {booking.event.event_code}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold tracking-tight text-[#0D0D0C]">
                    {booking.event.name}
                  </h2>

                  <p className="text-sm text-[#0D0D0C]/65">
                    {booking.event.venue} &middot; {formatDateTime(booking.event.event_datetime)}
                  </p>

                  <p className="text-xs text-[#0D0D0C]/50">
                    Booked on {formatDateTime(booking.booked_at)}
                    {booking.cancelled_at &&
                      ` · Cancelled on ${formatDateTime(booking.cancelled_at)}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-medium text-[#0D0D0C]/70">
                      {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
                    </div>
                    <div className="text-lg font-semibold tracking-tight text-[#0D0D0C]">
                      {formatCurrency(booking.total_price)}
                    </div>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="rounded-[7px] border-[1.4px] border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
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

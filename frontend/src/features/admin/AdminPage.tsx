import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../api/client";
import { eventsApi } from "../../api/events";
import { Alert } from "../../components/common/Alert";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import type { EventItem } from "../../types/api";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { AddSeatsModal } from "./AddSeatsModal";
import { EventFormModal } from "./EventFormModal";

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await eventsApi.list(50, 0);
      setEvents(list);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Failed to load events.");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleSaved = (saved: EventItem, isEdit: boolean) => {
    setFormOpen(false);
    setEditingEvent(null);
    setSuccessMessage(`Event "${saved.name}" ${isEdit ? "updated" : "created"}.`);
    void loadEvents();
  };

  const handleSeatsAdded = (updated: EventItem) => {
    setAddSeatsTarget(null);
    setSuccessMessage(
      `Seats updated for "${updated.name}" (${updated.available_seats} / ${updated.total_seats}).`
    );
    void loadEvents();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setError(null);
    try {
      await eventsApi.remove(deleteTarget.id);
      setSuccessMessage(`Event deleted: "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      setDeleteTarget(null);
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to delete event.");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Event Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, update, delete events, and manage seat capacity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          Create event
        </button>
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
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-900">No events created yet.</p>
          <p className="mt-1 text-sm text-slate-500">Create your first event to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date &amp; Venue</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats (Avail / Total)</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                    {ev.event_code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{ev.name}</div>
                    <div className="text-xs text-slate-500">{ev.category}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{formatDateTime(ev.event_datetime)}</div>
                    <div className="text-xs text-slate-500">{ev.venue}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                    {formatCurrency(ev.ticket_price)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                    {ev.available_seats} / {ev.total_seats}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAddSeatsTarget(ev)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Add seats
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(ev);
                          setFormOpen(true);
                        }}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ev)}
                        className="rounded-md border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EventFormModal
        open={formOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSaved={handleSaved}
      />

      <AddSeatsModal
        event={addSeatsTarget}
        onClose={() => setAddSeatsTarget(null)}
        onAdded={handleSeatsAdded}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete event"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.event_code})? This cannot be undone.`
            : ""
        }
        confirmLabel="Confirm delete"
        cancelLabel="Cancel"
        isSubmitting={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}

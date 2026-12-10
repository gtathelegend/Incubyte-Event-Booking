import type { EventItem } from "../../types/api";
import { formatCurrency, formatDateTime } from "../../utils/format";

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const isSoldOut = event.available_seats <= 0;
  const isPast = new Date(event.event_datetime).getTime() <= Date.now();
  const canBook = !isSoldOut && !isPast;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-500">{event.event_code}</span>
        </div>

        <h2 className="mt-3 text-lg font-semibold text-slate-900">{event.name}</h2>

        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{event.description}</p>
        )}

        <dl className="mt-4 space-y-1.5 text-sm text-slate-600">
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">Venue</dt>
            <dd className="text-right text-slate-800">{event.venue}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">Date</dt>
            <dd className="text-right text-slate-800">{formatDateTime(event.event_datetime)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">Availability</dt>
            <dd
              className={`text-right font-medium ${
                isSoldOut ? "text-rose-600" : "text-emerald-700"
              }`}
            >
              {isSoldOut ? "Sold out" : `${event.available_seats} seats left`}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-xs text-slate-500">Ticket price</span>
          <span className="text-lg font-bold text-slate-900">
            {formatCurrency(event.ticket_price)}
          </span>
        </div>

        <button
          type="button"
          disabled={!canBook}
          onClick={() => onBook(event)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isPast ? "Event ended" : isSoldOut ? "Sold out" : "Book tickets"}
        </button>
      </div>
    </article>
  );
}

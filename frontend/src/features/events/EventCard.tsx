import type { EventItem } from "../../types/api";
import { formatCurrency, formatDateTime } from "../../utils/format";

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const badgeTints = [
  "bg-[#F4EBC6] text-[#4A3B08]",
  "bg-[#F9CBA9] text-[#5B2608]",
  "bg-[#DFE9D4] text-[#1D4428]",
  "bg-[#ECD6E2] text-[#4E1B3E]",
];

function getBadgeTint(category: string): string {
  let hash = 0;
  for (let i = 0; i < category.length; i += 1) {
    hash = (hash + category.charCodeAt(i)) % badgeTints.length;
  }
  return badgeTints[hash];
}

export function EventCard({ event, onBook }: EventCardProps) {
  const isSoldOut = event.available_seats <= 0;
  const isPast = new Date(event.event_datetime).getTime() <= Date.now();
  const canBook = !isSoldOut && !isPast;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#0D0D0C]/10 bg-white/80 p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#0D0D0C]/25 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getBadgeTint(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs text-[#0D0D0C]/50">{event.event_code}</span>
        </div>

        <h2 className="mt-3 text-xl font-semibold tracking-tight text-[#0D0D0C]">{event.name}</h2>

        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-[#0D0D0C]/65">{event.description}</p>
        )}

        <dl className="mt-4 space-y-1.5 text-sm text-[#0D0D0C]/65">
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-[#0D0D0C]/50">Venue</dt>
            <dd className="text-right text-[#0D0D0C]">{event.venue}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-[#0D0D0C]/50">Date</dt>
            <dd className="text-right text-[#0D0D0C]">{formatDateTime(event.event_datetime)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-[#0D0D0C]/50">Availability</dt>
            <dd
              className={`text-right font-semibold ${
                isSoldOut ? "text-rose-700" : "text-[#1D4428]"
              }`}
            >
              {isSoldOut ? "Sold out" : `${event.available_seats} seats left`}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-[#0D0D0C]/10 pt-4">
        <div>
          <span className="block text-xs text-[#0D0D0C]/50">Ticket price</span>
          <span className="text-lg font-semibold tracking-tight text-[#0D0D0C]">
            {formatCurrency(event.ticket_price)}
          </span>
        </div>

        <button
          type="button"
          disabled={!canBook}
          onClick={() => onBook(event)}
          className="rounded-[7px] bg-[#0D0D0C] px-4 py-2 text-sm font-semibold text-[#FBF6EF] shadow-xs transition-colors hover:bg-[#0D0D0C]/85 focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#0D0D0C]/25"
        >
          {isPast ? "Event ended" : isSoldOut ? "Sold out" : "Book tickets"}
        </button>
      </div>
    </article>
  );
}

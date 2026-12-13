import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "../../api/client";
import { eventsApi } from "../../api/events";
import { Alert } from "../../components/common/Alert";
import { useDebounce } from "../../hooks/useDebounce";
import type { BookingResponse, EventItem } from "../../types/api";
import { formatCurrency } from "../../utils/format";
import { BookingModal } from "./BookingModal";
import { EventCard } from "./EventCard";
import { VelaHero } from "./VelaHero";

const PAGE_SIZE = 12;

interface FilterState {
  name: string;
  venue: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

const initialFilters: FilterState = {
  name: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
};

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const debouncedFilters = useDebounce(filters, 250);

  const rangeValidationError = useMemo(() => {
    if (
      debouncedFilters.dateFrom &&
      debouncedFilters.dateTo &&
      new Date(debouncedFilters.dateFrom) > new Date(debouncedFilters.dateTo)
    ) {
      return "Start date must be before or equal to end date.";
    }
    if (
      debouncedFilters.minPrice !== "" &&
      debouncedFilters.maxPrice !== "" &&
      Number(debouncedFilters.minPrice) > Number(debouncedFilters.maxPrice)
    ) {
      return "Minimum price cannot exceed maximum price.";
    }
    return null;
  }, [debouncedFilters]);

  const hasActiveFilters = useMemo(
    () => Object.values(debouncedFilters).some((v) => v.trim() !== ""),
    [debouncedFilters]
  );

  const fetchEvents = useCallback(async () => {
    if (rangeValidationError) {
      setError(rangeValidationError);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const offset = page * PAGE_SIZE;
      const result = hasActiveFilters
        ? await eventsApi.search({
            name: debouncedFilters.name || undefined,
            venue: debouncedFilters.venue || undefined,
            category: debouncedFilters.category || undefined,
            date_from: debouncedFilters.dateFrom
              ? new Date(debouncedFilters.dateFrom).toISOString()
              : undefined,
            date_to: debouncedFilters.dateTo
              ? new Date(debouncedFilters.dateTo).toISOString()
              : undefined,
            min_price: debouncedFilters.minPrice || undefined,
            max_price: debouncedFilters.maxPrice || undefined,
            limit: PAGE_SIZE,
            offset,
          })
        : await eventsApi.list(PAGE_SIZE, offset);
      setEvents(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Failed to load events.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters, hasActiveFilters, page, rangeValidationError]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const totalOpenSeats = useMemo(
    () => events.reduce((acc, ev) => acc + Math.max(0, ev.available_seats), 0),
    [events]
  );

  const updateFilter = (field: keyof FilterState, value: string) => {
    setPage(0);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setPage(0);
    setFilters(initialFilters);
    setError(null);
  };

  const handleBookingSuccess = (booking: BookingResponse, eventName: string) => {
    setSelectedEvent(null);
    setSuccessMessage(
      `Booking confirmed for ${eventName}: ${booking.tickets} ticket(s), total ${formatCurrency(
        booking.total_price
      )}.`
    );
    void fetchEvents();
  };

  return (
    <section className="space-y-8">
      <VelaHero eventCount={events.length} availableSeatsCount={totalOpenSeats} />

      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0D0D0C] sm:text-3xl">
            Discover Events
          </h1>
          <p className="mt-1 text-sm text-[#0D0D0C]/56">
            Filter by venue, category, date range, or price and reserve seats instantly.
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

      <div className="rounded-2xl border border-[#0D0D0C]/10 bg-white/80 p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter_name" className="block text-xs font-medium text-[#0D0D0C]/70">
              Search by name
            </label>
            <input
              id="filter_name"
              type="text"
              value={filters.name}
              onChange={(e) => updateFilter("name", e.target.value)}
              placeholder="e.g. Summit, Jazz"
              className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            />
          </div>

          <div>
            <label htmlFor="filter_venue" className="block text-xs font-medium text-[#0D0D0C]/70">
              Venue
            </label>
            <input
              id="filter_venue"
              type="text"
              value={filters.venue}
              onChange={(e) => updateFilter("venue", e.target.value)}
              placeholder="e.g. Main Hall"
              className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            />
          </div>

          <div>
            <label htmlFor="filter_category" className="block text-xs font-medium text-[#0D0D0C]/70">
              Category
            </label>
            <input
              id="filter_category"
              type="text"
              value={filters.category}
              onChange={(e) => updateFilter("category", e.target.value)}
              placeholder="e.g. Music, Technology"
              className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter_min_price" className="block text-xs font-medium text-[#0D0D0C]/70">
                Min price
              </label>
              <input
                id="filter_min_price"
                type="number"
                min={0}
                step="0.01"
                value={filters.minPrice}
                onChange={(e) => updateFilter("minPrice", e.target.value)}
                placeholder="0.00"
                className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
              />
            </div>
            <div>
              <label htmlFor="filter_max_price" className="block text-xs font-medium text-[#0D0D0C]/70">
                Max price
              </label>
              <input
                id="filter_max_price"
                type="number"
                min={0}
                step="0.01"
                value={filters.maxPrice}
                onChange={(e) => updateFilter("maxPrice", e.target.value)}
                placeholder="500.00"
                className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter_date_from" className="block text-xs font-medium text-[#0D0D0C]/70">
              From date
            </label>
            <input
              id="filter_date_from"
              type="datetime-local"
              value={filters.dateFrom}
              onChange={(e) => updateFilter("dateFrom", e.target.value)}
              className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            />
          </div>

          <div>
            <label htmlFor="filter_date_to" className="block text-xs font-medium text-[#0D0D0C]/70">
              To date
            </label>
            <input
              id="filter_date_to"
              type="datetime-local"
              value={filters.dateTo}
              onChange={(e) => updateFilter("dateTo", e.target.value)}
              className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            />
          </div>

          <div className="flex items-end sm:col-span-2 lg:col-span-2">
            <button
              type="button"
              onClick={handleClearFilters}
              className="rounded-[7px] border-[1.4px] border-[#0D0D0C]/25 bg-white px-4 py-2 text-sm font-medium text-[#0D0D0C] transition-colors hover:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
            >
              Clear filters
            </button>
          </div>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {isLoading ? (
        <div className="rounded-2xl border border-[#0D0D0C]/10 bg-white/80 p-12 text-center text-sm text-[#0D0D0C]/60">
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#0D0D0C]/20 bg-white/60 p-12 text-center">
          <p className="text-base font-medium text-[#0D0D0C]">
            {hasActiveFilters ? "No events match your filters." : "No events available right now."}
          </p>
          <p className="mt-1 text-sm text-[#0D0D0C]/56">
            {hasActiveFilters
              ? "Try adjusting or clearing your search criteria."
              : "Check back later for newly scheduled events."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-[#0D0D0C]/10 pt-4">
        <button
          type="button"
          disabled={page === 0 || isLoading}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          className="rounded-[7px] border-[1.4px] border-[#0D0D0C]/25 bg-white px-4 py-2 text-sm font-medium text-[#0D0D0C] hover:border-[#0D0D0C] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-sm text-[#0D0D0C]/60">Page {page + 1}</span>
        <button
          type="button"
          disabled={events.length < PAGE_SIZE || isLoading}
          onClick={() => setPage((p) => p + 1)}
          className="rounded-[7px] border-[1.4px] border-[#0D0D0C]/25 bg-white px-4 py-2 text-sm font-medium text-[#0D0D0C] hover:border-[#0D0D0C] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSuccess={handleBookingSuccess}
      />
    </section>
  );
}

/**
 * FILE: ItineraryList.tsx
 * DESCRIPTION: The trip's day-by-day itinerary: one card per day of the trip,
 *              each holding that day's events in time order.
 *
 *              RENDERED IN TWO PLACES at two widths - the Itinerary page, full
 *              width, and the Overview card, which is half of a two-column
 *              grid. That is what `columns` is for: the page asks for two-up,
 *              the overview leaves it stacked. Defaulting to 1 means a new
 *              caller gets the layout that fits anywhere.
 *
 *              Every day of the trip gets a card whether or not anything is
 *              scheduled in it, so an empty Thursday is visible rather than
 *              absent. The date arithmetic below is deliberately local-time:
 *              see getLocalDateKey.
 *
 * LAST UPDATED: 2026-11-30 - Two-column day grid, restyled event rows (Josh Iehle)
 */

// -------------------- React imports --------------------
import { useState } from 'react';

// -------------------- Type imports --------------------
import type {
  ItineraryDay,
  ItineraryEvent,
  ItineraryEventDetail,
} from '../../types/api';

// -------------------- Component imports --------------------
import { EmptyState } from '../list/EmptyState';
import { ItineraryEventDetailModal } from './ItineraryEventDetailModal';
import { ItineraryEventFormModal } from './ItineraryEventFormModal';

// -------------------- Lib imports --------------------
import { formatDate } from '../../lib/format';

// -------------------- Props Interface --------------------

interface ItineraryListProps {
  tripId: string | undefined;
  startDate: string;
  endDate: string;
  events: ItineraryEvent[];
  showAddEvent?: boolean;
  /**
   * How many day cards sit side by side on a large screen.
   *
   * 1 (the default) stacks them, which is what any narrow container needs -
   * the Overview card in particular. 2 is for a full-width page.
   */
  columns?: 1 | 2;
}

// -------------------- Date Helpers --------------------

function getLocalDateKey(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getTripDays(startDate: string, endDate: string): ItineraryDay[] {
  const days: ItineraryDay[] = [];

  const [startYear, startMonth, startDay] = startDate
    .split('-')
    .map(Number);

  const [endYear, endMonth, endDay] = endDate
    .split('-')
    .map(Number);

  const current = new Date(startYear, startMonth - 1, startDay);
  const end = new Date(endYear, endMonth - 1, endDay);

  while (current <= end) {
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    const day = String(current.getDate()).padStart(2, '0');

    const date = `${year}-${month}-${day}`;

    days.push({
      date,
      events: [],
    });

    current.setDate(current.getDate() + 1);
  }

  return days;
}

function formatEventTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// -------------------- Internal Components --------------------

/**
 * One event inside a day card.
 *
 * A <button>, never a <div onClick> - a div cannot be focused from the
 * keyboard and is invisible to a screen reader. Same rule the expense rows
 * follow.
 *
 * Styled like every other nested item in the app: a bordered row on the card's
 * own background, filling in on hover, rather than a flat grey block. The time
 * leads because that is what people scan an itinerary by, and it is rendered
 * in the same small uppercase brand treatment the overview cards use for their
 * headings.
 *
 * cursor-pointer is explicit. Tailwind v4's Preflight sets buttons to
 * `cursor: default`, so without it a clickable row does not look clickable -
 * which is exactly how this one read before.
 */
function EventRow({
  event,
  onSelect,
}: {
  event: ItineraryEvent;
  onSelect: (eventId: string) => void;
}) {
  const start = formatEventTime(event.startDateTime);
  const end = event.endDateTime ? formatEventTime(event.endDateTime) : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(event.id)}
      className="flex w-full cursor-pointer items-start gap-3 rounded-lg border border-ink-300 p-3 text-left duration-150 hover:border-brand-600 hover:bg-ink-100 focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:outline-none"
    >
      {/* A timeline marker. Decorative, so it is hidden from screen readers -
          it carries no information the text below does not. */}
      <span
        aria-hidden="true"
        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600"
      />

      {/* min-w-0 is what lets `truncate` work on the children. Without it a
          flex item refuses to shrink below its content and a long title
          widens the whole card instead of ellipsing - which matters most in
          the two-column layout, where there is half the room. */}
      <div className="min-w-0 flex-1">
        {start && (
          <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase tabular-nums">
            {start}
            {end && ` – ${end}`}
          </p>
        )}

        <p className="mt-0.5 truncate text-sm font-medium text-ink-900">{event.title}</p>

        {event.locationName && (
          <p className="mt-0.5 truncate text-xs text-ink-700">{event.locationName}</p>
        )}
      </div>
    </button>
  );
}

// -------------------- Component --------------------

export function ItineraryList({
  tripId,
  startDate,
  endDate,
  events,
  showAddEvent = true,
  columns = 1,
}: ItineraryListProps) {
  const [selectedEventId, setSelectedEventId] = useState<
    string | undefined
  >(undefined);

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [editingEvent, setEditingEvent] = useState<
    ItineraryEventDetail | undefined
  >(undefined);

  const selectedEvent = events.find(
    (event) => event.id === selectedEventId,
  );

  function handleEdit(event: ItineraryEventDetail) {
    setEditingEvent(event);
    setSelectedEventId(undefined);
  }

  const days = getTripDays(startDate, endDate);

  const daysByDate = new Map(
    days.map((day) => [day.date, day]),
  );

  events.forEach((event) => {
    const localDate = getLocalDateKey(event.startDateTime);
    const matchingDay = daysByDate.get(localDate);

    if (matchingDay) {
      matchingDay.events.push(event);
    }
  });

  /**
   * items-start matters here. A grid stretches its items to the tallest in
   * the row by default, so a day with six events would blow an empty day up
   * into a tall box of nothing next to it.
   */
  const dayLayout =
    columns === 2 ? 'grid gap-4 lg:grid-cols-2 lg:items-start' : 'space-y-4';

  return (
    <div className="space-y-6">
      {showAddEvent && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            disabled={!tripId}
            className="cursor-pointer rounded-md border border-ink-300 bg-ink-50 px-4 py-2 text-sm font-medium text-ink-900 duration-150 hover:bg-ink-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add Event
          </button>
        </div>
      )}

      {days.length === 0 ? (
        <EmptyState
          title="No itinerary available"
          description="There are no days to display for this trip."
        />
      ) : (
        <div className={dayLayout}>
          {days.map((day) => {
            const sortedEvents = [...day.events].sort(
              (a, b) =>
                new Date(a.startDateTime).getTime() -
                new Date(b.startDateTime).getTime(),
            );

            return (
              <section
                key={day.date}
                className="rounded-lg border border-ink-300 bg-ink-50 p-5"
              >
                {/* The day card's header, matching the overview cards: the
                    label on the left, a count pill on the right. */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-ink-900">
                    {formatDate(day.date)}
                  </h3>

                  {sortedEvents.length > 0 && (
                    <span className="rounded-full bg-ink-100 px-3 py-1 text-xs font-medium text-ink-900">
                      {sortedEvents.length}{' '}
                      {sortedEvents.length === 1 ? 'event' : 'events'}
                    </span>
                  )}
                </div>

                {sortedEvents.length === 0 ? (
                  <p className="text-sm text-ink-700">
                    No events scheduled for this day.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {sortedEvents.map((event) => (
                      <EventRow
                        key={event.id}
                        event={event}
                        onSelect={setSelectedEventId}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <ItineraryEventFormModal
        key="create-event"
        open={isCreateOpen}
        tripId={tripId}
        startDate={startDate}
        endDate={endDate}
        onClose={() => setIsCreateOpen(false)}
      />

      <ItineraryEventDetailModal
        tripId={tripId}
        itineraryEventId={selectedEventId}
        eventTitle={selectedEvent?.title ?? 'Itinerary Event'}
        onClose={() => setSelectedEventId(undefined)}
        onEdit={handleEdit}
      />

      <ItineraryEventFormModal
        key={editingEvent?.id ?? 'edit-event'}
        open={Boolean(editingEvent)}
        tripId={tripId}
        startDate={startDate}
        endDate={endDate}
        event={editingEvent}
        onClose={() => setEditingEvent(undefined)}
      />
    </div>
  );
}

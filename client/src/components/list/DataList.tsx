/**
 * FILE: DataList.tsx
 * DESCRIPTION: A list that is a table on desktop and stacked cards on mobile.
 *              Supports optional item selection for detail modals.
 *
 *              THE `group` CLASS IS LOAD-BEARING. It is what lets a cell react
 *              to the ROW being hovered: the expense list highlights its title
 *              in brand-600 because the title is its own <button> with a hover
 *              state, but a row that is clickable as a whole cannot nest a
 *              button inside it without creating two overlapping click
 *              targets. `group` on the row plus `group-hover:` on the title
 *              cell gets the same look with one target.
 *
 * LAST UPDATED: 2026-11-30 - group hover and focus-visible states (Josh Iehle)
 *               2026-11-02 - Added optional item click support.
 */

// -------------------- Type imports --------------------

import type { ReactNode } from 'react';
import type { Column } from './listTypes';

// -------------------- Props interface --------------------

interface DataListProps<T> {
  items: T[];

  /** The React key for a row. Usually `(item) => item.id`. */
  getKey: (item: T) => string;

  /** The desktop table. */
  columns: Column<T>[];

  /** The mobile card's contents. */
  renderCard: (item: T) => ReactNode;

  /** Optional callback when a row or card is clicked. */
  onItemClick?: (item: T) => void;
}

// -------------------- Component --------------------

export function DataList<T>({ items, getKey, columns, renderCard, onItemClick }: DataListProps<T>) {
  return (
    <>
      {/* ==================== Desktop: table ==================== */}

      <div className="hidden lg:block">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-ink-300 text-left">
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className="px-3 py-3 text-xs font-semibold tracking-wide text-brand-600 uppercase"
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {items.map((item) => (
              <tr
                key={getKey(item)}
                onClick={onItemClick ? () => onItemClick(item) : undefined}
                onKeyDown={
                  onItemClick
                    ? (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onItemClick(item);
                        }
                      }
                    : undefined
                }
                role={onItemClick ? 'button' : undefined}
                tabIndex={onItemClick ? 0 : undefined}
                /*
                 * `group` is unconditional so a column can use group-hover:
                 * whether or not the row itself is clickable.
                 *
                 * focus-visible rather than focus: a plain `focus:` leaves the
                 * row highlighted after a mouse click, which reads as a
                 * selected state that nothing ever clears.
                 */
                className={`group border-b border-ink-300 duration-150 hover:bg-ink-100 ${
                  onItemClick
                    ? 'cursor-pointer focus-visible:bg-ink-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600'
                    : ''
                }`}
              >
                {columns.map((column) => (
                  <td key={column.header} className={`px-3 py-3 ${column.className ?? ''}`}>
                    {column.cell(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ==================== Mobile: cards ==================== */}

      <ul className="space-y-3 lg:hidden">
        {items.map((item) => (
          <li
            key={getKey(item)}
            onClick={onItemClick ? () => onItemClick(item) : undefined}
            onKeyDown={
              onItemClick
                ? (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onItemClick(item);
                    }
                  }
                : undefined
            }
            role={onItemClick ? 'button' : undefined}
            tabIndex={onItemClick ? 0 : undefined}
            /*
             * `group` again, so a card can fill in on hover the way the
             * expense card does. The card itself carries the border and the
             * radius; this element only carries the interaction.
             */
            className={
              onItemClick
                ? 'group cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:outline-none'
                : undefined
            }
          >
            {renderCard(item)}
          </li>
        ))}
      </ul>
    </>
  );
}

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listEntries, getEntry } from '../api/entries';
import type { Entry } from '../types/entry';
import EntryCard from '../components/EntryCard';
import Skeleton from '../components/Skeleton';
import './EntriesViewPage.css';

function toDateStr(timestamp: string): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(raw?: string) {
  if (!raw) return null;
  try {
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(raw));
  } catch {
    return null;
  }
}

function formatMonthHeading(d: Date): string {
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(d);
}

function formatDayHeading(dateStr: string): string {
  const [y, m, day] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, day)
  );
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthDateRange(d: Date): { from: string; to: string } {
  const y = d.getFullYear();
  const m = d.getMonth();
  const pad = (n: number) => String(n).padStart(2, '0');
  const lastDay = new Date(y, m + 1, 0).getDate();
  return {
    from: `${y}-${pad(m + 1)}-01`,
    to:   `${y}-${pad(m + 1)}-${pad(lastDay)}`,
  };
}

interface CalendarProps {
  entries: Entry[];
  viewMonth: Date;
  onMonthChange: (d: Date) => void;
  selectedDay: string | null;
  onDaySelect: (d: string | null) => void;
}

function Calendar({ entries, viewMonth, onMonthChange, selectedDay, onDaySelect }: CalendarProps) {
  const entryDates = useMemo(() => {
    const dates = new Set<string>();
    for (const e of entries) {
      if (e.timestamp) dates.add(toDateStr(e.timestamp));
    }
    return dates;
  }, [entries]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();

  const firstDow = new Date(year, month, 1).getDay();
  const offset = firstDow === 0 ? 6 : firstDow - 1; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="calendar">
      <div className="calendar__nav">
        <button
          type="button"
          className="calendar__nav-btn"
          onClick={() => { onDaySelect(null); onMonthChange(new Date(year, month - 1, 1)); }}
          aria-label="Previous month"
        >‹</button>
        <span className="calendar__month-label">
          {new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(viewMonth)}
        </span>
        <button
          type="button"
          className="calendar__nav-btn"
          onClick={() => { onDaySelect(null); onMonthChange(new Date(year, month + 1, 1)); }}
          aria-label="Next month"
        >›</button>
      </div>
      <div className="calendar__grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => (
          <span key={d} className="calendar__dow">{d}</span>
        ))}
        {cells.map((day, i) => {
          if (!day) return <span key={`b${i}`} className="calendar__blank" />;
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const hasEntry = entryDates.has(dateStr);
          const isSelected = selectedDay === dateStr;
          if (!hasEntry) {
            return <span key={dateStr} className="calendar__cell">{day}</span>;
          }
          return (
            <button
              key={dateStr}
              type="button"
              className={`calendar__cell calendar__cell--entry${isSelected ? ' calendar__cell--selected' : ''}`}
              onClick={() => onDaySelect(isSelected ? null : dateStr)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EntryDetail({ id }: { id: string }) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getEntry(id)
      .then(setEntry)
      .catch(err => setError(err instanceof Error ? err.message : 'Failed to load entry.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <main className="entry-detail">
      <div className="entry-detail__skeleton-meta">
        <Skeleton className="entry-detail__skeleton-date" />
      </div>
      <Skeleton className="entry-detail__skeleton-body-line" />
      <Skeleton className="entry-detail__skeleton-body-line" />
      <Skeleton className="entry-detail__skeleton-body-line entry-detail__skeleton-body-line--short" />
    </main>
  );
  if (error) return (
    <div className="entry-detail">
      <Link to="/entries" className="entry-detail__back">← Back</Link>
      <p style={{ color: 'var(--color-error)' }}>{error}</p>
    </div>
  );
  if (!entry) return null;

  return (
    <main className="entry-detail">
      <Link to="/entries" className="entry-detail__back">← All Entries</Link>
      <div className="entry-detail__meta">
        {formatDate(entry.timestamp) && (
          <p className="entry-detail__date">{formatDate(entry.timestamp)}</p>
        )}
        {entry.location && <p className="entry-detail__location">{entry.location}</p>}
      </div>
      <p className="entry-detail__body">{entry.entry}</p>
    </main>
  );
}

export default function EntriesViewPage() {
  const { id } = useParams<{ id?: string }>();

  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const monthCache = useRef<Map<string, Entry[]>>(new Map());
  const requestId = useRef(0);

  const loadMonth = useCallback((month: Date) => {
    const key = monthKey(month);
    if (monthCache.current.has(key)) {
      setEntries(monthCache.current.get(key)!);
      setLoading(false);
      setError(null);
      return;
    }
    const rid = ++requestId.current;
    setEntries([]);
    setLoading(true);
    setError(null);
    const { from, to } = monthDateRange(month);
    listEntries(from, to)
      .then(data => {
        if (requestId.current !== rid) return;
        monthCache.current.set(key, data);
        setEntries(data);
      })
      .catch(err => {
        if (requestId.current !== rid) return;
        setError(err instanceof Error ? err.message : 'Failed to load entries.');
      })
      .finally(() => {
        if (requestId.current !== rid) return;
        setLoading(false);
      });
  }, []);

  const retry = useCallback(() => {
    monthCache.current.delete(monthKey(viewMonth));
    loadMonth(viewMonth);
  }, [viewMonth, loadMonth]);

  useEffect(() => {
    if (!id) loadMonth(viewMonth);
  }, [id, viewMonth, loadMonth]);

  const filteredEntries = useMemo(() => {
    if (!selectedDay) return entries;
    return entries.filter(e => e.timestamp && toDateStr(e.timestamp) === selectedDay);
  }, [entries, selectedDay]);

  if (id) return <EntryDetail id={id} />;

  const listHeading = selectedDay
    ? formatDayHeading(selectedDay)
    : formatMonthHeading(viewMonth);

  return (
    <main className="entries-view">
      <div className="entries-view__layout">
        <aside className="entries-view__sidebar">
          <Calendar
            entries={entries}
            viewMonth={viewMonth}
            onMonthChange={setViewMonth}
            selectedDay={selectedDay}
            onDaySelect={setSelectedDay}
          />
        </aside>

        <section className="entries-view__content">
          <div className="entries-view__header">
            <h1 className="entries-view__title">{listHeading}</h1>
            {!loading && !error && (
              <div className="entries-view__meta">
                <span className="entries-view__count">
                  {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
                </span>
                {selectedDay && (
                  <button
                    type="button"
                    className="entries-view__clear-day"
                    onClick={() => setSelectedDay(null)}
                  >
                    ← {formatMonthHeading(viewMonth)}
                  </button>
                )}
              </div>
            )}
          </div>

          {loading && (
            <div className="entries-view__list">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="entries-view__skeleton-card">
                  <Skeleton className="entries-view__skeleton-date" />
                  <Skeleton className="entries-view__skeleton-line" />
                  <Skeleton className="entries-view__skeleton-line entries-view__skeleton-line--short" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="entries-view__error">
              <p>{error}</p>
              <button className="entries-view__retry" onClick={retry}>Retry</button>
            </div>
          )}

          {!loading && !error && filteredEntries.length === 0 && (
            <div className="entries-view__empty">
              <p>
                {selectedDay
                  ? 'No entries on this day.'
                  : 'No entries yet.'}
              </p>
            </div>
          )}

          {!loading && !error && filteredEntries.length > 0 && (
            <div className="entries-view__list">
              {filteredEntries.map(e => <EntryCard key={e.entry_id} entry={e} />)}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

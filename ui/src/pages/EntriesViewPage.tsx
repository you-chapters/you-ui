import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listEntries, getEntry } from '../api/entries';
import type { Entry } from '../types/entry';
import EntryCard from '../components/EntryCard';
import Skeleton from '../components/Skeleton';
import './EntriesViewPage.css';

function toDateStr(value: string | Date): string {
  const d = new Date(value);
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

function formatDayHeading(dateStr: string): string {
  const [y, m, day] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, day)
  );
}

function startOfWeek(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

function formatWeekHeading(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  const format = (d: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-GB', options).format(d);
  const startOptions: Intl.DateTimeFormatOptions = { day: 'numeric' };
  if (weekStart.getMonth() !== weekEnd.getMonth()) startOptions.month = 'long';
  if (weekStart.getFullYear() !== weekEnd.getFullYear()) startOptions.year = 'numeric';
  return `${format(weekStart, startOptions)} – ${format(weekEnd, { day: 'numeric', month: 'long', year: 'numeric' })}`;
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
  weekStart: Date;
  onWeekSelect: (d: Date) => void;
  selectedDay: string | null;
  onDaySelect: (d: string | null) => void;
}

function Calendar({ entries, viewMonth, onMonthChange, weekStart, onWeekSelect, selectedDay, onDaySelect }: CalendarProps) {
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
          onClick={() => onMonthChange(new Date(year, month - 1, 1))}
          aria-label="Previous month"
        >‹</button>
        <span className="calendar__month-label">
          {new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(viewMonth)}
        </span>
        <button
          type="button"
          className="calendar__nav-btn"
          onClick={() => onMonthChange(new Date(year, month + 1, 1))}
          aria-label="Next month"
        >›</button>
      </div>
      <div className="calendar__grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => (
          <span key={d} className="calendar__dow">{d}</span>
        ))}
        {cells.map((day, i) => {
          const date = new Date(year, month, i - offset + 1);
          const inWeek = toDateStr(startOfWeek(date)) === toDateStr(weekStart);
          const weekClass = inWeek ? ' calendar__day--in-week' : '';
          const dateStr = toDateStr(date);
          if (!day) return <span key={dateStr} className={`calendar__blank${weekClass}`} />;
          const hasEntry = entryDates.has(dateStr);
          const isSelected = selectedDay === dateStr;
          const className = [
            'calendar__cell',
            hasEntry && 'calendar__cell--entry',
            isSelected && 'calendar__cell--selected',
          ].filter(Boolean).join(' ');
          return (
            <span key={dateStr} className={`calendar__day${weekClass}`}>
              <button
                type="button"
                className={className}
                aria-pressed={inWeek}
                onClick={() => {
                  onWeekSelect(startOfWeek(date));
                  onDaySelect(hasEntry && !isSelected ? dateStr : null);
                }}
              >
                {day}
              </button>
            </span>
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
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const monthCache = useRef<Map<string, Entry[]>>(new Map());
  const requestId = useRef(0);

  // A week can cross into a neighbouring month, which then has to be loaded too
  const monthKeys = [...new Set([viewMonth, weekStart, addDays(weekStart, 6)].map(monthKey))].sort().join();

  const loadMonths = useCallback((keys: string[]) => {
    const rid = ++requestId.current;
    const cache = monthCache.current;
    const showCached = () => setEntries(keys.flatMap(key => cache.get(key) ?? []));
    const missing = keys.filter(key => !cache.has(key));
    setError(null);
    if (missing.length === 0) {
      showCached();
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all(
      missing.map(key => {
        const [y, m] = key.split('-').map(Number);
        const { from, to } = monthDateRange(new Date(y, m - 1, 1));
        return listEntries(from, to).then(data => { cache.set(key, data); });
      })
    )
      .then(() => {
        if (requestId.current === rid) showCached();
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
    loadMonths(monthKeys.split(','));
  }, [monthKeys, loadMonths]);

  useEffect(() => {
    if (!id) loadMonths(monthKeys.split(','));
  }, [id, monthKeys, loadMonths]);

  const changeMonth = useCallback((month: Date) => {
    const today = new Date();
    setViewMonth(month);
    setWeekStart(startOfWeek(monthKey(month) === monthKey(today) ? today : month));
    setSelectedDay(null);
  }, []);

  const visibleEntries = useMemo(() => {
    const days = new Set(
      selectedDay ? [selectedDay] : Array.from({ length: 7 }, (_, i) => toDateStr(addDays(weekStart, i)))
    );
    return entries
      .filter(e => e.timestamp && days.has(toDateStr(e.timestamp)))
      .sort((a, b) => Date.parse(b.timestamp!) - Date.parse(a.timestamp!));
  }, [entries, weekStart, selectedDay]);

  if (id) return <EntryDetail id={id} />;

  const listHeading = selectedDay
    ? formatDayHeading(selectedDay)
    : formatWeekHeading(weekStart);

  return (
    <main className="entries-view">
      <div className="entries-view__layout">
        <aside className="entries-view__sidebar">
          <Calendar
            entries={entries}
            viewMonth={viewMonth}
            onMonthChange={changeMonth}
            weekStart={weekStart}
            onWeekSelect={setWeekStart}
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
                  {visibleEntries.length} {visibleEntries.length === 1 ? 'entry' : 'entries'}
                </span>
                {selectedDay && (
                  <button
                    type="button"
                    className="entries-view__clear-day"
                    onClick={() => setSelectedDay(null)}
                  >
                    ← Whole week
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

          {!loading && !error && visibleEntries.length === 0 && (
            <div className="entries-view__empty">
              <p>
                {selectedDay
                  ? 'No entries on this day.'
                  : 'No entries this week.'}
              </p>
            </div>
          )}

          {!loading && !error && visibleEntries.length > 0 && (
            <div className="entries-view__list">
              {visibleEntries.map(e => <EntryCard key={e.entry_id} entry={e} />)}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import EntryCard from '.';
import type { Entry } from '../../types/entry';

const baseEntry: Entry = { entry_id: 'e1', user_id: 'u1', entry: 'Hello world' };

function renderCard(entry: Entry) {
  const { container } = render(
    <MemoryRouter><EntryCard entry={entry} /></MemoryRouter>
  );
  return container;
}

describe('EntryCard', () => {
  it('renders entry text', () => {
    renderCard(baseEntry);
    expect(screen.getByText('Hello world')).toBeTruthy();
  });

  it('links to the entry detail page', () => {
    renderCard(baseEntry);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/entry/e1');
  });

  it('renders long multi-line entries in full', () => {
    const text = `${'a'.repeat(500)}\n\n${'b'.repeat(500)}`;
    const container = renderCard({ ...baseEntry, entry: text });
    expect(container.querySelector('.entry-card__text')?.textContent).toBe(text);
  });

  it('renders date element when timestamp is provided', () => {
    const container = renderCard({ ...baseEntry, timestamp: '2024-03-15T10:30:00.000Z' });
    expect(container.querySelector('.entry-card__date')).toBeTruthy();
  });

  it('omits date element when timestamp is absent', () => {
    const container = renderCard(baseEntry);
    expect(container.querySelector('.entry-card__date')).toBeNull();
  });

  it('renders location when provided', () => {
    const container = renderCard({ ...baseEntry, location: 'Berlin' });
    expect(container.querySelector('.entry-card__location')?.textContent).toBe('Berlin');
  });

  it('omits location element when absent', () => {
    const container = renderCard(baseEntry);
    expect(container.querySelector('.entry-card__location')).toBeNull();
  });

  it('renders one tag per non-empty group with its values joined', () => {
    renderCard({
      ...baseEntry,
      tags: { people: ['Anna', 'Mark'], locations: [], topics: ['work'], mood: 'calm', time_markers: [] },
    });
    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual([
      '👤 Anna, Mark',
      '🏷️ work',
      '🙂 calm',
    ]);
  });

  it.each([
    ['null', null],
    ['empty', { people: [], locations: [], topics: [], mood: null, time_markers: [] }],
  ])('omits the tag list when tags are %s', (_, tags) => {
    renderCard({ ...baseEntry, tags });
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('passes target prop to the link', () => {
    const { container } = render(
      <MemoryRouter><EntryCard entry={baseEntry} target="_blank" /></MemoryRouter>
    );
    expect(container.querySelector('a')?.getAttribute('target')).toBe('_blank');
  });

  it('link has no target when prop is omitted', () => {
    const container = renderCard(baseEntry);
    expect(container.querySelector('a')?.getAttribute('target')).toBeNull();
  });
});

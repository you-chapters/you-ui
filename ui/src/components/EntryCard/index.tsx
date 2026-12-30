import { Link } from 'react-router-dom';
import type { Entry, EntryTags } from '../../types/entry';
import './EntryCard.css';

interface Props {
  entry: Entry;
  target?: React.HTMLAttributeAnchorTarget;
}

function formatDate(raw?: string) {
  if (!raw) return null;
  try {
    const d = new Date(raw);
    const day = d.getDate();
    const month = d.toLocaleString('en-GB', { month: 'long' });
    const year = d.getFullYear();
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return `${day} ${month} ${year}, ${time}`;
  } catch {
    return null;
  }
}

function tagGroups(tags?: EntryTags | null) {
  if (!tags) return [];
  return [
    { label: 'People', icon: '👤', values: tags.people },
    { label: 'Places', icon: '📍', values: tags.locations },
    { label: 'Topics', icon: '🏷️', values: tags.topics },
    { label: 'Mood', icon: '🙂', values: tags.mood ? [tags.mood] : [] },
    { label: 'Time', icon: '🕒', values: tags.time_markers },
  ].filter(group => group.values?.length);
}

export default function EntryCard({ entry, target }: Props) {
  const date = formatDate(entry.timestamp);
  const groups = tagGroups(entry.tags);

  return (
    <Link to={`/entry/${entry.entry_id}`} className="entry-card" target={target}>
      {date && <p className="entry-card__date">{date}</p>}
      {entry.location && <p className="entry-card__location">{entry.location}</p>}
      <p className="entry-card__text">{entry.entry}</p>
      {groups.length > 0 && (
        <ul className="entry-card__tags">
          {groups.map(({ label, icon, values }) => (
            <li key={label} className="entry-card__tag" title={label}>
              <span role="img" aria-label={label}>{icon}</span> {values.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </Link>
  );
}
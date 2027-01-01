import { useMemo, useState } from 'react';
import { EXECUTIVE_GROUPS } from '../data/site';
import type { ChapterExecutive } from '../lib/content';

type DisplayExecutive = { id: string; name: string; role: string; src: string; alt: string };
export default function Team({ executives = [] }: { executives?: ChapterExecutive[] }) {
  const groups = useMemo<DisplayExecutive[][]>(() => {
    if (executives.length) {
      const grouped = new Map<string, DisplayExecutive[]>();
      executives.forEach((person) => {
        const key = person.groupName || 'Executive Team';
        const group = grouped.get(key) ?? [];
        group.push({ id: person.id, name: person.name, role: person.role, src: person.photoUrl || '', alt: person.name });
        grouped.set(key, group);
      });
      return Array.from(grouped.values());
    }
    return EXECUTIVE_GROUPS.map((group, groupIndex) => group.map((person, index) => ({
      id: `fallback-${groupIndex}-${index}`, name: person.name, role: person.role, src: person.src, alt: person.alt,
    })));
  }, [executives]);
  const [groupIndex, setGroupIndex] = useState(0);
  const isLastGroup = groupIndex === groups.length - 1;
  const safeIndex = Math.min(groupIndex, Math.max(0, groups.length - 1));

  return (
    <section className="section team" id="team">
      <div className="container">
        <p className="eyebrow">Leadership</p>
        <h2>Meet Your Executives</h2>
        <div className="team-carousel" aria-live="polite">
          {groups.map((group, index) => (
            <div key={index} className={`team-grid team-grid-group${index === safeIndex ? ' is-visible' : ''}`} hidden={index !== safeIndex}>
              {group.map((member) => (
                <article className="team-card" key={member.id}>
                  {member.src ? <img className="team-photo" src={member.src} alt={member.alt} loading="lazy" /> : <div className="team-photo team-photo-placeholder" aria-label="No executive photo uploaded">G</div>}
                  <h3>{member.name}</h3><span>{member.role}</span>
                </article>
              ))}
            </div>
          ))}
        </div>
        {groups.length > 1 && <button className="view-more-btn" id="view-more-executives" type="button" aria-expanded={isLastGroup} aria-label={isLastGroup ? 'Return to core executives' : 'Show next executive group'} onClick={() => setGroupIndex((index) => (index + 1) % groups.length)}>
          {isLastGroup ? <>Return to Core <span aria-hidden="true">↺</span></> : <>View More <span aria-hidden="true">+</span></>}
        </button>}
      </div>
    </section>
  );
}

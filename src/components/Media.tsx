import type { ImgHTMLAttributes, SyntheticEvent } from 'react';
import { CHURCH_DUES_REEL, PRAYER_MEETING_REEL } from '../data/site';
import type { MediaUpdate, SlideshowImage } from '../lib/content';
import Slideshow from './Slideshow';

/** <img> that swaps to a backup URL once if the primary file fails to load. */
function FallbackImg({ fallback, ...props }: ImgHTMLAttributes<HTMLImageElement> & { fallback: string }) {
  const onError = (event: SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = 'true';
    img.src = fallback;
  };
  return <img {...props} onError={onError} />;
}

const playIconStyle = { width: 48, height: 48 };

/** The authored reels shown when there are no published media updates. */
function StaticReels({ slideshowImages }: { slideshowImages?: SlideshowImage[] }) {
  return (
    <>
      <article className="reel-card" id="event-highlights-reel">
        <Slideshow images={slideshowImages} />
        <div className="reel-info"><h3>Event Highlights</h3><span>Recent chapter events and activities</span></div>
      </article>
      <article className="reel-card">
        <a href={CHURCH_DUES_REEL.href} className="reel-link" aria-label={CHURCH_DUES_REEL.ariaLabel}>
          <div className="reel-thumb"><FallbackImg src={CHURCH_DUES_REEL.src} fallback={CHURCH_DUES_REEL.fallback} alt={CHURCH_DUES_REEL.alt} loading="lazy" /></div>
          <div className="reel-info"><h3>{CHURCH_DUES_REEL.title}</h3><span>{CHURCH_DUES_REEL.subtitle}</span></div>
        </a>
      </article>
      <article className="reel-card">
        <a href={PRAYER_MEETING_REEL.href} target="_blank" rel="noopener noreferrer" className="reel-link" aria-label={PRAYER_MEETING_REEL.ariaLabel}>
          <div className="reel-thumb"><FallbackImg src={PRAYER_MEETING_REEL.src} fallback={PRAYER_MEETING_REEL.fallback} alt={PRAYER_MEETING_REEL.alt} loading="lazy" /></div>
          <div className="reel-info"><h3>{PRAYER_MEETING_REEL.title}</h3><span>{PRAYER_MEETING_REEL.subtitle}</span></div>
        </a>
      </article>
      <article className="reel-card">
        <div className="reel-thumb" style={{ background: 'var(--yellow)' }}>
          <svg className="reel-play-icon" viewBox="0 0 24 24" aria-hidden="true" style={{ ...playIconStyle, fill: 'var(--charcoal)' }}><path d="M8 5v14l11-7z" /></svg>
        </div>
        <div className="reel-info"><h3>Upcoming Event</h3><span>Stay tuned for details</span></div>
      </article>
      <article className="reel-card">
        <div className="reel-thumb" style={{ background: 'var(--royal-deep)' }}>
          <svg className="reel-play-icon" viewBox="0 0 24 24" aria-hidden="true" style={{ ...playIconStyle, fill: 'var(--yellow)' }}><path d="M8 5v14l11-7z" /></svg>
        </div>
        <div className="reel-info"><h3>Share Your Story</h3><span>Submit a reel</span></div>
      </article>
      <button className="reel-card reel-view-more" type="button" aria-label="View more reels">
        <div className="reel-thumb">
          <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 36, height: 36, fill: 'none', stroke: 'var(--yellow)', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' }}><path d="M5 12h14M12 5l7 7-7 7" /></svg>
        </div>
        <div className="reel-info"><h3>View More Reels</h3><span>Explore all content</span></div>
      </button>
    </>
  );
}

function isImageType(type: string) { return type === 'image' || type.startsWith('image/'); }
function isVideoType(type: string) { return type === 'video' || type.startsWith('video/'); }

/** A reel built from a media update published in the admin portal. */
function PublishedReel({ update }: { update: MediaUpdate }) {
  const isVideo = isVideoType(update.mediaType);
  return (
    <article className="reel-card">
      <div className="reel-thumb">
        {isVideo ? <video src={update.mediaUrl} controls preload="metadata" aria-label={update.title} /> : <img src={update.mediaUrl} alt={update.title} loading="lazy" />}
      </div>
      <div className="reel-info"><h3>{update.title}</h3><span>{update.body || 'GNAAS CCTU update'}</span></div>
    </article>
  );
}

export default function Media({ updates, slideshowImages }: { updates: MediaUpdate[] | null; slideshowImages?: SlideshowImage[] }) {
  const published = (updates ?? []).filter((update) =>
    typeof update.mediaUrl === 'string' &&
    typeof update.mediaType === 'string' &&
    (isImageType(update.mediaType) || isVideoType(update.mediaType)),
  );

  return (
    <section className="section media" id="media">
      <div className="container">
        <p className="eyebrow">Media</p>
        <h2>Sermons and Announcements</h2>
        <p className="section-sub">Explore our latest media highlights, featured announcements, and community reels below.</p>
        <div className="reels-row" id="media-updates-list" tabIndex={0} aria-label="Community reels, scroll horizontally">
          {published.length ? <><article className="reel-card" id="event-highlights-reel"><Slideshow images={slideshowImages} /><div className="reel-info"><h3>Event Highlights</h3><span>Recent chapter events and activities</span></div></article>{published.map((update) => <PublishedReel key={update.id ?? update.mediaUrl} update={update} />)}</> : <StaticReels slideshowImages={slideshowImages} />}
        </div>
      </div>
    </section>
  );
}

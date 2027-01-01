import { useEffect, useMemo, useState } from 'react';
import { MINISTRIES } from '../data/site';
import type { MinistryMedia } from '../lib/content';

const KEYS = ['music', 'welfare', 'evangelism', 'sports', 'education', 'social'] as const;
type MinistryKey = typeof KEYS[number];
type DetailTab = 'overview' | 'photos' | 'videos' | 'documents';

export default function Ministries({ media = [] }: { media?: MinistryMedia[] }) {
  const [selected, setSelected] = useState<MinistryKey | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [photoIndex, setPhotoIndex] = useState(0);
  const active = selected ? MINISTRIES[KEYS.indexOf(selected)] : null;
  const items = useMemo(() => media.filter((item) => item.ministryKey === selected), [media, selected]);
  const photos = items.filter((item) => item.mediaType === 'image');
  const videos = items.filter((item) => item.mediaType === 'video');
  const documents = items.filter((item) => item.mediaType === 'document');
  useEffect(() => { setPhotoIndex(0); }, [selected]);
  useEffect(() => {
    if (detailTab !== 'photos' || photos.length < 2) return;
    const timer = window.setInterval(() => setPhotoIndex((index) => (index + 1) % photos.length), 4500);
    return () => window.clearInterval(timer);
  }, [detailTab, photos.length]);
  const openMinistry = (key: MinistryKey) => {
    setSelected(key);
    setDetailTab('overview');
    window.setTimeout(() => document.getElementById('ministry-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };
  return (
    <section className="section ministries" id="ministries">
      <div className="container">
        <p className="eyebrow">Get Involved</p>
        <h2>Ministries &amp; departments</h2>
        <p className="section-sub">Find your place, explore our activities and see how each ministry serves the chapter.</p>
        <div className="ministry-grid">
          {MINISTRIES.map((ministry, index) => (
            <button className={`ministry-card ministry-card-button${selected === KEYS[index] ? ' is-selected' : ''}`} key={ministry.title} type="button" onClick={() => openMinistry(KEYS[index])} aria-pressed={selected === KEYS[index]}>
              <span className="ministry-icon" aria-hidden="true">{ministry.icon}</span><h3>{ministry.title}</h3><p>{ministry.text}</p><span className="ministry-explore">Explore ministry <span aria-hidden="true">→</span></span>
            </button>
          ))}
        </div>
        {active && (
          <section className="ministry-detail" id="ministry-detail" aria-labelledby="ministry-detail-title">
            <div className="ministry-detail-heading"><div><p className="eyebrow">Get Involved / {active.title}</p><h3 id="ministry-detail-title">{active.title}</h3><p>{active.text}</p></div><button type="button" className="ministry-close" onClick={() => setSelected(null)} aria-label="Close ministry details">×</button></div>
            <div className="ministry-detail-tabs" role="tablist" aria-label={`${active.title} content`}>
              {(['overview', 'photos', 'videos', 'documents'] as const).map((tab) => (
                <button key={tab} type="button" role="tab" aria-selected={detailTab === tab} className={detailTab === tab ? 'active' : ''} onClick={() => setDetailTab(tab)}>
                  {tab === 'overview' ? 'Overview' : tab === 'photos' ? `Photos & slideshows (${photos.length})` : tab === 'videos' ? `Videos (${videos.length})` : `Documents (${documents.length})`}
                </button>
              ))}
            </div>
            {detailTab === 'overview' && <div className="ministry-overview"><p>{active.text}</p><p>Discover recent programmes, worship moments, service projects, learning resources and fellowship activities from the {active.title} ministry. New photos, videos and documents will appear here as the chapter shares them.</p><div className="ministry-overview-actions"><button type="button" onClick={() => setDetailTab('photos')}>View photos <span>→</span></button><button type="button" onClick={() => setDetailTab('videos')}>Watch videos <span>→</span></button><button type="button" onClick={() => setDetailTab('documents')}>View documents <span>→</span></button></div></div>}
            {detailTab === 'photos' && <div className="ministry-gallery">{photos.length === 0 ? <div className="ministry-empty"><strong>No photos have been published yet.</strong><p>Check back soon for updates from the {active.title} ministry.</p></div> : <article className="ministry-photo-slideshow"><img src={photos[photoIndex]?.mediaUrl} alt={photos[photoIndex]?.title || active.title} /><div className="ministry-photo-caption"><div><strong>{photos[photoIndex]?.title}</strong><p>{photos[photoIndex]?.description}</p></div><span>{photoIndex + 1} / {photos.length}</span></div>{photos.length > 1 && <div className="ministry-photo-controls"><button type="button" aria-label="Previous photo" onClick={() => setPhotoIndex((index) => (index - 1 + photos.length) % photos.length)}>← Previous</button><button type="button" aria-label="Next photo" onClick={() => setPhotoIndex((index) => (index + 1) % photos.length)}>Next →</button></div>}</article>}</div>}
            {detailTab === 'videos' && <div className="ministry-gallery">{videos.length === 0 ? <div className="ministry-empty"><strong>No videos have been published yet.</strong><p>Check back soon for updates from the {active.title} ministry.</p></div> : videos.map((item) => <article className="ministry-media-card" key={item.id}><video src={item.mediaUrl} controls preload="metadata" /><div><h4>{item.title}</h4>{item.description && <p>{item.description}</p>}</div></article>)}</div>}
            {detailTab === 'documents' && <div className="ministry-gallery ministry-documents">{documents.length === 0 ? <div className="ministry-empty"><strong>No documents have been published yet.</strong><p>Check back soon for resources from the {active.title} ministry.</p></div> : documents.map((item) => <article className="ministry-media-card ministry-document-card" key={item.id}><div className="ministry-document-icon" aria-hidden="true">▤</div><div><h4>{item.title}</h4>{item.description && <p>{item.description}</p>}<a href={item.mediaUrl} target="_blank" rel="noreferrer" download>Open / download document ↗</a></div></article>)}</div>}
          </section>
        )}
      </div>
    </section>
  );
}

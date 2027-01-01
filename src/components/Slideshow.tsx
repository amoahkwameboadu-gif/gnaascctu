import { useEffect, useState } from 'react';
import { SLIDESHOW_IMAGES, SLIDE_DURATION } from '../data/site';
import type { SlideshowImage } from '../lib/content';

export default function Slideshow({ images = [] }: { images?: SlideshowImage[] }) {
  const slides = images.length ? images.map((image) => ({ id: image.id, src: image.imageUrl, title: image.title, caption: image.caption })) : SLIDESHOW_IMAGES.map((src, index) => ({ id: src, src, title: `Event Highlight ${index + 1}`, caption: '' }));
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = slides.length;

  useEffect(() => {
    if (paused || total < 2) return;
    const interval = window.setInterval(() => setCurrentSlide((index) => (index + 1) % total), SLIDE_DURATION);
    return () => window.clearInterval(interval);
  }, [paused, total]);

  useEffect(() => { if (currentSlide >= total) setCurrentSlide(0); }, [currentSlide, total]);
  const goToSlide = (index: number) => setCurrentSlide((index + total) % total);

  return (
    <div className="reel-thumb slideshow-container" aria-label="Event Highlights slideshow" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="slideshow-track" id="slideshow-track" style={{ transform: `translateX(${-currentSlide * 100}%)` }}>
        {slides.map((slide, index) => <div className="slideshow-slide" key={slide.id}><img src={slide.src} alt={slide.title || `Event Highlight ${index + 1}`} loading="lazy" />{slide.caption && <span className="slideshow-caption">{slide.caption}</span>}</div>)}
      </div>
      {total > 1 && <div className="slideshow-indicators" id="slideshow-indicators" aria-label="Slide indicators">
        {slides.map((slide, index) => <button key={slide.id} className={`slideshow-indicator${index === currentSlide ? ' active' : ''}`} aria-label={`Go to slide ${index + 1}`} aria-pressed={index === currentSlide} onClick={() => goToSlide(index)} />)}
      </div>}
    </div>
  );
}

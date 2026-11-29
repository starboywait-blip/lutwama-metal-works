import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const prefersReducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

/**
 * Auto-playing cross-fade slideshow.
 * - pauses while the mouse is over it, a control has focus, or the tab is hidden
 * - arrows + dots for manual control, never autoplays for people who reduce motion
 * - a picture that fails to load is skipped; `children` is drawn underneath as the fallback
 */
export default function ImageSlider({
  images = [],
  alt = '',
  interval = 4000,
  className = '',
  imgClassName = 'object-cover',
  controls = true,
  decorative = false,
  children
}) {
  const [failed, setFailed] = useState({});
  const list = images.filter((src) => src && !failed[src]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(typeof document !== 'undefined' && document.hidden);
  const count = list.length;
  const timer = useRef(null);

  useEffect(() => { setIndex(0); }, [images.join('|')]);
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const go = useCallback((n) => setIndex((i) => (count ? (i + n + count) % count : 0)), [count]);

  useEffect(() => {
    clearInterval(timer.current);
    if (count < 2 || paused || hidden || prefersReducedMotion()) return undefined;
    timer.current = setInterval(() => go(1), interval);
    return () => clearInterval(timer.current);
  }, [count, paused, hidden, interval, go, index]);

  const active = count ? index % count : 0;

  return (
    <div
      className={`${/\babsolute\b/.test(className) ? '' : 'relative'} overflow-hidden ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role={decorative ? undefined : 'group'}
      aria-roledescription={decorative ? undefined : 'carousel'}
      aria-label={decorative ? undefined : alt}
    >
      {children}
      {list.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={decorative ? '' : `${alt} (${i + 1} of ${count})`}
          aria-hidden={decorative || i !== active ? 'true' : undefined}
          loading={i === 0 ? 'eager' : 'lazy'}
          onError={() => setFailed((f) => ({ ...f, [src]: true }))}
          className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${imgClassName} ${i === active ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}

      {controls && count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); go(-1); }}
            aria-label="Previous picture"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 h-9 w-9 inline-flex items-center justify-center bg-navy-950/70 text-white hover:bg-royal-500 hover:text-navy-950 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); go(1); }}
            aria-label="Next picture"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 h-9 w-9 inline-flex items-center justify-center bg-navy-950/70 text-white hover:bg-royal-500 hover:text-navy-950 transition-colors"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="absolute bottom-2 left-0 right-0 z-10 flex justify-center gap-1.5">
            {list.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={(e) => { e.stopPropagation(); setIndex(i); }}
                aria-label={`Show picture ${i + 1}`}
                aria-current={i === active}
                className="h-3 w-3 inline-flex items-center justify-center"
              >
                <span className={`block h-1.5 transition-all ${i === active ? 'w-5 bg-royal-500' : 'w-1.5 bg-white/60'}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

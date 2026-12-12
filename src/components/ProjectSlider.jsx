import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, MapPin } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { getWhatsAppInquiryUrl } from '../utils/whatsapp';

const AUTO_MS = 6500;

/**
 * Past projects as slides. Each slide is ONE photo plus that project's details, so the picture
 * and its details always slide in and out together.
 */
export default function ProjectSlider({ projects }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const count = projects.length;

  // If the list shrinks (a project was deleted), stay on a slide that exists.
  useEffect(() => { if (active >= count) setActive(0); }, [count, active]);

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setActive((i) => (i + 1) % count), AUTO_MS);
    return () => clearInterval(id);
  }, [count, paused]);

  const go = (i) => setActive(((i % count) + count) % count);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Past projects"
      className="relative bg-slate-50 border border-slate-200 shadow-industrial overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(active + 1);
        if (e.key === 'ArrowLeft') go(active - 1);
      }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      <div
        className="flex transition-transform duration-700 ease-in-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${active * 100}%)` }}
      >
        {projects.map((project, i) => {
          const photo = project.images && project.images[0];
          const current = i === active;
          return (
            <article
              key={project.id}
              aria-hidden={!current}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              className="w-full shrink-0 grid grid-cols-1 md:grid-cols-2"
            >
              <div className="relative bg-navy-900 aspect-[4/3] md:aspect-auto md:min-h-[360px]">
                {photo && (
                  <img
                    src={photo}
                    alt={project.title}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="p-6 sm:p-10 flex flex-col justify-center">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] uppercase tracking-stencil text-royal-700">
                  {project.location && (
                    <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{project.location}</span>
                  )}
                  {project.completed && (
                    <span className="flex items-center gap-1.5 text-slate-600"><Calendar className="w-3.5 h-3.5" aria-hidden="true" />{project.completed}</span>
                  )}
                </div>
                <h3 className="mt-3 font-display text-3xl sm:text-4xl font-bold uppercase leading-tight text-navy-900">{project.title}</h3>
                {project.description && (
                  <p className="mt-4 text-base text-slate-600 leading-relaxed whitespace-pre-line">{project.description}</p>
                )}
                <a
                  href={getWhatsAppInquiryUrl(`Hello Lutwama Metal Works, I saw your past project "${project.title}"${project.location ? ' in ' + project.location : ''} and would like a similar fabrication quote.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={current ? 0 : -1}
                  className="mt-6 self-start inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-sm transition-all"
                >
                  <WhatsAppIcon className="w-4 h-4 text-green-700 fill-current" />
                  <span>Request Similar Build on WhatsApp</span>
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {count > 1 && (
        <div className="flex items-center justify-between gap-3 px-3 sm:px-5 py-3 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => go(active - 1)}
            aria-label="Previous project"
            className="h-11 w-11 shrink-0 inline-flex items-center justify-center bg-navy-900 text-white hover:bg-royal-500 hover:text-navy-950 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="flex flex-wrap justify-center gap-0.5">
            {projects.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show project ${i + 1}: ${p.title}`}
                aria-current={i === active}
                className="group flex h-6 min-w-6 items-center justify-center"
              >
                <span className={`block h-2.5 transition-all ${i === active ? 'w-7 bg-royal-500' : 'w-2.5 bg-slate-300 group-hover:bg-slate-400'}`} />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(active + 1)}
            aria-label="Next project"
            className="h-11 w-11 shrink-0 inline-flex items-center justify-center bg-navy-900 text-white hover:bg-royal-500 hover:text-navy-950 transition-colors"
          >
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

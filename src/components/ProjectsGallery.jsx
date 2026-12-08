import WhatsAppIcon from './WhatsAppIcon';
import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  MapPin, 
  Calendar, 
  ShieldCheck, 
  Star, 
  ArrowRight, 
  Wrench
} from 'lucide-react';
import { PROJECTS } from '../data/projects';
import { getWhatsAppInquiryUrl } from '../utils/whatsapp';
import ImageSlider from './ImageSlider';

export default function ProjectsGallery() {
  const [activeFilter, setActiveFilter] = useState("All");
  // Real site photos posted by the admin. Until the first one is posted, the sample cards below are shown.
  const [posted, setPosted] = useState([]);
  useEffect(() => {
    let alive = true;
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => { if (alive && Array.isArray(d)) setPosted(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const categories = ["All", "Gates & Security", "Car Shades", "Structural Steel", "Container Modification"];

  const filteredProjects = activeFilter === "All"
    ? PROJECTS
    : PROJECTS.filter(p => p.category.includes(activeFilter) || activeFilter.includes(p.category));

  return (
    <section id="projects" className="bg-white py-16 lg:py-24 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-forge-50 text-royal-700 font-mono text-[11px] font-medium uppercase tracking-stencil mb-3 border border-forge-100">
            <Building2 className="w-4 h-4 text-royal-600" />
            <span>Proven Craftsmanship</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-navy-800 tracking-tight">
            Recent Fabrication Projects Across Kampala
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
            From residential compound gates in Lubowa to heavy industrial roof trusses in Namanve Business Park. Take a look at recent structural installations completed by our Kibuye fabrication crew.
          </p>

          {/* Filter Pills (sample cards only) */}
          {posted.length === 0 && <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeFilter === cat
                    ? 'bg-royal-500 text-navy-950 shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>}
        </div>

        {/* Projects Grid */}
        {posted.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posted.map((project) => (
              <article key={project.id} className="bg-slate-50 border border-slate-200 overflow-hidden shadow-sm hover:shadow-industrial transition-all flex flex-col">
                <ImageSlider images={project.images} alt={project.title} interval={4500} className="h-64 w-full bg-navy-900" />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-stencil text-royal-700">
                    {project.location && (
                      <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{project.location}</span>
                    )}
                    {project.completed && (
                      <span className="flex items-center gap-1.5 text-slate-600"><Calendar className="w-3.5 h-3.5" aria-hidden="true" />{project.completed}</span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-bold uppercase leading-tight text-navy-900">{project.title}</h3>
                  {project.description && <p className="mt-2 mb-5 text-sm text-slate-600 leading-relaxed whitespace-pre-line">{project.description}</p>}
                  <a
                    href={getWhatsAppInquiryUrl(`Hello Lutwama Metal Works, I saw your past project "${project.title}"${project.location ? ' in ' + project.location : ''} and would like a similar fabrication quote.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 hover:border-slate-300 font-bold text-xs py-2.5 mt-auto transition-all"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 text-green-600 fill-current" />
                    <span>Request Similar Build on WhatsApp</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className="bg-slate-50 rounded-none border border-slate-200 overflow-hidden shadow-sm hover:shadow-industrial transition-all flex flex-col justify-between"
            >
              <div>
                {/* Blueprint Card Header */}
                <div className="bg-navy-800 text-white p-5 relative overflow-hidden">
                  <div 
                    className="absolute inset-0 opacity-10 pointer-events-none"
                    style={{
                      backgroundImage: 'linear-gradient(#94A3B8 1px, transparent 1px), linear-gradient(90deg, #94A3B8 1px, transparent 1px)',
                      backgroundSize: '16px 16px'
                    }}
                  />
                  <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-royal-400 mb-2">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-royal-500" />
                      {project.location}
                    </span>
                    <span className="bg-navy-900/80 px-2 py-0.5 rounded border border-navy-700">
                      {project.duration}
                    </span>
                  </div>
                  <h3 className="relative z-10 font-bold text-base text-white line-clamp-2">
                    {project.title}
                  </h3>
                </div>

                {/* Content */}
                <div className="p-5 space-y-4">
                  {/* Steel Specification Tag */}
                  <div className="bg-white p-3 rounded-none border border-slate-200 text-xs">
                    <span className="text-slate-600 font-mono text-[10px] uppercase block font-bold">
                      Steel Standard & Coating:
                    </span>
                    <span className="font-semibold text-slate-800 block mt-0.5">
                      {project.steelSpec}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {project.description}
                  </p>

                  {/* Client Testimonial */}
                  <div className="bg-forge-50 p-3.5 rounded-none border border-forge-100 text-xs italic text-slate-700">
                    <div className="flex items-center gap-1 text-amber-500 mb-1.5 not-italic">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    {project.clientReview}
                  </div>
                </div>
              </div>

              {/* Card Footer WhatsApp Inquire */}
              <div className="p-5 pt-0">
                <a
                  href={getWhatsAppInquiryUrl(`Hello Lutwama Metal Works, I saw your past project "${project.title}" in ${project.location} and would like a similar fabrication quote.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 hover:border-slate-300 font-bold text-xs py-2.5 rounded-none transition-all shadow-sm"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 text-green-600 fill-current" />
                  <span>Request Similar Build on WhatsApp</span>
                </a>
              </div>
            </div>
          ))}
        </div>
        )}

        {/* Bottom Banner */}
        <div className="mt-12 bg-navy-900 rounded-none p-8 text-white text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6 border border-navy-700">
          <div>
            <h3 className="text-xl font-black">Have an architectural drawing or custom design?</h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Send your blueprints, sketches, or site photos directly to our Kibuye engineering desk via WhatsApp for instant review and costing.
            </p>
          </div>
          <a
            href={getWhatsAppInquiryUrl("Hello Lutwama Metal Works, I have custom drawings/plans I want fabricated. Please review.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-royal-500 hover:bg-royal-400 text-navy-950 font-bold text-sm px-6 py-3 rounded-none transition-all shadow-industrial shrink-0"
          >
            <WhatsAppIcon className="w-4 h-4 fill-current" />
            <span>Send Blueprint to WhatsApp</span>
          </a>
        </div>

      </div>
    </section>
  );
}

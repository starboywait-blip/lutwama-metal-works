import React from 'react';
import { ShieldCheck, Layers, Wrench, Truck } from 'lucide-react';

export default function TrustBadges() {
  const guarantees = [
    {
      icon: ShieldCheck,
      title: "Anti-Rust Red Oxide Primer",
      description: "Every steel beam, frame, and joint is thoroughly coated with zinc phosphate red oxide primer to withstand tropical humidity and rains."
    },
    {
      icon: Layers,
      title: "Heavy-Gauge Certified Steel",
      description: "We strictly fabricate with 14-gauge (2.0mm) & 16-gauge structural mild steel tubing and solid bar stock. Zero flimsy imitation metal."
    },
    {
      icon: Wrench,
      title: "Precision MIG & Arc Welding",
      description: "Flawless weld penetration with ground-flush seams. Continuous load-tested welds for maximum structural longevity and clean aesthetics."
    },
    {
      icon: Truck,
      title: "Kampala Delivery & On-Site Rigging",
      description: "Full-service workshop delivery, masonry expansion bolt anchoring, and site alignment across Kampala, Wakiso, and upcountry Uganda."
    }
  ];

  return (
    <section className="bg-concrete border-b border-slate-300 py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {guarantees.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="group relative bg-white border border-slate-300 border-t-4 border-t-royal-600 p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-industrial-hover hover:border-royal-500"
              >
                <div>
                  <div className="flex items-start justify-between mb-6">
                    <div className="w-12 h-12 bg-navy-900 text-royal-500 flex items-center justify-center">
                      <Icon className="w-6 h-6 stroke-[2]" aria-hidden="true" />
                    </div>
                    <span className="font-display font-black text-5xl leading-none text-slate-200 group-hover:text-royal-500/50 transition-colors" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold uppercase text-2xl leading-[1.05] text-navy-900 mb-3">
                    {item.title}
                  </h3>
                  <p className="text-[15px] text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="mt-6 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-x-2 stencil text-[10px] text-royal-700">
                  <span>Lutwama Guarantee</span>
                  <span aria-hidden="true">•</span>
                  <span className="text-slate-500">100% Inspected</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

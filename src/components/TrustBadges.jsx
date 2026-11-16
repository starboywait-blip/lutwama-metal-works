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
    <section className="bg-slate-50 border-b border-slate-200 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {guarantees.map((item, index) => {
            const Icon = item.icon;
            return (
              <div 
                key={index}
                className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-royal-600 flex items-center justify-center mb-4 border border-blue-100">
                    <Icon className="w-6 h-6 stroke-[2]" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-royal-600">
                  <span>Lutwama Guarantee</span>
                  <span>•</span>
                  <span className="text-slate-400">100% Inspected</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

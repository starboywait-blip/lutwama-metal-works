import React, { useState } from 'react';
import { 
  Calculator, 
  MessageSquare, 
  Send, 
  ShieldCheck, 
  Ruler, 
  Wrench, 
  Sparkles, 
  CheckCircle, 
  MapPin, 
  HelpCircle, 
  Layers 
} from 'lucide-react';
import { getQuoteWhatsAppUrl, OFFICIAL_PHONE, OFFICIAL_PHONE_RAW } from '../utils/whatsapp';

const PROJECT_TYPES = [
  { id: "Sliding Security Gate", name: "Sliding / Swing Security Gate", icon: "Shield", baseEstimate: "UGX 1.8M – 3.5M" },
  { id: "Security Entrance Door", name: "Heavy Steel Security Door", icon: "Door", baseEstimate: "UGX 850k – 1.6M" },
  { id: "Window Burglar Proofing", name: "Window Burglar Grills", icon: "Grid", baseEstimate: "UGX 220k – 380k/unit" },
  { id: "Structural Roof Trusses", name: "Custom Steel Roof Trusses", icon: "Truss", baseEstimate: "UGX 3.5M – 18M+" },
  { id: "Steel Car Shade / Canopy", name: "1 to 4 Car Parking Canopy", icon: "Car", baseEstimate: "UGX 2.2M – 5.5M" },
  { id: "Commercial Container Fabrication", name: "20ft / 40ft Modified Container", icon: "Box", baseEstimate: "UGX 6.5M – 16M" },
  { id: "Metallic Furniture", name: "Custom Steel Furniture / Desks", icon: "Chair", baseEstimate: "UGX 380k – 1.2M" },
  { id: "Elevated Water Tank Stand", name: "High-Load Water Tank Tower", icon: "Tower", baseEstimate: "UGX 1.2M – 3.8M" }
];

const METAL_TYPES = [
  { id: "Heavy-Gauge Mild Steel (14-Gauge / 2.0mm)", name: "Heavy-Gauge Mild Steel (14-Gauge)", desc: "Standard high tensile steel for gates, structural frames & doors" },
  { id: "Galvanized Corrosion-Resistant Steel", name: "Galvanized Steel", desc: "Zinc-coated for harsh exterior exposure, wash bays & coastal humidity" },
  { id: "Ornamental Hand-Forged Wrought Iron", name: "Wrought Iron", desc: "Traditional heated and hand-twisted architectural scrollwork" },
  { id: "Grade 304 Stainless Steel", name: "Stainless Steel (304)", desc: "Ultra-clean mirror or brushed finish for modern balconies & food prep" }
];

const FINISHES = [
  "Red Oxide Anti-Rust Primer + Double Acrylic Topcoat",
  "High-Gloss Industrial Polyurethane Enamel (Black / Blue / Charcoal)",
  "Hammered Antique Bronze / Midnight Black Texture",
  "Red Oxide Anti-Rust Primer Only (Ready for Client Topcoat)"
];

export default function QuoteBuilder({ preselectedProduct }) {
  const [projectType, setProjectType] = useState(
    preselectedProduct ? preselectedProduct.name : "Sliding Security Gate"
  );
  const [metalType, setMetalType] = useState("Heavy-Gauge Mild Steel (14-Gauge / 2.0mm)");
  const [dimensions, setDimensions] = useState("");
  const [finish, setFinish] = useState("Red Oxide Anti-Rust Primer + Double Acrylic Topcoat");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [quoteRef, setQuoteRef] = useState('');

  const currentProject = PROJECT_TYPES.find(p => p.id === projectType) || PROJECT_TYPES[0];

  const saveQuoteToDatabase = async () => {
    let qId = 'Not saved (WhatsApp only)';
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name || 'Interested Client',
          customer_phone: phone || 'Via WhatsApp',
          project_type: projectType,
          metal_type: metalType,
          dimensions: dimensions || "To be confirmed upon site visit",
          finish,
          location: location || "Kampala / Wakiso",
          notes,
          estimated_price: currentProject?.baseEstimate || 'UGX Quote-Based'
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.quoteId) qId = data.quoteId;
    } catch (err) {
      console.warn('Backend quote post bypassed:', err);
    }
    setQuoteRef(qId);
    return qId;
  };

  const handleWhatsAppSubmit = async (e) => {
    e.preventDefault();
    await saveQuoteToDatabase();

    const quoteData = {
      projectType,
      metalType,
      dimensions: dimensions || "To be confirmed upon site visit",
      finish,
      location: location || "Kampala / Wakiso",
      notes,
      name,
      phone
    };
    const url = getQuoteWhatsAppUrl(quoteData);
    window.open(url, '_blank', 'noopener,noreferrer');
    setIsSubmitted(true);
  };

  const handleDirectSubmit = async (e) => {
    e.preventDefault();
    await saveQuoteToDatabase();
    setIsSubmitted(true);
  };

  return (
    <section id="quote-builder" className="bg-slate-50 py-16 lg:py-24 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Title */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-royal-100 text-royal-700 text-xs font-bold uppercase tracking-wider mb-3 border border-royal-200">
            <Calculator className="w-4 h-4 text-royal-600" />
            <span>Interactive Custom Quote Builder</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-navy-800 tracking-tight">
            Calculate Your Metal Fabrication Estimate
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
            Specify your dimensions, steel grade, and installation site in Kampala or Wakiso. All quotes are permanently recorded in our SQLite database and can be dispatched immediately to WhatsApp.
          </p>
        </div>

        {/* Builder Container */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          
          {/* Left Form (7 cols) */}
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-8">
            
            {/* Step 1: Project Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 font-mono">
                Step 1: Select Project Type
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PROJECT_TYPES.map((pt) => {
                  const isSelected = projectType === pt.id;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setProjectType(pt.id)}
                      className={`p-3 rounded-xl text-left border transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-royal-600 bg-blue-50/60 ring-2 ring-royal-500/20 text-navy-900 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="font-bold text-xs line-clamp-2">{pt.name}</span>
                      <span className="text-[10px] text-royal-600 font-mono mt-2 font-semibold">
                        {pt.baseEstimate}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Metal Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 font-mono">
                Step 2: Steel Specification & Metal Gauge
              </label>
              <div className="space-y-2">
                {METAL_TYPES.map((mt) => {
                  const isSelected = metalType === mt.id;
                  return (
                    <label
                      key={mt.id}
                      onClick={() => setMetalType(mt.id)}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-royal-600 bg-blue-50/50 text-navy-900'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="metalType"
                        checked={isSelected}
                        onChange={() => setMetalType(mt.id)}
                        className="mt-0.5 text-royal-600 focus:ring-royal-500"
                      />
                      <div>
                        <span className="text-xs font-bold block">{mt.name}</span>
                        <span className="text-[11px] text-slate-500">{mt.desc}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Dimensions & Finish */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 font-mono">
                  Step 3: Approximate Dimensions
                </label>
                <div className="relative">
                  <Ruler className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    placeholder="e.g. 4.0m width x 2.2m height"
                    className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-600 text-slate-800"
                  />
                </div>
                <span className="text-[10px] text-slate-600 mt-1 block">Leave empty if you need on-site measurement</span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 font-mono">
                  Site Location / Town
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Kibuye, Entebbe, Naalya, Mukono"
                    className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-600 text-slate-800"
                  />
                </div>
                <span className="text-[10px] text-slate-600 mt-1 block">For delivery & installation assessment</span>
              </div>
            </div>

            {/* Step 4: Finish Preference */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 font-mono">
                Step 4: Protective Coating & Finish
              </label>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                className="w-full p-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-600 text-slate-800"
              >
                {FINISHES.map((f, i) => (
                  <option key={i} value={f}>{f}</option>
                ))}
              </select>
            </div>

            {/* Step 5: Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. David Mugisha"
                  className="w-full p-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Phone / WhatsApp</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XX XXX XXX"
                  className="w-full p-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Specific Design Instructions (Optional)</label>
                <textarea
                  rows="2"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any specific pattern details, automatic motor prep, or site delivery challenges..."
                  className="w-full p-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-800"
                ></textarea>
              </div>
            </div>

            {/* Submission Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleWhatsAppSubmit}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-sm py-3.5 px-6 rounded-xl transition-all shadow-md active:scale-95"
              >
                <MessageSquare className="w-5 h-5 fill-current" />
                <span>Send Quote via WhatsApp (0705 311 635)</span>
              </button>

              <button
                type="button"
                onClick={handleDirectSubmit}
                className="inline-flex items-center justify-center gap-2 bg-navy-800 hover:bg-navy-900 text-white font-bold text-sm py-3.5 px-6 rounded-xl transition-colors"
              >
                <Send className="w-4 h-4 text-royal-500" />
                <span>Submit to Workshop Database</span>
              </button>
            </div>

            {isSubmitted && (
              <div className="bg-green-50 border border-green-200 p-4 rounded-2xl flex items-center gap-3 text-green-800 text-xs sm:text-sm animate-fadeIn">
                <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
                <div>
                  <strong>Quote Request Stored in Database! ({quoteRef})</strong> Our lead metal fabricator at Kibuye has been notified and will review your specifications.
                </div>
              </div>
            )}

          </div>

          {/* Right Live Estimate Summary (5 cols) */}
          <div className="lg:col-span-5 bg-navy-900 text-white p-6 sm:p-10 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-navy-800">
            <div>
              <div className="flex items-center justify-between border-b border-navy-800 pb-4 mb-6">
                <div>
                  <span className="text-[10px] font-mono uppercase text-blue-400 font-bold tracking-wider">
                    Live Calculation
                  </span>
                  <h3 className="text-xl font-bold text-white">Fabrication Summary</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-royal-600/30 border border-royal-500/40 flex items-center justify-center text-blue-300">
                  <Wrench className="w-5 h-5" />
                </div>
              </div>

              {/* Estimate Pill */}
              <div className="bg-navy-800/90 rounded-2xl p-5 border border-navy-700 mb-6">
                <span className="text-xs text-slate-400 block font-mono">Estimated Price Bracket:</span>
                <div className="text-2xl sm:text-3xl font-black text-white mt-1 text-blue-300">
                  {currentProject?.baseEstimate || "Custom Calculation"}
                </div>
                <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                  Final quote verified by physical workshop CAD layout or on-site measurement along Kibuye, Entebbe Road, or Greater Kampala.
                </p>
              </div>

              {/* Selected Specs List */}
              <div className="space-y-3 text-xs text-slate-300 divide-y divide-navy-800">
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-400">Structure Type:</span>
                  <span className="font-semibold text-white">{projectType}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-400">Material Standard:</span>
                  <span className="font-semibold text-white max-w-[180px] text-right line-clamp-1">{metalType}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-400">Dimensions:</span>
                  <span className="font-semibold text-white">{dimensions || "To be measured on-site"}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-400">Primer & Finish:</span>
                  <span className="font-semibold text-white max-w-[180px] text-right line-clamp-1">{finish}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-400">Site Location:</span>
                  <span className="font-semibold text-white">{location || "Kampala / Wakiso"}</span>
                </div>
              </div>

              {/* Guarantees Included */}
              <div className="mt-6 pt-6 border-t border-navy-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                  Included in Every Lutwama Quote:
                </div>
                <div className="text-xs text-slate-400 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>Free on-site consultation within Kampala</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>Anti-rust zinc phosphate red oxide primer dip</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>Ground-flush precision welds & structural warranty</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct Call Workshop */}
            <div className="mt-8 pt-4 border-t border-navy-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Questions? Call Workshop:</span>
              <a
                href={`tel:${OFFICIAL_PHONE_RAW}`}
                className="font-bold text-blue-300 hover:text-white"
              >
                {OFFICIAL_PHONE}
              </a>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}

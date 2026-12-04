import WhatsAppIcon from './WhatsAppIcon';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Calculator,

  Send,
  Ruler,
  Wrench,
  CheckCircle,
  MapPin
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

// Shared presentation classes
const fieldCls =
  'w-full px-3 py-3 min-h-[48px] text-base bg-white border-2 border-slate-300 rounded-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-400 focus:border-royal-600 [&:user-invalid]:border-red-700';
const stepLabelCls =
  'block font-display font-bold uppercase tracking-wide text-xl text-navy-900 mb-3';
const smallLabelCls = 'block text-sm font-semibold text-slate-800 mb-1.5';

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

  const pending = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    setProjectType(preselectedProduct?.name || 'Sliding Security Gate'); setIsSubmitted(false);
  }, [preselectedProduct]);
  const choices = preselectedProduct && !PROJECT_TYPES.some(p => p.id === preselectedProduct.name)
    ? [...PROJECT_TYPES, { id: preselectedProduct.name, name: preselectedProduct.name, baseEstimate: 'Request a custom price' }]
    : PROJECT_TYPES;
  const currentProject = choices.find(p => p.id === projectType);

  const saveQuoteToDatabase = async () => {
    if (pending.current) return null;
    pending.current = true; setSubmitting(true); setIsSubmitted(false);
    if (!name.trim() || !phone.trim()) { pending.current = false; setSubmitting(false); alert('Enter your name and telephone number.'); return null; }
    let qId = null;
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name,
          customer_phone: phone,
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
      if (!res.ok || !data.quoteId) throw Error(data.error || 'Quote could not be saved.');
      qId = data.quoteId;
    } catch (err) {
      alert(err.message || 'Quote could not be saved. Please retry.');
    } finally { pending.current = false; setSubmitting(false); }
    setQuoteRef(qId);
    return qId;
  };

  const handleWhatsAppSubmit = async (e) => {
    e.preventDefault();
    if (!await saveQuoteToDatabase()) return;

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
    if (!await saveQuoteToDatabase()) return;
    setIsSubmitted(true);
  };

  return (
    <section id="quote-builder" className="bg-concrete py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Title */}
        <div className="max-w-3xl mb-10 lg:mb-14">
          <div className="inline-flex items-center gap-2.5 mb-4">
            <span className="w-9 h-9 bg-navy-900 text-royal-500 flex items-center justify-center" aria-hidden="true">
              <Calculator className="w-5 h-5" />
            </span>
            <span className="stencil text-royal-700 font-medium">Interactive Custom Quote Builder</span>
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl text-navy-900">
            Request Your Metal Fabrication Estimate
          </h2>
          <div className="hazard-thin w-24 mt-5" aria-hidden="true" />
          <p className="mt-5 text-slate-700 text-base sm:text-lg leading-relaxed">
            Specify your dimensions, steel grade, and installation site in Kampala or Wakiso. Submit your requirements for workshop review. Displayed price ranges are indicative only.
          </p>
        </div>

        {/* Builder Container */}
        <div className="bg-white border border-slate-300 shadow-plate grid grid-cols-1 lg:grid-cols-12">

          {/* Left Form (7 cols) */}
          <div className="lg:col-span-7 p-5 sm:p-10 space-y-9">

            {/* Step 1: Project Type */}
            <div>
              <label className={stepLabelCls}>
                <span className="text-royal-600">Step 1:</span> Select Project Type
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {choices.map((pt) => {
                  const isSelected = projectType === pt.id;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setProjectType(pt.id)}
                      aria-pressed={isSelected}
                      className={`relative p-3 min-h-[96px] text-left border-2 transition-colors flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'border-navy-900 bg-navy-900 text-white'
                          : 'border-slate-300 bg-white hover:border-navy-900 text-slate-800'
                      }`}
                    >
                      {isSelected && (
                        <CheckCircle className="w-4 h-4 text-royal-500 absolute top-2 right-2" aria-hidden="true" />
                      )}
                      <span className="font-display font-bold uppercase tracking-wide text-base leading-tight pr-5">
                        {pt.name}
                      </span>
                      <span className={`text-[11px] font-mono font-medium ${isSelected ? 'text-royal-400' : 'text-royal-700'}`}>
                        {pt.baseEstimate}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Metal Type */}
            <div>
              <label className={stepLabelCls}>
                <span className="text-royal-600">Step 2:</span> Steel Specification & Metal Gauge
              </label>
              <div className="space-y-2">
                {METAL_TYPES.map((mt) => {
                  const isSelected = metalType === mt.id;
                  return (
                    <label
                      key={mt.id}
                      onClick={() => setMetalType(mt.id)}
                      className={`flex items-start gap-3 p-3.5 min-h-[56px] border-2 border-l-8 cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-navy-900 border-l-royal-600 bg-slate-50 text-navy-900'
                          : 'border-slate-300 border-l-slate-300 hover:border-navy-900 hover:border-l-navy-900 text-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="metalType"
                        checked={isSelected}
                        onChange={() => setMetalType(mt.id)}
                        className="mt-1 w-5 h-5 shrink-0 accent-royal-600"
                      />
                      <div>
                        <span className="text-base font-bold block leading-snug">{mt.name}</span>
                        <span className="text-sm text-slate-600">{mt.desc}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Dimensions & Finish */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className={stepLabelCls.replace('mb-3', 'mb-2')}>
                  <span className="text-royal-600">Step 3:</span> Approximate Dimensions
                </label>
                <div className="relative">
                  <Ruler className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    placeholder="e.g. 4.0m width x 2.2m height"
                    className={`${fieldCls} pl-9`}
                  />
                </div>
                <span className="text-sm text-slate-600 mt-1.5 block">Leave empty if you need on-site measurement</span>
              </div>

              <div>
                <label className={stepLabelCls.replace('mb-3', 'mb-2')}>
                  Site Location / Town
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Kibuye, Entebbe, Naalya, Mukono"
                    className={`${fieldCls} pl-9`}
                  />
                </div>
                <span className="text-sm text-slate-600 mt-1.5 block">For delivery & installation assessment</span>
              </div>
            </div>

            {/* Step 4: Finish Preference */}
            <div>
              <label className={stepLabelCls.replace('mb-3', 'mb-2')}>
                <span className="text-royal-600">Step 4:</span> Protective Coating & Finish
              </label>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                className={fieldCls}
              >
                {FINISHES.map((f, i) => (
                  <option key={i} value={f}>{f}</option>
                ))}
              </select>
            </div>

            {/* Step 5: Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t-2 border-slate-200 pt-7">
              <div>
                <label className={smallLabelCls}>Your Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. David Mugisha"
                  className={fieldCls}
                />
              </div>
              <div>
                <label className={smallLabelCls}>Your Phone / WhatsApp</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XX XXX XXX"
                  className={fieldCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={smallLabelCls}>Specific Design Instructions (Optional)</label>
                <textarea
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any specific pattern details, automatic motor prep, or site delivery challenges..."
                  className={fieldCls}
                ></textarea>
              </div>
            </div>

            <p className="text-sm">Your details are stored for workshop review. Choosing WhatsApp also opens a message containing the details you entered.</p>
            {/* Submission Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={handleWhatsAppSubmit} disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2.5 bg-green-700 hover:bg-green-800 text-white font-display font-bold uppercase tracking-wider text-lg min-h-[56px] py-3 px-6 transition-colors"
              >
                <WhatsAppIcon className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>Send Quote via WhatsApp (0705 311 635)</span>
              </button>

              <button
                type="button"
                onClick={handleDirectSubmit} disabled={submitting}
                className="inline-flex items-center justify-center gap-2.5 bg-navy-900 hover:bg-royal-600 text-white font-display font-bold uppercase tracking-wider text-lg min-h-[56px] py-3 px-6 transition-colors"
              >
                <Send className="w-4 h-4 text-royal-500" aria-hidden="true" />
                <span>Submit to Workshop Database</span>
              </button>
            </div>

            {isSubmitted && (
              <div
                role="status"
                className="bg-green-50 border-2 border-green-700 p-4 flex items-start gap-3 text-green-900 text-sm sm:text-base animate-fadeIn"
              >
                <CheckCircle className="w-6 h-6 text-green-700 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Quote Request Stored in Database! ({quoteRef})</strong> The workshop can now review your specifications.
                </div>
              </div>
            )}

          </div>

          {/* Right Live Estimate Summary (5 cols) */}
          <div className="lg:col-span-5 bg-navy-900 steel-dark text-white flex flex-col justify-between border-t-4 lg:border-t-0 lg:border-l-4 border-royal-600">
            <div className="p-5 sm:p-10">
              <div className="flex items-center justify-between border-b border-navy-600 pb-5 mb-6">
                <div>
                  <span className="stencil text-royal-400 font-medium">
                    Live Calculation
                  </span>
                  <h3 className="text-3xl uppercase text-white leading-none mt-1">Fabrication Summary</h3>
                </div>
                <div className="w-11 h-11 border-2 border-royal-500 text-royal-400 flex items-center justify-center shrink-0" aria-hidden="true">
                  <Wrench className="w-5 h-5" />
                </div>
              </div>

              {/* Estimate plate */}
              <div className="bg-navy-800 border border-navy-600 border-l-8 border-l-royal-500 p-5 mb-6">
                <span className="stencil text-slate-300 block">Indicative Price Range (not a final quotation):</span>
                <div className="font-display font-extrabold text-4xl sm:text-5xl text-royal-400 mt-1 leading-none">
                  {currentProject?.baseEstimate || "Price subject to workshop review"}
                </div>
                <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                  Final quote verified by physical workshop CAD layout or on-site measurement along Kibuye, Entebbe Road, or Greater Kampala.
                </p>
              </div>

              {/* Selected Specs List */}
              <div className="text-sm text-slate-200 divide-y divide-navy-600 border-y border-navy-600">
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-slate-400">Structure Type:</span>
                  <span className="font-semibold text-white text-right">{projectType}</span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-slate-400 shrink-0">Material Standard:</span>
                  <span className="font-semibold text-white text-right">{metalType}</span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-slate-400">Dimensions:</span>
                  <span className="font-semibold text-white text-right">{dimensions || "To be measured on-site"}</span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-slate-400 shrink-0">Primer & Finish:</span>
                  <span className="font-semibold text-white text-right">{finish}</span>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <span className="text-slate-400">Site Location:</span>
                  <span className="font-semibold text-white text-right">{location || "Kampala / Wakiso"}</span>
                </div>
              </div>

              {/* Guarantees Included */}
              <div className="mt-7 space-y-3">
                <div className="stencil text-slate-300">
                  Included in Every Lutwama Quote:
                </div>
                <ul className="text-sm text-slate-200 space-y-2">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-royal-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Free on-site consultation within Kampala</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-royal-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Anti-rust zinc phosphate red oxide primer dip</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-royal-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Ground-flush precision welds & structural warranty</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Direct Call Workshop */}
            <div className="px-5 sm:px-10 py-5 border-t border-navy-600 bg-navy-950/60 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-300">Questions? Call Workshop:</span>
              <a
                href={`tel:${OFFICIAL_PHONE_RAW}`}
                className="font-display font-extrabold text-2xl tracking-wide text-royal-400 hover:text-white"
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

import WhatsAppIcon from './WhatsAppIcon';
import React, { useState, useRef } from 'react';
import { 
  MapPin, 
  Phone, 
  Clock, 
  Mail, 

  Send, 
  CheckCircle, 
  Navigation,
  Compass
} from 'lucide-react';
import { OFFICIAL_PHONE, OFFICIAL_PHONE_RAW, OFFICIAL_PHONE_INTL, getWhatsAppInquiryUrl } from '../utils/whatsapp';

export default function LocationContact() {
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    message: '',
    service: 'General Inquiries'
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [sending,setSending]=useState(false);
  const pending=useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(pending.current)return;pending.current=true;setSending(true);setIsSubmitted(false);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formState)
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Your message could not be sent. Please try again or use WhatsApp.');
        return;
      }
    } catch (err) {
      console.warn('Contact submission failed:', err);
      alert('Your message could not be sent. Please retry or use WhatsApp.');
      return;
    } finally {pending.current=false;setSending(false);}
    setIsSubmitted(true);
  };

  return (
    <section id="contact" className="bg-slate-50 py-16 lg:py-24 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Title */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-forge-50 text-royal-700 font-mono text-[11px] font-medium uppercase tracking-stencilr mb-3 border border-forge-100">
            <MapPin className="w-4 h-4 text-royal-600" />
            <span>Kibuye Workshop Location</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-navy-800 tracking-tight">
            Visit Our Workshop or Contact Our Fabricators
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
            Conveniently situated along the Kibuye–Entebbe Road corridor in Kampala. Stop by to inspect active gate fabrications, view steel gauges in person, or request a technician to visit your site.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Workshop Details & Interactive Stylized Map (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Contact Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Phone & WhatsApp */}
              <div className="bg-white p-5 rounded-none border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-none bg-forge-50 text-royal-600 flex items-center justify-center mb-3">
                  <Phone className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Call / WhatsApp Hotline</h3>
                <a
                  href={`tel:${OFFICIAL_PHONE_RAW}`}
                  className="text-lg font-black text-royal-600 block mt-1 hover:underline"
                >
                  {OFFICIAL_PHONE}
                </a>
                <p className="text-[11px] text-slate-500 mt-1">
                  International: {OFFICIAL_PHONE_INTL}
                </p>
                <div className="mt-3">
                  <a
                    href={getWhatsAppInquiryUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-green-700 hover:text-green-800"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 fill-current" />
                    <span>Open WhatsApp Chat</span>
                  </a>
                </div>
              </div>

              {/* Working Hours */}
              <div className="bg-white p-5 rounded-none border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-none bg-forge-50 text-royal-600 flex items-center justify-center mb-3">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Workshop Operating Hours</h3>
                <div className="text-xs text-slate-700 mt-2 space-y-1">
                  <p className="flex justify-between">
                    <span>Monday – Saturday:</span>
                    <strong className="text-navy-800">8:00 AM – 6:00 PM</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Sunday:</span>
                    <span className="text-slate-500">Closed (Emergency Only)</span>
                  </p>
                </div>
                <p className="text-[11px] text-royal-600 font-semibold mt-3">
                  On-site appointments available upon request.
                </p>
              </div>

            </div>

            {/* Stylized Workshop Location Card & Interactive Direction Helper */}
            <div className="bg-navy-900 text-white rounded-none p-6 sm:p-8 border border-navy-700 shadow-industrial relative overflow-hidden">
              <div 
                className="absolute inset-0 opacity-10 pointer-events-none"
                style={{
                  backgroundImage: 'radial-gradient(#60A5FA 1px, transparent 1px)',
                  backgroundSize: '24px 24px'
                }}
              />

              <div className="relative z-10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-navy-700 pb-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-royal-400 tracking-wider">
                      Physical Yard Coordinates
                    </span>
                    <h3 className="text-lg font-black text-white">
                      Kibuye–Entebbe Road, Kampala, Uganda
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-royal-600 text-[11px] font-bold text-white self-start sm:self-auto">
                    <Navigation className="w-3 h-3" />
                    Near Kibuye Roundabout
                  </span>
                </div>

                {/* Stylized Map View Graphic */}
                <div className="bg-navy-800/90 rounded-none p-5 border border-navy-700 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-none bg-royal-600/30 border border-royal-500/50 flex items-center justify-center text-royal-400 shrink-0">
                      <MapPin className="w-6 h-6 text-royal-500 animate-bounce" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm">Lutwama Metal Works Workshop</h3>
                      <p className="text-xs text-slate-300">
                        Along Entebbe Road, just 2 minutes from Kibuye Roundabout heading towards Najjanankumbi / Entebbe.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-navy-700/80">
                    <div className="p-2 rounded-lg bg-navy-900/60 border border-navy-700">
                      <span className="text-slate-400 block text-[10px]">From Kampala CBD:</span>
                      <strong className="text-white">10–15 Mins</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-navy-900/60 border border-navy-700">
                      <span className="text-slate-400 block text-[10px]">From Entebbe Airport:</span>
                      <strong className="text-white">35–45 Mins</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-navy-900/60 border border-navy-700">
                      <span className="text-slate-400 block text-[10px]">Truck Parking:</span>
                      <strong className="text-green-400">Loading Bay Avail.</strong>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300 pt-2">
                  <span>Need live landmarks or WhatsApp location pin?</span>
                  <a
                    href={getWhatsAppInquiryUrl("Hello Lutwama Metal Works, please share your exact Google Maps pin / location along Kibuye–Entebbe Road.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-royal-500 hover:bg-royal-400 text-navy-950 font-bold px-4 py-2 rounded-none transition-colors"
                  >
                    <Compass className="w-4 h-4" />
                    <span>Get WhatsApp Location Pin</span>
                  </a>
                </div>
              </div>
            </div>

          </div>

          {/* Direct Contact Form (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-none p-6 sm:p-8 border border-slate-200 shadow-industrial space-y-5">
            <div>
              <span className="text-[10px] font-mono uppercase text-royal-600 font-bold tracking-wider">
                Direct Dispatch
              </span>
              <h3 className="text-xl font-black text-navy-800 mt-0.5">
                Send a Message to Our Workshop
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Fill this quick form and our lead fabricator will reply promptly.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label htmlFor="cf-name" className="block font-bold text-slate-700 mb-1">Your Full Name *</label>
                <input
                  id="cf-name"
                  type="text"
                  required
                  placeholder="e.g. Moses Ssekandi"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-none text-slate-800 text-xs focus:ring-2 focus:ring-royal-500/20"
                />
              </div>

              <div>
                <label htmlFor="cf-phone" className="block font-bold text-slate-700 mb-1">Uganda Phone / WhatsApp *</label>
                <input
                  id="cf-phone"
                  type="tel"
                  required
                  placeholder="0705 311 635"
                  value={formState.phone}
                  onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-none text-slate-800 text-xs focus:ring-2 focus:ring-royal-500/20"
                />
              </div>

              <div>
                <label htmlFor="cf-topic" className="block font-bold text-slate-700 mb-1">Area of Interest</label>
                <select
                  id="cf-topic"
                  value={formState.service}
                  onChange={(e) => setFormState({ ...formState, service: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-none text-slate-800 text-xs"
                >
                  <option value="Gates & Security Doors">Compound Gates & Security Doors</option>
                  <option value="Burglar Proofing">Window Burglar Proofing Grills</option>
                  <option value="Roof Trusses">Structural Steel Roof Trusses</option>
                  <option value="Car Shades">Steel Car Parking Shade</option>
                  <option value="Containers">Modified Container Stall / Office</option>
                  <option value="Water Tank Stands">Water Tank Steel Stand</option>
                  <option value="General Inquiries">Other Custom Metal Fabrication</option>
                </select>
              </div>

              <div>
                <label htmlFor="cf-message" className="block font-bold text-slate-700 mb-1">Your Message or Sizing Details *</label>
                <textarea
                  id="cf-message"
                  rows="4"
                  required
                  placeholder="Tell us about your project requirements, compound location, or timeline..."
                  value={formState.message}
                  onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-none text-slate-800 text-xs focus:ring-2 focus:ring-royal-500/20"
                ></textarea>
              </div>

              <p>We use your contact and project details to respond to your enquiry. Please do not include payment credentials or other unnecessary sensitive details.</p>
              <button
                type="submit" disabled={sending}
                className="w-full inline-flex items-center justify-center gap-2 bg-royal-500 hover:bg-royal-400 text-navy-950 font-bold text-xs sm:text-sm py-3 px-4 rounded-none transition-all shadow-industrial active:scale-95"
              >
                <Send className="w-4 h-4" />
                <span>Send message</span>
              </button>

              {isSubmitted && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-none text-green-800 text-xs flex items-center gap-2 animate-fadeIn">
                  <CheckCircle className="w-4 h-4 text-green-700 shrink-0" />
                  <span>Thank you! Your message has been recorded for the workshop to review.</span>
                </div>
              )}
            </form>

            <div className="pt-2 border-t border-slate-200 text-center">
              <span className="text-[11px] text-slate-500">Prefer chatting on WhatsApp?</span>
              <a
                href={getWhatsAppInquiryUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="block font-bold text-green-700 hover:text-green-800 text-xs mt-1"
              >
                Click to Chat Directly (+256 705 311 635)
              </a>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}

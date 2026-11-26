import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  DoorClosed, 
  Grid, 
  Layers, 
  Laptop, 
  Armchair, 
  Milestone, 
  Triangle, 
  Car, 
  Container, 
  Cylinder, 
  Hammer, 
  Image as ImageIcon,
  Video
} from 'lucide-react';

const iconMap = {
  ShieldAlert,
  DoorClosed,
  Grid,
  Layers,
  Laptop,
  Armchair,
  Milestone,
  Triangle,
  Car,
  Container,
  Cylinder,
  Hammer
};

export default function ProductImage({ src, alt, fallbackIcon, category, className = "h-56 w-full" }) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // When the picture changes (e.g. a newly uploaded photo arrives), try again from scratch.
  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [src]);

  const IconComponent = iconMap[fallbackIcon] || Hammer;
  const isVideo = src && (
    src.toLowerCase().endsWith('.mp4') ||
    src.toLowerCase().endsWith('.webm') ||
    src.toLowerCase().endsWith('.mov')
  );

  return (
    <div className={`relative overflow-hidden bg-slate-100 flex items-center justify-center ${className}`}>
      {!hasError && isVideo && (
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          onLoadedData={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`w-full h-full object-cover transition-transform duration-500 hover:scale-105 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {!hasError && !isVideo && (
        <img
          src={src}
          alt={alt}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`w-full h-full object-cover transition-transform duration-500 hover:scale-105 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Video Indicator Badge */}
      {!hasError && isLoaded && isVideo && (
        <span className="absolute bottom-2 left-2 bg-navy-900/80 text-white text-[10px] font-mono px-2 py-0.5 rounded flex items-center gap-1 border border-navy-700 pointer-events-none">
          <Video className="w-3 h-3 text-royal-400" />
          <span>Live Video</span>
        </span>
      )}

      {/* Smart Fallback Industrial Graphic */}
      {(hasError || !isLoaded) && (
        <div className={`absolute inset-0 bg-gradient-to-br from-navy-800 via-navy-900 to-slate-900 text-white p-6 flex flex-col justify-between items-center transition-opacity duration-300 ${isLoaded && !hasError ? 'hidden' : 'flex'}`}>
          {/* Blueprint style grid overlay */}
          <div 
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage: 'linear-gradient(#94A3B8 1px, transparent 1px), linear-gradient(90deg, #94A3B8 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }}
          />

          {/* Top Tag */}
          <div className="relative z-10 w-full flex justify-between items-center text-xs">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider bg-royal-600/80 text-white px-2 py-0.5 rounded border border-blue-400/30">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-300 animate-pulse"></span>
              Precision Steel
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Kibuye–Entebbe Rd</span>
          </div>

          {/* Center Graphic */}
          <div className="relative z-10 flex flex-col items-center justify-center py-4">
            <div className="w-16 h-16 rounded-2xl bg-royal-600/20 border border-royal-500/40 flex items-center justify-center text-blue-400 mb-2 shadow-inner group-hover:scale-110 transition-transform">
              <IconComponent className="w-8 h-8 text-blue-300 stroke-[1.5]" />
            </div>
            <p className="text-xs font-semibold text-white/90 text-center max-w-[200px] line-clamp-1">{alt}</p>
            <p className="text-[10px] text-blue-300/80 uppercase font-mono tracking-wider mt-0.5">Lutwama Fabrication Spec</p>
          </div>

          {/* Bottom Badge */}
          <div className="relative z-10 w-full flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-700/60 pt-2 font-mono">
            <span className="text-slate-300">100% Mild/Galv Steel</span>
            <span className="flex items-center gap-1 text-slate-400 text-[9px]">
              <ImageIcon className="w-3 h-3 text-royal-500" />
              <span>Real Photo Ready</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

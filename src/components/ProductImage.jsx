import React, { useState, useEffect, useRef } from 'react';
import {
  Fence,
  DoorClosed,
  Grid,
  Layers,
  Laptop,
  Armchair,
  Triangle,
  Car,
  Container,
  Cylinder,
  Hammer
} from 'lucide-react';

const iconMap = {
  ShieldAlert: Fence,
  DoorClosed,
  Grid,
  Layers,
  Laptop,
  Armchair,
  Milestone: Fence,
  Triangle,
  Car,
  Container,
  Cylinder,
  Hammer
};

export default function ProductImage({ src, alt, fallbackIcon, category, className = "h-56 w-full", eager = false }) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef(null);

  // When the picture changes (e.g. a newly uploaded photo arrives), try again from scratch.
  // A cached photo can finish loading before this runs, so check for that too.
  useEffect(() => {
    setHasError(false);
    const img = imgRef.current;
    setIsLoaded(Boolean(img && img.complete && img.naturalWidth > 0));
  }, [src]);

  const IconComponent = iconMap[fallbackIcon] || Hammer;
  const isVideo = src && (
    src.toLowerCase().endsWith('.mp4') ||
    src.toLowerCase().endsWith('.webm') ||
    src.toLowerCase().endsWith('.mov')
  );

  return (
    <div className={`relative overflow-hidden bg-navy-900 flex items-center justify-center ${className}`}>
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

      {!hasError && !isVideo && src && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`w-full h-full object-cover transition-transform duration-500 hover:scale-105 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Blueprint fallback: shown until a real photo loads (or when there is none).
          The top-left corner stays empty on purpose, so product tags never collide with it. */}
      {(hasError || !isLoaded) && (
        <div
          role="img"
          aria-label={alt}
          className={`absolute inset-0 steel-dark forge-glow text-white flex flex-col items-center justify-center ${isLoaded && !hasError ? 'hidden' : 'flex'}`}
        >
          {/* Corner registration marks */}
          <span aria-hidden="true" className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-royal-500/70" />
          <span aria-hidden="true" className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-royal-500/70" />
          <span aria-hidden="true" className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-royal-500/70" />

          {/* Dimension line */}
          <div aria-hidden="true" className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-px bg-white/10" />
          <div aria-hidden="true" className="absolute top-6 bottom-6 left-1/2 -translate-x-1/2 w-px bg-white/10" />

          {/* Icon plate */}
          <div className="relative w-20 h-20 bg-navy-800 border-2 border-royal-500 flex items-center justify-center shadow-plate-orange cut-corner-sm">
            <IconComponent className="w-10 h-10 text-royal-400 stroke-[1.5]" aria-hidden="true" />
          </div>
        </div>
      )}
    </div>
  );
}

import React from 'react';
import ProductImage from './ProductImage';
import ImageSlider from './ImageSlider';

const isVideo = (src = '') => /\.(mp4|webm|mov)$/i.test(src);

/** One product picture, or an auto-moving slideshow when the admin has added 2-3 photos. */
export default function ProductGallery({ product, className = 'h-56 w-full', interval = 4000 }) {
  const photos = (Array.isArray(product.images) && product.images.length ? product.images : [product.image]).filter(Boolean);
  const stills = photos.filter((p) => !isVideo(p));

  if (stills.length < 2 || isVideo(photos[0])) {
    return (
      <ProductImage
        src={photos[0]}
        alt={product.name}
        fallbackIcon={product.fallbackIcon}
        category={product.category}
        className={className}
      />
    );
  }

  return (
    <ImageSlider images={stills.slice(0, 3)} alt={product.name} interval={interval} className={className}>
      <ProductImage
        src={null}
        alt={product.name}
        fallbackIcon={product.fallbackIcon}
        category={product.category}
        className="absolute inset-0 h-full w-full"
      />
    </ImageSlider>
  );
}

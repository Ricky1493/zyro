import React, { useState } from 'react';
import { getFullAssetUrl } from '../../services/api';

const ProductGallery = ({ images }) => {
  const [activeImage, setActiveImage] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="main-image-container">
        <p>No images available</p>
      </div>
    );
  }

  return (
    <div className="product-gallery">
      <div className="main-image-container">
        <img
          src={getFullAssetUrl(images[activeImage].imageUrl)}
          alt={images[activeImage].altText || 'Product'}
        />
      </div>

      <div className="thumbnail-container">
        {images.map((img, idx) => (
          <div
            key={idx}
            className={`thumbnail ${activeImage === idx ? 'active' : ''}`}
            onClick={() => setActiveImage(idx)}
          >
            <img 
              src={getFullAssetUrl(img.imageUrl)} 
              alt={`Thumbnail ${idx + 1}`} 
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductGallery;

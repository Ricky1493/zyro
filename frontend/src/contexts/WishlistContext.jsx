import React, { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { extractProductImage } from './CartContext';

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const [wishlistItems, setWishlistItems] = useState(() => {
    try {
      const saved = localStorage.getItem('zyro_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('zyro_wishlist', JSON.stringify(wishlistItems));
    } catch (e) {
      console.error('Failed to save wishlist to localStorage', e);
    }
  }, [wishlistItems]);

  const isInWishlist = (productId) => {
    if (!productId) return false;
    return wishlistItems.some(item => (item.id || item.productId) === productId);
  };

  const toggleWishlist = (product) => {
    if (!product) return;
    const prodId = product.id || product.productId;
    const exists = isInWishlist(prodId);

    if (exists) {
      setWishlistItems(prev => prev.filter(item => (item.id || item.productId) !== prodId));
      toast.success(`Removed from your Wishlist`);
    } else {
      const img = extractProductImage ? extractProductImage(product) : (product.primaryImageUrl || product.image || '');
      const newItem = {
        id: prodId,
        productId: prodId,
        productName: product.productName || product.name || 'Product',
        sku: product.sku || '',
        price: Number(product.price || product.sellingPrice || product.mrp || 0),
        mrp: Number(product.mrp || product.price || 0),
        image: img,
        slug: product.slug || ''
      };
      setWishlistItems(prev => [newItem, ...prev]);
      toast.success(`Added to your Wishlist!`, { icon: '❤️' });
    }
  };

  const removeFromWishlist = (productId) => {
    setWishlistItems(prev => prev.filter(item => (item.id || item.productId) !== productId));
    toast.success('Removed from your Wishlist');
  };

  const clearWishlist = () => {
    setWishlistItems([]);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistCount: wishlistItems.length,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    return {
      wishlistItems: [],
      wishlistCount: 0,
      isInWishlist: () => false,
      toggleWishlist: () => {},
      removeFromWishlist: () => {},
      clearWishlist: () => {}
    };
  }
  return context;
}

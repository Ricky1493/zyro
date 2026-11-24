import React, { createContext, useContext, useState, useEffect } from 'react';
import { publicCommerceService } from '../services/apiServices';

const CartContext = createContext();

export function extractProductImage(product) {
  if (!product) return '';
  if (product.primaryImageUrl && typeof product.primaryImageUrl === 'string' && !product.primaryImageUrl.includes('placeholder')) {
    return product.primaryImageUrl;
  }
  if (product.image && typeof product.image === 'string' && !product.image.includes('placeholder')) {
    return product.image;
  }
  if (product.imageUrl && typeof product.imageUrl === 'string' && !product.imageUrl.includes('placeholder')) {
    return product.imageUrl;
  }
  if (Array.isArray(product.images) && product.images.length > 0) {
    const primary = product.images.find(img => img && (img.isPrimary || img.is_primary));
    const url = primary?.imageUrl || primary?.url || (typeof primary === 'string' ? primary : null);
    if (url && !url.includes('placeholder')) return url;

    const first = product.images[0];
    const firstUrl = first?.imageUrl || first?.url || (typeof first === 'string' ? first : null);
    if (firstUrl && !firstUrl.includes('placeholder')) return firstUrl;
  }
  return '';
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('zyro_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('zyro_cart', JSON.stringify(cartItems));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cartItems]);

  // Auto-heal cart items with missing or stale placeholder images
  useEffect(() => {
    let isCancelled = false;
    const healCartImages = async () => {
      const needsHeal = cartItems.some(
        item => !item.image || item.image.includes('placeholder')
      );
      if (!needsHeal) return;

      let hasChanges = false;
      const updated = await Promise.all(
        cartItems.map(async item => {
          if (item.image && !item.image.includes('placeholder')) {
            return item;
          }
          try {
            const lookup = item.slug || item.id;
            if (lookup) {
              const res = await publicCommerceService.getProductDetail(1, lookup);
              if (res.data?.success && res.data.data) {
                const d = res.data.data;
                const prod = d.product || d;
                const images = d.images || prod.images || [];
                const healedImg =
                  prod.primaryImageUrl ||
                  (images.find(i => i.isPrimary)?.imageUrl) ||
                  images[0]?.imageUrl ||
                  prod.image ||
                  '';
                if (healedImg && healedImg !== item.image) {
                  hasChanges = true;
                  return { ...item, image: healedImg };
                }
              }
            }
          } catch (e) {
            // ignore network/lookup failure
          }
          return item;
        })
      );

      if (hasChanges && !isCancelled) {
        setCartItems(updated);
      }
    };

    healCartImages();
    return () => {
      isCancelled = true;
    };
  }, []);

  const addToCart = (product, quantity = 1) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          productName: product.productName,
          sku: product.sku,
          slug: product.slug,
          sellingPrice: Number(product.sellingPrice || product.price || 0),
          mrp: Number(product.mrp || product.sellingPrice || 0),
          image: extractProductImage(product),
          quantity: quantity
        }
      ];
    });
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems(prev =>
      prev.map(item =>
        item.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCartItems(prev => prev.filter(item => item.id !== productId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const cartSubtotal = cartItems.reduce(
    (acc, item) => acc + item.sellingPrice * item.quantity,
    0
  );

  const cartMrpTotal = cartItems.reduce(
    (acc, item) => acc + item.mrp * item.quantity,
    0
  );

  const cartSavings = Math.max(0, cartMrpTotal - cartSubtotal);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartSubtotal,
        cartMrpTotal,
        cartSavings,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

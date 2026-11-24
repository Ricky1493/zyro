import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Eye, ShoppingCart, CheckCircle } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { getFullAssetUrl } from '../../services/api';
import { addItem, openDrawer } from '../../redux/enquiryCartSlice';

const ProductCardV2 = ({ product, config }) => {
  const { id, productName, sku, slug, mrp, sellingPrice, primaryImageUrl, brandName } = product;
  const dispatch = useDispatch();
  const cartItems = useSelector(s => s.enquiryCart.items);
  const inCart = cartItems.some(i => i.id === id);

  const hasDiscount = mrp && sellingPrice && mrp > sellingPrice;
  const discountPct = hasDiscount ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(addItem({ id, productName, sku, slug, image: primaryImageUrl, price: sellingPrice || mrp }));
    dispatch(openDrawer());
  };

  return (
    <div className={`group relative bg-white rounded-2xl border transition-all duration-300 flex flex-col h-full hover:shadow-xl hover:-translate-y-1 ${inCart ? 'border-primary/30 ring-1 ring-primary/10' : 'border-slate-100'}`}>
      {/* Image Container */}
      <div className="relative aspect-square bg-slate-50 rounded-t-2xl overflow-hidden p-4">
        <RouterLink to={`/products/${slug}`} className="block h-full w-full">
          <img
            src={primaryImageUrl ? getFullAssetUrl(primaryImageUrl) : 'https://placehold.co/400x300?text=No+Image'}
            alt={productName}
            className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
          />
        </RouterLink>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {hasDiscount && (
            <span className="bg-rose-500 text-white text-[10px] font-black px-2 py-1 rounded-lg shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {inCart && (
            <span className="bg-emerald-500 text-white p-1 rounded-full shadow-sm">
              <CheckCircle size={14} />
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-grow">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">SKU: {sku}</span>
          {brandName && <span className="text-[10px] font-bold text-primary uppercase">{brandName}</span>}
        </div>

        <RouterLink to={`/products/${slug}`} className="block mb-2">
          <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-primary transition-colors h-10">
            {productName}
          </h3>
        </RouterLink>

        {/* Price Area */}
        {config?.catShowPrice && (sellingPrice || mrp) && (
          <div className="mt-auto pt-2 border-t border-slate-50">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black text-slate-900 tracking-tight">
                ₹{(sellingPrice || mrp)?.toLocaleString('en-IN')}
              </span>
              {hasDiscount && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{mrp?.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4 pt-0 mt-auto flex gap-2">
        <RouterLink 
          to={`/products/${slug}`}
          className="flex-1 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <Eye size={16} />
        </RouterLink>
        <button
          onClick={handleAddToCart}
          className={`flex-[2] h-9 rounded-lg flex items-center justify-center gap-2 font-bold text-xs transition-all ${
            inCart 
            ? 'bg-emerald-500 text-white' 
            : 'bg-primary text-white hover:bg-opacity-90 shadow-md shadow-primary/10'
          }`}
        >
          {inCart ? <CheckCircle size={14} /> : <ShoppingCart size={14} />}
          {inCart ? 'Added' : 'Enquire'}
        </button>
      </div>
    </div>
  );
};

export default ProductCardV2;

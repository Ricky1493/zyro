import React from 'react';
import { ShoppingCart, MessageSquare, CheckCircle, Info, ShieldCheck, Truck, RotateCcw, Globe } from 'lucide-react';

const ProductInfo = ({ product, config, inCart, handleAddToCart, openModal }) => {
  const sellingPrice = product.sellingPrice ?? product.selling_price;
  const mrp = product.mrp;
  const hasDiscount = mrp && sellingPrice && mrp > sellingPrice;
  const discountPct = hasDiscount ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

  return (
    <div className="product-info">
      <div className="sku-brand-row">
        <span className="sku-badge">SKU: {product.sku}</span>
        {product.brandName && (
          <span className="brand-link">{product.brandName}</span>
        )}
        <span className={`flex items-center gap-1 font-bold text-sm ${product.stockStatus === 'In Stock' ? 'text-emerald-600' : 'text-rose-600'}`}>
          {product.stockStatus === 'In Stock' ? <CheckCircle size={14} /> : <Info size={14} />}
          {product.stockStatus || 'Available on Request'}
        </span>
      </div>

      <h1 className="product-name">{product.productName}</h1>
      
      <p className="text-slate-500 font-medium">
        Category: <span className="text-slate-900">{product.categoryName}</span>
      </p>

      {config?.catShowPrice && (sellingPrice || mrp) && (
        <div className="price-section">
          <div className="flex items-baseline">
            <span className="price-amount">₹{(sellingPrice || mrp)?.toLocaleString('en-IN')}</span>
            {hasDiscount && (
              <>
                <span className="mrp-amount">₹{mrp?.toLocaleString('en-IN')}</span>
                <span className="discount-badge">{discountPct}% OFF</span>
              </>
            )}
          </div>
          {hasDiscount && (
            <p className="text-emerald-600 font-bold text-sm mt-2">
              🎉 You save ₹{(mrp - sellingPrice)?.toLocaleString('en-IN')}
            </p>
          )}
        </div>
      )}

      <div className="short-description">
        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-2">Short Description</h3>
        <p>{product.smallDescription || "This premium automotive part is engineered for maximum durability and performance. Manufactured to meet or exceed OEM specifications."}</p>
      </div>

      <div className="features-list">
        {[
          { icon: <ShieldCheck size={18} className="text-primary" />, text: "12 Months Warranty" },
          { icon: <Truck size={18} className="text-primary" />, text: "Fast Shipping" },
          { icon: <RotateCcw size={18} className="text-primary" />, text: "Easy Returns" },
          { icon: <Globe size={18} className="text-primary" />, text: "OEM Quality" },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-slate-50 bg-slate-50/50">
            {item.icon}
            <span className="text-sm font-semibold text-slate-700">{item.text}</span>
          </div>
        ))}
      </div>

      <div className="action-buttons">
        <button 
          onClick={handleAddToCart}
          className="btn-primary"
        >
          {inCart ? <CheckCircle size={20} /> : <ShoppingCart size={20} />}
          {inCart ? 'Added to Enquiry' : 'Add to Enquiry'}
        </button>
        <button 
          onClick={openModal}
          className="btn-secondary"
        >
          <MessageSquare size={20} />
          Request Quote
        </button>
      </div>
    </div>
  );
};

export default ProductInfo;

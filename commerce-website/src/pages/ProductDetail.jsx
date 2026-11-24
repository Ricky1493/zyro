import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ChevronRight, Download, Share2, FileText } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { publicService, getFullAssetUrl } from '../services/api';
import ProductGallery from '../components/catalog/ProductGallery';
import ProductInfo from '../components/catalog/ProductInfo';
import ProductCard from '../components/catalog/ProductCardV2';
import { addItem, openDrawer, openModal } from '../redux/enquiryCartSlice';
import './ProductDetail.css';

const ProductDetail = () => {
  const { slug } = useParams();
  const { config, branding } = useSelector((state) => state.company);
  const { items: cartItems } = useSelector(s => s.enquiryCart);
  const dispatch = useDispatch();
  
  const [loading, setLoading] = useState(true);
  const [productDetail, setProductDetail] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [activeTab, setActiveTab] = useState('description');

  useEffect(() => {
    if (config?.companyId && slug) loadProduct();
  }, [config, slug]);

  const loadProduct = async () => {
    setLoading(true);
    try {
      const { data } = await publicService.getProductDetail(config.companyId, slug);
      if (data.success) {
        setProductDetail(data.data);
        fetchRelated(data.data.product.id);
        addToRecentlyViewed(data.data.product);
      }
    } catch (err) {
      console.error('Error loading product', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRelated = async (id) => {
    try {
      const { data } = await publicService.getRelatedProducts(config.companyId, id);
      if (data.success) setRelatedProducts(data.items);
    } catch { /* silent */ }
  };

  const addToRecentlyViewed = (product) => {
    const viewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    const filtered = viewed.filter(p => p.id !== product.id);
    const updated = [product, ...filtered].slice(0, 10);
    localStorage.setItem('recentlyViewed', JSON.stringify(updated));
    setRecentlyViewed(updated);
  };

  if (loading) {
    return (
      <div className="product-detail-page animate-pulse">
        <div className="product-layout">
          <div className="w-full aspect-square bg-slate-200 rounded-2xl"></div>
          <div className="space-y-4">
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="h-10 bg-slate-200 rounded w-3/4"></div>
            <div className="h-24 bg-slate-200 rounded w-full"></div>
            <div className="h-12 bg-slate-200 rounded w-1/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!productDetail) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-600">Product not found</h2>
        <RouterLink to="/products" className="text-primary hover:underline mt-4 inline-block">Back to Products</RouterLink>
      </div>
    );
  }

  const { product, images, documents, variants } = productDetail;
  const inCart = cartItems.some(i => i.id === product.id);

  const handleAddToCart = () => {
    dispatch(addItem({ 
      id: product.id, 
      productName: product.productName, 
      sku: product.sku, 
      slug: product.slug,
      image: images?.[0]?.imageUrl,
      price: product.sellingPrice || product.mrp
    }));
    dispatch(openDrawer());
  };

  return (
    <div className="product-detail-page">
      <Helmet>
        <title>{product.metaTitle || `${product.productName} | ${branding?.websiteName}`}</title>
        <meta name="description" content={product.metaDescription || product.smallDescription} />
      </Helmet>

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-sm text-slate-500 mb-6 overflow-x-auto whitespace-nowrap">
        <RouterLink to="/" className="hover:text-primary">Home</RouterLink>
        <ChevronRight size={14} />
        <RouterLink to="/products" className="hover:text-primary">Products</RouterLink>
        <ChevronRight size={14} />
        <span className="font-semibold text-slate-900 truncate">{product.productName}</span>
      </nav>

      <div className="product-layout">
        <ProductGallery images={images} />
        
        <ProductInfo 
          product={product} 
          config={config} 
          inCart={inCart} 
          handleAddToCart={handleAddToCart}
          openModal={() => dispatch(openModal())}
        />
      </div>

      {/* Tabs Section */}
      <div className="mt-12">
        <div className="flex border-b border-slate-200 mb-8">
          {['description', 'specifications', 'downloads'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-4 px-8 font-bold text-sm uppercase tracking-widest border-b-4 transition-all ${
                activeTab === tab 
                ? 'border-primary text-primary' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-sm">
          {activeTab === 'description' && (
            <div 
              className="prose prose-slate max-w-none text-slate-600"
              dangerouslySetInnerHTML={{ __html: product.description || '<p>No description available.</p>' }}
            />
          )}

          {activeTab === 'specifications' && (
            <div className="overflow-hidden rounded-2xl border border-slate-100">
              <table className="w-full text-left">
                <tbody>
                  {[
                    { label: 'SKU', value: product.sku },
                    { label: 'Brand', value: product.brandName || 'N/A' },
                    { label: 'Category', value: product.categoryName },
                    ...(variants || []).map(v => ({ label: v.attributeName, value: v.attributeValue }))
                  ].map((row, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="py-4 px-6 font-bold text-slate-500 w-1/3 text-sm">{row.label}</td>
                      <td className="py-4 px-6 text-slate-900 font-semibold text-sm">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'downloads' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {documents?.length > 0 ? documents.map((doc, i) => (
                <a 
                  key={i} 
                  href={getFullAssetUrl(doc.documentUrl)} 
                  target="_blank" 
                  rel="noreferrer"
                  className="flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-primary transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="text-slate-400 group-hover:text-primary" />
                    <span className="font-bold text-slate-700">{doc.documentName}</span>
                  </div>
                  <Download size={18} className="text-slate-400" />
                </a>
              )) : <p>No documents available.</p>}
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-black mb-8">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.slice(0, 4).map(p => (
              <ProductCard key={p.id} product={p} config={config} />
            ))}
          </div>
        </div>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 1 && (
        <div className="mt-16">
          <h2 className="text-2xl font-black mb-8">Recently Viewed</h2>
          <div className="flex gap-6 overflow-x-auto pb-6 no-scrollbar">
            {recentlyViewed.filter(p => p.id !== product.id).map(p => (
              <div key={p.id} className="min-w-[280px]">
                <ProductCard product={p} config={config} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;

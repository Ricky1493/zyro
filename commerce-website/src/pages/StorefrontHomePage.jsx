import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { setPageReady } from '../redux/companySlice';
import {
  Box, Container, Typography, Paper, Button, Card,
  CardMedia, CardContent, Chip, CircularProgress, IconButton
} from '@mui/material';
import {
  ChevronLeft, ChevronRight, LocalShipping, Security,
  Assignment, Star, Verified, ArrowForward, Bolt,
  HeadsetMic, WorkspacePremium, Build, AutoAwesome
} from '@mui/icons-material';
import { publicCommerceService } from '../services/apiServices';
import { getFullAssetUrl } from '../services/api';
import StoreProductCard from '../components/StoreProductCard';
import ProductCarouselSlider from '../components/ProductCarouselSlider';
import QuickEnquiryModal from '../components/QuickEnquiryModal';

const DEFAULT_BANNERS = [
  {
    title: 'Gabriel Shock Absorbers — OEM Precision Suspension',
    subtitle: 'Ride with 100% Genuine Auto Parts | Up to 35% Off on Brake Pads & Shocks',
    imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=1600&auto=format&fit=crop&q=80',
    buttonText: 'Shop Gabriel Parts',
    buttonUrl: '/shop',
    sortOrder: 1,
    isActive: true,
    showOnHomepage: true
  },
  {
    title: 'B2B & Fleet Wholesale Inquiries Open',
    subtitle: 'Direct Factory Pricing for Dealers, Workshops & Commercial Fleets | Instant Quotations',
    imageUrl: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=1600&auto=format&fit=crop&q=80',
    buttonText: 'Request B2B Quote',
    buttonUrl: '/shop',
    sortOrder: 2,
    isActive: true,
    showOnHomepage: true
  },
  {
    title: "India's Leading Spare Parts Supplier",
    subtitle: 'Quality parts for every vehicle | Nationwide Fleet Distribution',
    imageUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1600&auto=format&fit=crop&q=80',
    buttonText: 'Shop Now',
    buttonUrl: '/shop',
    sortOrder: 3,
    isActive: true,
    showOnHomepage: true
  },
  {
    title: 'Summer Offer - 20% Off',
    subtitle: 'On all brake systems and suspension parts | Genuine OEM Assurance',
    imageUrl: 'https://images.unsplash.com/photo-1600705722908-bab1e61c0b4d?w=1600&auto=format&fit=crop&q=80',
    buttonText: 'View Offers',
    buttonUrl: '/shop',
    sortOrder: 4,
    isActive: true,
    showOnHomepage: true
  }
];

const DEFAULT_TRUST_PILLARS = [
  {
    id: 1,
    title: 'Free Express Delivery',
    description: 'On all orders above ₹999 across 27,000+ pincodes',
    icon: 'shipping',
    sortOrder: 1,
    isActive: true
  },
  {
    id: 2,
    title: '100% Genuine OEM Parts',
    description: 'Direct from Gabriel India manufacturing plant',
    icon: 'verified',
    sortOrder: 2,
    isActive: true
  },
  {
    id: 3,
    title: 'Razorpay 256-bit Secure',
    description: 'UPI, Credit/Debit cards, NetBanking and COD',
    icon: 'security',
    sortOrder: 3,
    isActive: true
  },
  {
    id: 4,
    title: 'B2B Wholesale Inquiries',
    description: 'Direct sales rep support and volume tier discounts',
    icon: 'business',
    sortOrder: 4,
    isActive: true
  }
];

const DEFAULT_PROMO_BLOCKS = [
  {
    id: 1,
    title: 'Shock Absorbers | Up to 30% Off',
    subtitle: 'Precision OEM Gabriel dampers engineered for maximum ride comfort and stability.',
    items: [
      { label: '2-Wheeler Shocks', imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=300&fit=crop&q=80' },
      { label: '3-Wheeler Dampers', imageUrl: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=300&fit=crop&q=80' }
    ],
    linkText: 'Explore shock absorbers',
    linkUrl: '/shop?q=shock',
    sortOrder: 1,
    isActive: true
  },
  {
    id: 2,
    title: 'Ceramic Brake Pads | Starting ₹549',
    subtitle: 'Zero dust, ultra-quiet ceramic friction technology for superior stopping power.',
    items: [
      { label: 'Front Disc Pads', imageUrl: 'https://images.unsplash.com/photo-1558980664-3a031cf67ea8?w=300&fit=crop&q=80' },
      { label: 'Rear Disc Kits', imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=300&fit=crop&q=80' }
    ],
    linkText: 'Explore brake pads',
    linkUrl: '/shop?q=brake',
    sortOrder: 2,
    isActive: true
  },
  {
    id: 3,
    title: 'B2B Bulk Quotations & Fleet',
    subtitle: 'Direct factory pricing for distributors, commercial fleet operators, and certified automotive garages.',
    imageUrl: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=500&fit=crop&q=80',
    buttonText: 'Request Custom Quote',
    buttonUrl: '/shop',
    sortOrder: 3,
    isActive: true
  },
  {
    id: 4,
    title: 'EV Magnus Spares | In Stock',
    subtitle: 'Ampere EV Magnus OEM Rear Shock & Leg Assembly engineered for EV battery safety.',
    imageUrl: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=500&fit=crop&q=80',
    linkText: 'Shop EV spares',
    linkUrl: '/shop?q=magnus',
    sortOrder: 4,
    isActive: true
  }
];

const DEFAULT_HOMEPAGE_SECTIONS = [
  { id: 'sec-hero', sectionType: 'Hero', sortOrder: 10, isEnabled: true },
  { id: 'sec-promoblocks', sectionType: 'PromoBlocks', sortOrder: 20, isEnabled: true },
  { id: 'sec-trust', sectionType: 'TrustPillars', sortOrder: 30, isEnabled: true },
  { id: 'sec-collections', sectionType: 'ProductCollections', sortOrder: 40, isEnabled: true },
  { id: 'sec-newarrivals', sectionType: 'NewArrivals', sortOrder: 50, isEnabled: true },
  { id: 'sec-categories', sectionType: 'FeaturedCategories', sortOrder: 60, isEnabled: true }
];

export default function StorefrontHomePage({ onOpenEnquiry }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { branding } = useSelector((state) => state.company || {});
  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';
  const companyId = branding?.id || 1;

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);
  const [trustPillars, setTrustPillars] = useState(DEFAULT_TRUST_PILLARS);
  const [promoBlocks, setPromoBlocks] = useState(DEFAULT_PROMO_BLOCKS);
  const [productCollections, setProductCollections] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loadingNewArrivals, setLoadingNewArrivals] = useState(true);
  const [homepageSections, setHomepageSections] = useState([]);
  const [featuredCategories, setFeaturedCategories] = useState([]);
  const [selectedProductForEnquiry, setSelectedProductForEnquiry] = useState(null);

  useEffect(() => {
    loadHomepageData();
  }, [companyId]);

  const loadHomepageData = async () => {
    setLoading(true);
    setLoadingNewArrivals(true);
    try {
      // 1. Load general products for company
      const res = await publicCommerceService.searchProducts(companyId, { pageSize: 12 });
      if (res.data?.success) {
        setProducts(res.data.items || res.data.data?.items || res.data.data || []);
      }

      // 2. Load top 10 newly added products
      const newRes = await publicCommerceService.searchProducts(companyId, { pageSize: 10, sortBy: 'newest' });
      if (newRes.data?.success) {
        setNewArrivals(newRes.data.items || newRes.data.data?.items || newRes.data.data || []);
      }

      // 3. Load config / banners / trust strip / collections / sections
      const configRes = await publicCommerceService.getCompanyConfig(window.location.hostname, 'ZYRODEMO');
      if (configRes.data?.success && configRes.data.data) {
        const configData = configRes.data.data;

        // Sections configuration
        if (configData.homepageSections && configData.homepageSections.length > 0) {
          setHomepageSections(configData.homepageSections);

          // Parse Trust Pillars
          const trustSec = configData.homepageSections.find(s => (s.sectionType || s.section_type) === 'TrustPillars');
          if (trustSec && trustSec.content) {
            try {
              const parsed = typeof trustSec.content === 'string' ? JSON.parse(trustSec.content) : trustSec.content;
              if (Array.isArray(parsed) && parsed.length > 0) {
                const activePillars = parsed
                  .filter(p => p.isActive !== false)
                  .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
                setTrustPillars(activePillars);
              }
            } catch (e) {
              console.warn('Could not parse trust pillars JSON', e);
            }
          }

          // Parse Promo Blocks (Company Admin dynamic category promo cards)
          const promoSec = configData.homepageSections.find(s => (s.sectionType || s.section_type) === 'PromoBlocks');
          if (promoSec && promoSec.content) {
            try {
              const parsed = typeof promoSec.content === 'string' ? JSON.parse(promoSec.content) : promoSec.content;
              if (Array.isArray(parsed) && parsed.length > 0) {
                const activeBlocks = parsed
                  .filter(b => b.isActive !== false)
                  .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
                setPromoBlocks(activeBlocks);
              }
            } catch (e) {
              console.warn('Could not parse promo blocks JSON', e);
            }
          }
        }

        // Banners
        if (configData.banners && configData.banners.length > 0) {
          const activeSortedBanners = configData.banners
            .filter(b => b.isActive !== false && b.showOnHomepage !== false)
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
          if (activeSortedBanners.length > 0) {
            setBanners(activeSortedBanners);
          }
        }

        // Product Collections
        if (configData.productCollections && configData.productCollections.length > 0) {
          setProductCollections(configData.productCollections);
        }

        // Featured Categories
        if (configData.featuredCategories && configData.featuredCategories.length > 0) {
          setFeaturedCategories(configData.featuredCategories);
        }
      }
    } catch (err) {
      console.error('Failed to load storefront homepage data', err);
    } finally {
      setLoading(false);
      setLoadingNewArrivals(false);
      dispatch(setPageReady(true));
    }
  };

  // Modular dynamic section sorting engine (easily switch section order via sortOrder)
  const sortedSections = useMemo(() => {
    const list = DEFAULT_HOMEPAGE_SECTIONS.map(def => {
      const saved = homepageSections.find(s => {
        const type = s.sectionType || s.section_type;
        if (def.sectionType === 'Hero') return type === 'Hero' || type === 'BannerSlider';
        return type === def.sectionType;
      });
      if (saved) {
        const rawSort = saved.sortOrder ?? saved.sort_order;
        return {
          ...def,
          ...saved,
          sortOrder: rawSort !== undefined ? Number(rawSort) : def.sortOrder,
          isEnabled: saved.isEnabled !== false && saved.is_enabled !== 0
        };
      }
      return def;
    });

    homepageSections.forEach(s => {
      const sType = s.sectionType || s.section_type;
      // Skip legacy duplicates and unconfigured placeholders
      if (sType === 'WhyChooseUs' || sType === 'BannerSlider' || sType === 'FeaturedProducts') return;
      if (!list.some(m => m.sectionType === sType)) {
        const rawSort = s.sortOrder ?? s.sort_order;
        list.push({
          id: `sec-${sType.toLowerCase()}`,
          sectionType: sType,
          sortOrder: rawSort !== undefined ? Number(rawSort) : 100,
          isEnabled: s.isEnabled !== false && s.is_enabled !== 0,
          ...s
        });
      }
    });

    // Strictly deduplicate by sectionType
    const unique = [];
    const seen = new Set();
    for (const item of list) {
      if (!seen.has(item.sectionType)) {
        seen.add(item.sectionType);
        unique.push(item);
      }
    }

    return unique.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [homepageSections]);

  const activeBanners = banners.length > 0 ? banners : DEFAULT_BANNERS;

  // Auto-advance banner every 6 seconds
  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBannerIdx(prev => (prev + 1) % activeBanners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  const nextBanner = () => {
    setCurrentBannerIdx(prev => (prev + 1) % activeBanners.length);
  };

  const prevBanner = () => {
    setCurrentBannerIdx(prev => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const currentBanner = activeBanners[currentBannerIdx] || activeBanners[0];

  const resolveImageUrl = (url) => {
    if (!url) return 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=1600&auto=format&fit=crop&q=80';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return getFullAssetUrl(url);
  };

  const getTrustIcon = (iconName) => {
    switch (iconName) {
      case 'shipping':
        return <LocalShipping sx={{ color: '#0284c7', fontSize: 32 }} />;
      case 'verified':
        return <Verified sx={{ color: '#16a34a', fontSize: 32 }} />;
      case 'security':
        return <Security sx={{ color: '#7c3aed', fontSize: 32 }} />;
      case 'business':
        return <Assignment sx={{ color: '#ea580c', fontSize: 32 }} />;
      case 'support':
        return <HeadsetMic sx={{ color: '#0284c7', fontSize: 32 }} />;
      case 'warranty':
        return <WorkspacePremium sx={{ color: '#eab308', fontSize: 32 }} />;
      case 'speed':
        return <Bolt sx={{ color: '#f59e0b', fontSize: 32 }} />;
      case 'wrench':
        return <Build sx={{ color: '#64748b', fontSize: 32 }} />;
      default:
        return <Verified sx={{ color: '#16a34a', fontSize: 32 }} />;
    }
  };

  const handleEnquiry = (prod) => {
    setSelectedProductForEnquiry(prod);
  };

  // ── Render 1: Hero Carousel & Quick Category Overlay ──
  const renderHeroSection = (section) => (
    <Box key={section.id || 'sec-hero'}>
      <Box sx={{ position: 'relative', width: '100%', height: { xs: 320, sm: 440, md: 540 }, overflow: 'hidden' }}>
        <Box
          sx={{
            width: '100%',
            height: '100%',
            backgroundImage: `url(${resolveImageUrl(currentBanner.imageUrl || currentBanner.image_url)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transition: 'background-image 0.6s ease-in-out',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          {/* Dark gradient overlay for text readability */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to right, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.55) 60%, rgba(15,23,42,0.15) 100%)'
            }}
          />

          {/* Banner content */}
          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2, pl: { xs: 3, md: 6 } }}>
            <Box sx={{ maxWidth: 640 }}>
              <Chip
                icon={<Verified sx={{ fontSize: 16, color: '#38bdf8 !important' }} />}
                label={branding?.websiteName ? `${branding.websiteName} Official Store` : "Gabriel India Official Store"}
                size="small"
                sx={{
                  bgcolor: 'rgba(56, 189, 248, 0.15)',
                  color: '#38bdf8',
                  fontWeight: 700,
                  mb: 2,
                  border: '1px solid rgba(56, 189, 248, 0.3)'
                }}
              />
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 900,
                  color: '#ffffff',
                  fontSize: { xs: '1.8rem', sm: '2.5rem', md: '3.2rem' },
                  lineHeight: 1.15,
                  mb: 1.5,
                  textShadow: '0 2px 10px rgba(0,0,0,0.5)'
                }}
              >
                {currentBanner.title}
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  color: '#e2e8f0',
                  fontSize: { xs: '0.95rem', md: '1.15rem' },
                  fontWeight: 400,
                  mb: 3,
                  lineHeight: 1.4
                }}
              >
                {currentBanner.subtitle}
              </Typography>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  onClick={() => navigate(currentBanner.buttonUrl || '/shop')}
                  sx={{
                    bgcolor: primaryColor,
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    px: 3.5,
                    py: 1.2,
                    borderRadius: 2,
                    boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
                    textTransform: 'none',
                    '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)' }
                  }}
                >
                  {currentBanner.buttonText || 'Explore Products'}
                </Button>

                <Button
                  variant="outlined"
                  onClick={() => handleEnquiry(null)}
                  sx={{
                    color: '#ffffff',
                    borderColor: 'rgba(255,255,255,0.7)',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    px: 3,
                    py: 1.2,
                    borderRadius: 2,
                    textTransform: 'none',
                    bgcolor: 'rgba(0,0,0,0.3)',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', borderColor: '#ffffff' }
                  }}
                >
                  Request B2B Quote
                </Button>
              </Box>
            </Box>
          </Container>
        </Box>

        {/* Carousel controls */}
        {activeBanners.length > 1 && (
          <>
            <IconButton
              onClick={prevBanner}
              sx={{
                position: 'absolute',
                left: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                bgcolor: 'rgba(0,0,0,0.4)',
                color: '#fff',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                zIndex: 3
              }}
            >
              <ChevronLeft />
            </IconButton>
            <IconButton
              onClick={nextBanner}
              sx={{
                position: 'absolute',
                right: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                bgcolor: 'rgba(0,0,0,0.4)',
                color: '#fff',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                zIndex: 3
              }}
            >
              <ChevronRight />
            </IconButton>
          </>
        )}
      </Box>
    </Box>
  );

  // ── Render 2: Dynamic Category Promo Block Cards (Admin Controlled) ──
  const renderPromoBlocks = (section, isDirectlyUnderHero = false) => {
    const blocksToRender = promoBlocks && promoBlocks.length > 0 ? promoBlocks : DEFAULT_PROMO_BLOCKS;
    const activeBlocks = blocksToRender
      .filter(b => b.isActive !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    if (activeBlocks.length === 0) return null;

    return (
      <Container
        maxWidth="xl"
        sx={{
          mt: isDirectlyUnderHero ? { xs: 2, md: -8 } : 4,
          position: 'relative',
          zIndex: isDirectlyUnderHero ? 4 : 1,
          px: { xs: 2, md: 3 }
        }}
        key={section.id || 'sec-promoblocks'}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: `repeat(${Math.min(activeBlocks.length, 4)}, 1fr)` }, gap: 2.5 }}>
          {activeBlocks.map((block) => (
            <Paper
              key={block.id}
              elevation={0}
              sx={{
                p: 2.5,
                bgcolor: '#ffffff',
                borderRadius: 2,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
                }
              }}
            >
              <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ fontSize: '1.05rem', mb: 1, minHeight: 32 }}>
                {block.title}
              </Typography>
              {block.subtitle && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5, minHeight: 32 }}>
                  {block.subtitle}
                </Typography>
              )}

              {/* Multi-item grid (e.g. 2-wheeler / 3-wheeler) */}
              {Array.isArray(block.items) && block.items.length > 0 ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, mb: 2 }}>
                  {block.items.map((sub, idx) => (
                    <Box key={idx} sx={{ textAlign: 'center' }}>
                      <Box
                        component="img"
                        src={resolveImageUrl(sub.imageUrl)}
                        alt={sub.label}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://placehold.co/300x200/f1f5f9/475569?text=' + encodeURIComponent(sub.label || 'Gabriel');
                        }}
                        sx={{ width: '100%', height: 100, objectFit: 'cover', borderRadius: 1.5, bgcolor: '#f8fafc' }}
                      />
                      <Typography variant="caption" sx={{ fontWeight: 600, color: '#475569', display: 'block', mt: 0.5 }}>
                        {sub.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                /* Single Image or Banner promo */
                <Box sx={{ mb: 2, width: '100%', height: 155, overflow: 'hidden', borderRadius: 1.5, bgcolor: '#f8fafc' }}>
                  <Box
                    component="img"
                    src={resolveImageUrl(block.imageUrl)}
                    alt={block.title}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://placehold.co/500x300/f1f5f9/475569?text=' + encodeURIComponent(block.title || 'Gabriel Parts');
                    }}
                    sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </Box>
              )}

              {/* Call to action button or link */}
              {block.buttonText ? (
                <Button
                  variant="contained"
                  fullWidth
                  onClick={() => {
                    if (block.buttonUrl) navigate(block.buttonUrl);
                    else handleEnquiry(null);
                  }}
                  startIcon={<Assignment />}
                  sx={{
                    mt: 'auto',
                    bgcolor: secondaryColor,
                    color: '#fff',
                    fontWeight: 700,
                    textTransform: 'none',
                    borderRadius: 1.5,
                    py: 1,
                    '&:hover': { bgcolor: secondaryColor, filter: 'brightness(0.9)' }
                  }}
                >
                  {block.buttonText}
                </Button>
              ) : (
                <Typography
                  onClick={() => navigate(block.linkUrl || '/shop')}
                  sx={{
                    mt: 'auto',
                    color: '#007185',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    '&:hover': { textDecoration: 'underline', color: '#c45500' }
                  }}
                >
                  {block.linkText || 'Explore collection →'}
                </Typography>
              )}
            </Paper>
          ))}
        </Box>
      </Container>
    );
  };

  // ── Render 3: Dynamic Trust / Feature Strip ──
  const renderTrustPillars = (section) => {
    if (!trustPillars || trustPillars.length === 0) return null;
    return (
      <Container maxWidth="xl" sx={{ mt: 4, px: { xs: 2, md: 3 } }} key={section.id || 'sec-trust'}>
        <Paper elevation={0} sx={{ p: 3, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: `repeat(${Math.min(trustPillars.length, 4)}, 1fr)` }, gap: 3 }}>
            {trustPillars.map((pillar) => (
              <Box key={pillar.id} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                {getTrustIcon(pillar.icon)}
                <Box>
                  <Typography variant="subtitle2" fontWeight={800} color="#0f172a">{pillar.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{pillar.description || pillar.desc}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Paper>
      </Container>
    );
  };

  // ── Render 3: Dynamic Product Collections (Company Admin Controlled) ──
  const renderProductCollections = (section) => {
    if (!productCollections || productCollections.length === 0) return null;
    const activeCols = productCollections
      .filter(col => col.isActive !== false && col.showOnHomepage !== false && col.products && col.products.length > 0)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    if (activeCols.length === 0) return null;

    return (
      <Box key={section.id || 'sec-collections'}>
        {activeCols.map(collection => (
          <Container maxWidth="xl" sx={{ mt: 4, px: { xs: 2, md: 3 } }} key={collection.id}>
            <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#ffffff', borderRadius: 2.5, border: '1px solid #e2e8f0' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="h5" fontWeight={800} color="#0f172a" sx={{ fontSize: { xs: '1.2rem', sm: '1.45rem' } }}>
                    {collection.title}
                  </Typography>
                  <Chip
                    label={`Collection (${collection.products.length} Products)`}
                    size="small"
                    sx={{
                      bgcolor: 'rgba(25, 118, 210, 0.08)',
                      color: primaryColor,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      border: `1px solid ${primaryColor}30`
                    }}
                  />
                </Box>
                <Button
                  endIcon={<ArrowForward />}
                  onClick={() => navigate(`/shop?collectionId=${collection.id}`)}
                  sx={{ textTransform: 'none', fontWeight: 700, color: primaryColor }}
                >
                  Explore collection
                </Button>
              </Box>

              {/* Multi-Item Product Carousel Slider (4 to 5 visible on desktop) */}
              <ProductCarouselSlider
                products={collection.products}
                onOpenEnquiry={handleEnquiry}
              />
            </Paper>
          </Container>
        ))}
      </Box>
    );
  };

  // ── Render 4: Top 10 Newly Added Products ──
  const renderNewArrivals = (section) => (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4, px: { xs: 2, md: 3 } }} key={section.id || 'sec-newarrivals'}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          bgcolor: '#ffffff',
          borderRadius: 2.5,
          border: '1px solid #e2e8f0',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: `linear-gradient(90deg, ${primaryColor} 0%, #38bdf8 50%, ${primaryColor} 100%)`
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, mb: 2 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AutoAwesome sx={{ color: '#f59e0b', fontSize: 24 }} />
              <Typography variant="h5" fontWeight={900} color="#0f172a" sx={{ fontSize: { xs: '1.2rem', sm: '1.45rem' } }}>
                Newly Added Products & Fresh Stock
              </Typography>
              <Chip label="Top 10 Newest" size="small" sx={{ bgcolor: '#10b981', color: '#fff', fontWeight: 800, fontSize: '0.72rem' }} />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Explore the latest genuine OEM suspension, brake, and chassis components recently added to the catalog.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            endIcon={<ArrowForward />}
            onClick={() => navigate('/shop?sortBy=newest')}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              color: primaryColor,
              borderColor: `${primaryColor}60`,
              borderRadius: 2,
              '&:hover': { borderColor: primaryColor, bgcolor: `${primaryColor}08` }
            }}
          >
            View All New Arrivals
          </Button>
        </Box>

        {loadingNewArrivals ? (
          <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress size={32} /></Box>
        ) : newArrivals.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>No newly added products found.</Box>
        ) : (
          /* Multi-Item Product Carousel Slider (4 to 5 visible on desktop) */
          <ProductCarouselSlider
            products={newArrivals.slice(0, 10)}
            onOpenEnquiry={handleEnquiry}
            badgeLabel="✨ NEW"
          />
        )}
      </Paper>
    </Container>
  );

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', pb: 4 }}>
      
      {/* Dynamic Modular Section Orchestrator - Renders each section strictly by sortOrder */}
      {(() => {
        const rendered = new Set();
        let prevRenderedCanonical = null;

        return sortedSections
          .filter(s => s.isEnabled !== false)
          .map(section => {
            const canonicalType = section.sectionType === 'BannerSlider' ? 'Hero' : section.sectionType;
            if (rendered.has(canonicalType)) return null;
            rendered.add(canonicalType);

            const isDirectlyUnderHero = prevRenderedCanonical === 'Hero';
            prevRenderedCanonical = canonicalType;

            switch (canonicalType) {
              case 'Hero':
                return renderHeroSection(section);
              case 'PromoBlocks':
                return renderPromoBlocks(section, isDirectlyUnderHero);
              case 'TrustPillars':
                return renderTrustPillars(section);
              case 'ProductCollections':
                return renderProductCollections(section);
              case 'NewArrivals':
                return renderNewArrivals(section);
              default:
                return null;
            }
          });
      })()}

      {/* Quick Enquiry Modal */}
      <QuickEnquiryModal
        open={Boolean(selectedProductForEnquiry !== null)}
        onClose={() => setSelectedProductForEnquiry(null)}
        product={selectedProductForEnquiry}
        companyId={companyId}
      />

    </Box>
  );
}

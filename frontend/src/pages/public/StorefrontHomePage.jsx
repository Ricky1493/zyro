import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Grid, Paper, Button, Card,
  CardMedia, CardContent, Chip, CircularProgress, IconButton
} from '@mui/material';
import {
  ChevronLeft, ChevronRight, LocalShipping, Security,
  Assignment, Star, Verified, ArrowForward, Bolt
} from '@mui/icons-material';
import { publicCommerceService } from '../../services/apiServices';
import StoreProductCard from '../../components/public/StoreProductCard';
import QuickEnquiryModal from '../../components/public/QuickEnquiryModal';

export default function StorefrontHomePage({ onOpenEnquiry }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);
  const [selectedProductForEnquiry, setSelectedProductForEnquiry] = useState(null);

  useEffect(() => {
    loadHomepageData();
  }, []);

  const loadHomepageData = async () => {
    setLoading(true);
    try {
      // Load products for company 1
      const res = await publicCommerceService.searchProducts(1, { pageSize: 12 });
      if (res.data?.success) {
        setProducts(res.data.items || res.data.data?.items || res.data.data || []);
      }

      // Load config / banners
      const configRes = await publicCommerceService.getCompanyConfig(window.location.hostname, 'ZYRODEMO');
      if (configRes.data?.success && configRes.data.data?.banners) {
        setBanners(configRes.data.data.banners);
      }
    } catch (err) {
      console.error('Failed to load homepage data', err);
    } finally {
      setLoading(false);
    }
  };

  // Fallback banners if none loaded from DB
  const defaultBanners = [
    {
      title: 'Gabriel Shock Absorbers — OEM Precision Suspension',
      subtitle: 'Ride with 100% Genuine Auto Parts | Up to 35% Off on Brake Pads & Shocks',
      imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=1600&auto=format&fit=crop&q=80',
      buttonText: 'Shop Gabriel Parts',
      buttonUrl: '/shop'
    },
    {
      title: 'B2B & Fleet Wholesale Inquiries Open',
      subtitle: 'Direct Factory Pricing for Dealers, Workshops & Commercial Fleets | Instant Quotations',
      imageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=1600&auto=format&fit=crop&q=80',
      buttonText: 'Request B2B Quote',
      buttonUrl: '/shop'
    }
  ];

  const activeBanners = banners.length > 0 ? banners : defaultBanners;

  const nextBanner = () => {
    setCurrentBannerIdx(prev => (prev + 1) % activeBanners.length);
  };

  const prevBanner = () => {
    setCurrentBannerIdx(prev => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const currentBanner = activeBanners[currentBannerIdx];

  const handleEnquiry = (prod) => {
    setSelectedProductForEnquiry(prod);
  };

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', pb: 8 }}>
      
      {/* ── 1. Hero Carousel with Gradient Fade ── */}
      <Box sx={{ position: 'relative', width: '100%', height: { xs: 300, sm: 420, md: 520 }, overflow: 'hidden' }}>
        <Box
          sx={{
            width: '100%',
            height: '100%',
            backgroundImage: `url(${currentBanner.imageUrl || currentBanner.image_url})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transition: 'background-image 0.5s ease-in-out',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          {/* Dark gradient overlay for text readability */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to right, rgba(15,23,42,0.85) 0%, rgba(15,23,42,0.4) 60%, rgba(15,23,42,0.1) 100%)'
            }}
          />

          {/* Banner content */}
          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2, pl: { xs: 3, md: 6 } }}>
            <Box sx={{ maxWidth: 620 }}>
              <Chip
                icon={<Verified sx={{ fontSize: 16, color: '#38bdf8 !important' }} />}
                label="Gabriel India Official Store"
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
                  onClick={() => navigate('/shop')}
                  sx={{
                    bgcolor: '#ffd814',
                    color: '#0f172a',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    px: 3.5,
                    py: 1.2,
                    borderRadius: 2,
                    boxShadow: '0 4px 14px rgba(255,216,20,0.4)',
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#f7ca00' }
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

        {/* Carousel Prev/Next Arrows */}
        <IconButton
          onClick={prevBanner}
          sx={{
            position: 'absolute',
            left: 16,
            top: '40%',
            bgcolor: 'rgba(0,0,0,0.4)',
            color: '#fff',
            '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
          }}
        >
          <ChevronLeft />
        </IconButton>
        <IconButton
          onClick={nextBanner}
          sx={{
            position: 'absolute',
            right: 16,
            top: '40%',
            bgcolor: 'rgba(0,0,0,0.4)',
            color: '#fff',
            '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
          }}
        >
          <ChevronRight />
        </IconButton>

        {/* Gradient Bottom Fade into content */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: { xs: 90, md: 180 },
            background: 'linear-gradient(to bottom, rgba(234,237,237,0) 0%, rgba(234,237,237,1) 100%)',
            pointerEvents: 'none'
          }}
        />
      </Box>

      {/* ── 2. Featured 4-Quadrant Cards ── */}
      <Container maxWidth="xl" sx={{ mt: { xs: -6, sm: -10, md: -18 }, position: 'relative', zIndex: 3, px: { xs: 2, md: 3 } }}>
        <Grid container spacing={2.5}>
          
          {/* Card 1: Suspension & Shock Absorbers */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ fontSize: '1.15rem', mb: 2 }}>
                Shock Absorbers | Up to 30% Off
              </Typography>
              <Grid container spacing={1.5} sx={{ mb: 2 }}>
                {[
                  { name: 'Rear Shocks', img: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=300&fit=crop&q=80', node: '5' },
                  { name: 'Front Forks', img: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=300&fit=crop&q=80', node: '9' },
                  { name: 'Monoshocks', img: 'https://images.unsplash.com/photo-1558980664-3a031cf67ea8?w=300&fit=crop&q=80', node: '5' },
                  { name: '3-Wheeler', img: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=300&fit=crop&q=80', node: '8' }
                ].map((item, i) => (
                  <Grid item xs={6} key={i}>
                    <Box onClick={() => navigate(`/shop?node=${item.node}`)} sx={{ cursor: 'pointer', textAlign: 'center' }}>
                      <Box component="img" src={item.img} sx={{ width: '100%', height: 95, objectFit: 'cover', borderRadius: 1.5, mb: 0.5 }} />
                      <Typography variant="caption" fontWeight={600} color="#334155">{item.name}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
              <Typography onClick={() => navigate('/shop?node=5')} sx={{ mt: 'auto', color: '#007185', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}>
                See more shock absorbers
              </Typography>
            </Paper>
          </Grid>

          {/* Card 2: Brake Systems */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ fontSize: '1.15rem', mb: 2 }}>
                Ceramic Brake Pads | Starting ₹549
              </Typography>
              <Grid container spacing={1.5} sx={{ mb: 2 }}>
                {[
                  { name: 'Royal Enfield', img: 'https://images.unsplash.com/photo-1600706432502-77a0e2e32770?w=300&fit=crop&q=80', node: '4' },
                  { name: 'Pulsar Series', img: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=300&fit=crop&q=80', node: '4' },
                  { name: 'Activa / Dio', img: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=300&fit=crop&q=80', node: '4' },
                  { name: 'Commercial', img: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=300&fit=crop&q=80', node: '4' }
                ].map((item, i) => (
                  <Grid item xs={6} key={i}>
                    <Box onClick={() => navigate(`/shop?node=${item.node}`)} sx={{ cursor: 'pointer', textAlign: 'center' }}>
                      <Box component="img" src={item.img} sx={{ width: '100%', height: 95, objectFit: 'cover', borderRadius: 1.5, mb: 0.5 }} />
                      <Typography variant="caption" fontWeight={600} color="#334155">{item.name}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
              <Typography onClick={() => navigate('/shop?node=4')} sx={{ mt: 'auto', color: '#007185', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}>
                Explore all disc pads
              </Typography>
            </Paper>
          </Grid>

          {/* Card 3: B2B Wholesale & Bulk Inquiries */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ fontSize: '1.15rem', mb: 1 }}>
                B2B Bulk Quotations & Fleet
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: '0.85rem' }}>
                Direct factory pricing for distributors, commercial fleet operators, and certified automotive garages.
              </Typography>
              <Box
                component="img"
                src="https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=600&fit=crop&q=80"
                sx={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 1.5, mb: 2 }}
              />
              <Button
                fullWidth
                variant="contained"
                onClick={() => handleEnquiry(null)}
                startIcon={<Assignment />}
                sx={{
                  bgcolor: '#0284c7',
                  color: '#fff',
                  fontWeight: 700,
                  borderRadius: 1.5,
                  mt: 'auto',
                  textTransform: 'none',
                  '&:hover': { bgcolor: '#0369a1' }
                }}
              >
                Request Custom Quote
              </Button>
            </Paper>
          </Grid>

          {/* Card 4: Electric Vehicle Magnus Line */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ fontSize: '1.15rem', mb: 2 }}>
                EV Magnus Spares | In Stock
              </Typography>
              <Box
                component="img"
                src="/uploads/products/37bcbba8-bb13-48ff-857a-3d8b98ffa96c.jpg"
                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=600&fit=crop&q=80'; }}
                sx={{ width: '100%', height: 165, objectFit: 'contain', bgcolor: '#f8fafc', p: 1, borderRadius: 1.5, mb: 2 }}
              />
              <Typography variant="body2" fontWeight={700} color="#0f172a">
                Ampere EV Magnus OEM Rear Shock & Leg Assembly
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>
                Genuine factory shock dampers engineered for EV battery safety.
              </Typography>
              <Typography onClick={() => navigate('/shop?q=magnus')} sx={{ mt: 'auto', color: '#007185', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}>
                Shop EV spares
              </Typography>
            </Paper>
          </Grid>

        </Grid>
      </Container>

      {/* ── 3. Trust Strip ── */}
      <Container maxWidth="xl" sx={{ mt: 4, px: { xs: 2, md: 3 } }}>
        <Paper elevation={0} sx={{ p: 3, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
          <Grid container spacing={3}>
            {[
              { icon: <LocalShipping sx={{ color: '#0284c7', fontSize: 32 }} />, title: 'Free Express Delivery', desc: 'On all orders above ₹999 across 27,000+ pincodes' },
              { icon: <Verified sx={{ color: '#16a34a', fontSize: 32 }} />, title: '100% Genuine OEM Parts', desc: 'Direct from Gabriel India manufacturing plant' },
              { icon: <Security sx={{ color: '#7c3aed', fontSize: 32 }} />, title: 'Razorpay 256-bit Secure', desc: 'UPI, Credit/Debit cards, NetBanking & COD' },
              { icon: <Assignment sx={{ color: '#ea580c', fontSize: 32 }} />, title: 'B2B Wholesale Inquiries', desc: 'Direct sales rep support and volume tier discounts' }
            ].map((pillar, i) => (
              <Grid item xs={12} sm={6} md={3} key={i}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  {pillar.icon}
                  <Box>
                    <Typography variant="subtitle2" fontWeight={800} color="#0f172a">{pillar.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{pillar.desc}</Typography>
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Paper>
      </Container>

      {/* ── 4. Today's Featured Gabriel Products (Horizontal Scroller) ── */}
      <Container maxWidth="xl" sx={{ mt: 4, px: { xs: 2, md: 3 } }}>
        <Paper elevation={0} sx={{ p: 3, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Typography variant="h5" fontWeight={800} color="#0f172a">
                Today's Best Deals & Top Sellers
              </Typography>
              <Chip label="Limited Time Deals" size="small" sx={{ bgcolor: '#cc0c39', color: '#fff', fontWeight: 800, fontSize: '0.72rem' }} />
            </Box>
            <Button
              endIcon={<ArrowForward />}
              onClick={() => navigate('/shop')}
              sx={{ textTransform: 'none', fontWeight: 700, color: '#007185' }}
            >
              See all deals
            </Button>
          </Box>

          {loading ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={2.5}>
              {products.slice(0, 8).map((prod) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={prod.id}>
                  <StoreProductCard product={prod} onOpenEnquiry={handleEnquiry} />
                </Grid>
              ))}
            </Grid>
          )}
        </Paper>
      </Container>

      {/* ── 5. Quick Enquiry Modal ── */}
      <QuickEnquiryModal
        open={Boolean(selectedProductForEnquiry !== null)}
        onClose={() => setSelectedProductForEnquiry(null)}
        product={selectedProductForEnquiry}
        companyId={1}
      />

    </Box>
  );
}

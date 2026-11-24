import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box, Typography, Grid, Link, Divider, Stack, Chip
} from '@mui/material';
import {
  Security, KeyboardArrowUp, Language
} from '@mui/icons-material';
import { publicService } from '../services/api';
import { getBrandTheme } from '../utils/brandTheme';

export default function StoreFooter({ onOpenEnquiry }) {
  const navigate = useNavigate();
  const { branding } = useSelector((state) => state.company || {});
  const companyId = branding?.id || 1;
  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';
  const brand = getBrandTheme(primaryColor, secondaryColor);

  const [footerData, setFooterData] = useState(null);

  useEffect(() => {
    let isMounted = true;
    if (companyId) {
      publicService.getCmsFooter(companyId)
        .then((res) => {
          if (isMounted && res.data?.success && res.data.data) {
            setFooterData(res.data.data);
          }
        })
        .catch((err) => {
          console.error("Error loading dynamic footer:", err);
        });
    }
    return () => { isMounted = false; };
  }, [companyId]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const footer = footerData?.footer || {};
  const pages = footerData?.pages || [];

  // Group pages dynamically by footer_section and sort by sort_order
  const col1Pages = pages
    .filter(p => p.showInFooter && p.footerSection === 'col1')
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const col2Pages = pages
    .filter(p => p.showInFooter && p.footerSection === 'col2')
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const col3Pages = pages
    .filter(p => p.showInFooter && p.footerSection === 'col3')
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const col4Pages = pages
    .filter(p => p.showInFooter && p.footerSection === 'col4')
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  return (
    <Box component="footer" sx={{ width: '100%', mt: 'auto', bgcolor: brand.footerBg, color: '#ffffff' }}>
      
      {/* ── 1. Back to Top ── */}
      <Box
        onClick={scrollToTop}
        sx={{
          width: '100%',
          bgcolor: brand.footerTop,
          py: 1.8,
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'filter 0.2s',
          '&:hover': { filter: 'brightness(1.15)' }
        }}
      >
        <Typography variant="body2" sx={{ fontWeight: 600, color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
          <KeyboardArrowUp fontSize="small" /> Back to top
        </Typography>
      </Box>

      {/* ── 2. Four Dynamic Column Links (Full Length / Full Width) ── */}
      <Box sx={{ width: '100%', px: { xs: 3, sm: 6, md: 8, lg: 10, xl: 14 }, py: 6 }}>
        <Grid container spacing={{ xs: 4, sm: 4, md: 6, lg: 8 }} justifyContent="space-between">
          {/* Column 1: Get to Know Us */}
          <Grid item xs={12} sm={6} md={3} lg={2.6}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#ffffff', mb: 2, fontSize: '0.98rem', letterSpacing: 0.2 }}>
              {footer.col1Title || 'Get to Know Us'}
            </Typography>
            <Stack spacing={1.3}>
              {col1Pages.length > 0 ? (
                col1Pages.map(p => (
                  <Link 
                    key={p.id}
                    onClick={() => navigate(`/${p.slug}`)} 
                    sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', transition: 'color 0.2s', '&:hover': { textDecoration: 'underline', color: '#ffffff' } }}
                  >
                    {p.title}
                  </Link>
                ))
              ) : (
                <>
                  <Link onClick={() => navigate('/about-us')} sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                    About Gabriel India
                  </Link>
                  <Link onClick={() => navigate('/shop')} sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                    Manufacturing Facilities
                  </Link>
                </>
              )}
            </Stack>
          </Grid>

          {/* Column 2: Connect with Us */}
          <Grid item xs={12} sm={6} md={3} lg={2.6}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#ffffff', mb: 2, fontSize: '0.98rem', letterSpacing: 0.2 }}>
              {footer.col2Title || 'Connect with Us'}
            </Typography>
            <Stack spacing={1.3}>
              {col2Pages.map(p => (
                <Link 
                  key={p.id}
                  onClick={() => navigate(`/${p.slug}`)} 
                  sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', transition: 'color 0.2s', '&:hover': { textDecoration: 'underline', color: '#ffffff' } }}
                >
                  {p.title}
                </Link>
              ))}

              {/* Dynamic Social Links */}
              {footer.socialFacebook && (
                <Link href={footer.socialFacebook} target="_blank" rel="noopener noreferrer" sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                  Facebook
                </Link>
              )}
              {footer.socialTwitter && (
                <Link href={footer.socialTwitter} target="_blank" rel="noopener noreferrer" sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                  Twitter / X
                </Link>
              )}
              {footer.socialInstagram && (
                <Link href={footer.socialInstagram} target="_blank" rel="noopener noreferrer" sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                  Instagram
                </Link>
              )}
              {footer.socialLinkedIn && (
                <Link href={footer.socialLinkedIn} target="_blank" rel="noopener noreferrer" sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                  LinkedIn
                </Link>
              )}
              {!footer.socialFacebook && !footer.socialTwitter && col2Pages.length === 0 && (
                <Link onClick={() => navigate('/contact-us')} sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                  Contact Support
                </Link>
              )}
            </Stack>
          </Grid>

          {/* Column 3: Business & Fleet */}
          <Grid item xs={12} sm={6} md={3} lg={2.6}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#ffffff', mb: 2, fontSize: '0.98rem', letterSpacing: 0.2 }}>
              {footer.col3Title || 'Business & Fleet'}
            </Typography>
            <Stack spacing={1.3}>
              {col3Pages.length > 0 ? (
                col3Pages.map(p => (
                  <Link 
                    key={p.id}
                    onClick={() => navigate(`/${p.slug}`)} 
                    sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', transition: 'color 0.2s', '&:hover': { textDecoration: 'underline', color: '#ffffff' } }}
                  >
                    {p.title}
                  </Link>
                ))
              ) : null}
              <Link onClick={() => onOpenEnquiry && onOpenEnquiry()} sx={{ color: '#febd69', fontWeight: 700, fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}>
                Become a Gabriel Dealer
              </Link>
              <Link onClick={() => onOpenEnquiry && onOpenEnquiry()} sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                Request Bulk Quotation
              </Link>
            </Stack>
          </Grid>

          {/* Column 4: Policies & Help */}
          <Grid item xs={12} sm={6} md={3} lg={2.6}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#ffffff', mb: 2, fontSize: '0.98rem', letterSpacing: 0.2 }}>
              {footer.col4Title || 'Policies & Help'}
            </Typography>
            <Stack spacing={1.3}>
              {col4Pages.length > 0 ? (
                col4Pages.map(p => (
                  <Link 
                    key={p.id}
                    onClick={() => navigate(`/${p.slug}`)} 
                    sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', transition: 'color 0.2s', '&:hover': { textDecoration: 'underline', color: '#ffffff' } }}
                  >
                    {p.title}
                  </Link>
                ))
              ) : (
                <>
                  <Link onClick={() => navigate('/privacy-policy')} sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                    Privacy Policy
                  </Link>
                  <Link onClick={() => navigate('/terms-and-conditions')} sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                    Terms & Conditions
                  </Link>
                </>
              )}
              <Link onClick={() => navigate('/my-orders')} sx={{ color: '#cbd5e1', fontSize: '0.86rem', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', color: '#fff' } }}>
                Track Your Orders
              </Link>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 5, borderColor: brand.footerBorder }} />

        {/* Brand identity center */}
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, cursor: 'pointer' }} onClick={() => navigate('/')}>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#ffffff', letterSpacing: 0.5 }}>
              {branding?.websiteName || branding?.companyName || 'GABRIEL'}
            </Typography>
            <Typography variant="caption" sx={{ color: primaryColor, fontWeight: 700 }}>.in</Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip icon={<Language sx={{ color: '#fff !important', fontSize: 16 }} />} label="English - EN" size="small" variant="outlined" sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }} />
            <Chip label="🇮🇳 India" size="small" variant="outlined" sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }} />
          </Box>
        </Box>
      </Box>

      {/* ── 3. Bottom Legal & Payment Security Bar (Full Length) ── */}
      <Box sx={{ width: '100%', bgcolor: brand.footerBottom, py: 4, borderTop: `1px solid ${brand.footerBorder}`, px: { xs: 3, sm: 6, md: 8, lg: 10, xl: 14 } }}>
        <Box sx={{ width: '100%', textAlign: 'center' }}>
          {/* Payment gateway icons / badges */}
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: 'rgba(255,255,255,0.06)', px: 1.5, py: 0.5, borderRadius: 1, border: `1px solid ${brand.footerBorder}` }}>
              <Security sx={{ fontSize: 16, color: '#38bdf8' }} />
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#f8fafc' }}>
                Secured SSL & Trusted Gateways
              </Typography>
            </Box>
            {['UPI (Google Pay, PhonePe, Paytm)', 'Visa', 'Mastercard', 'RuPay', 'NetBanking', 'Cash on Delivery'].map((m) => (
              <Chip key={m} label={m} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.06)', color: '#cbd5e1', fontSize: '0.72rem', border: `1px solid ${brand.footerBorder}` }} />
            ))}
          </Box>

          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 0.8 }}>
            Conditions of Use & Sale · Privacy Notice · Interest-Based Ads · Verified OEM Quality
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b' }}>
            {footer.copyrightText || `© ${new Date().getFullYear()}, ${branding?.companyName || 'Gabriel India Automotive Limited'}. All Rights Reserved.`}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

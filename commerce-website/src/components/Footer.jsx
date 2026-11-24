import React from 'react';
import { useSelector } from 'react-redux';
import { Box, Container, Grid, Typography, Link, Divider, IconButton, Stack } from '@mui/material';
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin, Youtube } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';

const SocialIcon = ({ platform }) => {
  const p = (platform || '').toLowerCase();
  if (p === 'facebook') return <Facebook size={18} />;
  if (p === 'twitter') return <Twitter size={18} />;
  if (p === 'instagram') return <Instagram size={18} />;
  if (p === 'linkedin') return <Linkedin size={18} />;
  if (p === 'youtube') return <Youtube size={18} />;
  return null;
};

const Footer = () => {
  const { branding, config, socialLinks, menus, isCommerceEnabled } = useSelector((state) => state.company);

  // ── Build footer menu tree ──────────────────────────────────────────────
  const footerMenus = (menus || []).filter(m => (m.type || '').trim().toLowerCase() === 'footer');
  const rootFooterItems = footerMenus.filter(m => !m.parentId).sort((a, b) => (a.order || 0) - (b.order || 0));
  const getChildren = (parentId) => footerMenus.filter(m => m.parentId === parentId).sort((a, b) => (a.order || 0) - (b.order || 0));

  // Separate items that have children (become column sections) vs flat items
  const sectionItems = rootFooterItems.filter(m => getChildren(m.id).length > 0);
  const flatItems = rootFooterItems.filter(m => getChildren(m.id).length === 0);

  // Always show at least one "Quick Links" column with flat items
  // If there are sections, they each get their own column; flat items go into a default column

  // Calculate grid sizing based on how many sections exist
  const footerSections = [
    ...(flatItems.length > 0
      ? [{ id: '__flat__', label: 'Quick Links', links: flatItems }]
      : []),
    ...sectionItems.map(s => ({ id: s.id, label: s.label, url: s.url, links: getChildren(s.id) })),
  ];

  // If no footer menus at all, show fallback
  const hasSections = footerSections.length > 0;

  // How many grid columns for link sections
  const linkColCount = Math.min(footerSections.length, 4);
  const linkGridMd = linkColCount > 0 ? Math.floor(8 / linkColCount) : 4; // share space with contact

  return (
    <Box sx={{ bgcolor: '#0f172a', color: 'white', pt: 8, pb: 4 }}>
      <Container maxWidth="xl">
        <Grid container spacing={5}>

          {/* ── Brand Column ── */}
          <Grid item xs={12} md={4}>
            <Typography variant="h6" fontWeight={800} gutterBottom sx={{ color: '#a5b4fc' }}>
              {branding?.websiteName || branding?.companyName || 'Zyro Store'}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.55)', mb: 3, maxWidth: 300, lineHeight: 1.8 }}>
              {config?.webFooterText || 'Your one-stop destination for quality products and excellent service.'}
            </Typography>

            {/* Social Icons */}
            {socialLinks && socialLinks.length > 0 && (
              <Stack direction="row" spacing={1}>
                {socialLinks.map((link) => (
                  <IconButton
                    key={link.platform}
                    size="small"
                    component="a"
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{
                      color: 'rgba(255,255,255,0.5)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 1.5,
                      '&:hover': { color: '#a5b4fc', borderColor: '#a5b4fc', bgcolor: 'rgba(99,102,241,0.1)' },
                      transition: 'all 0.2s',
                    }}
                  >
                    <SocialIcon platform={link.platform} />
                  </IconButton>
                ))}
              </Stack>
            )}
          </Grid>

          {/* ── Dynamic Footer Menu Columns ── */}
          {hasSections && footerSections.map((section) => (
            <Grid key={section.id} item xs={6} md={2}>
              {/* Section heading — clickable if it has a URL */}
              {section.url ? (
                <Typography
                  component={RouterLink}
                  to={section.url}
                  variant="subtitle2"
                  fontWeight={800}
                  gutterBottom
                  sx={{ color: 'white', textDecoration: 'none', display: 'block', mb: 1.5, letterSpacing: 0.5, '&:hover': { color: '#a5b4fc' } }}
                >
                  {section.label}
                </Typography>
              ) : (
                <Typography variant="subtitle2" fontWeight={800} gutterBottom sx={{ color: 'white', mb: 1.5, letterSpacing: 0.5 }}>
                  {section.label}
                </Typography>
              )}

              <Stack spacing={1.2}>
                {section.links.map((link) => (
                  <Link
                    key={link.id}
                    component={RouterLink}
                    to={link.url}
                    target={link.newTab ? '_blank' : undefined}
                    underline="none"
                    variant="body2"
                    sx={{
                      color: 'rgba(255,255,255,0.55)',
                      transition: 'color 0.18s',
                      '&:hover': { color: '#a5b4fc' },
                      display: 'flex', alignItems: 'center', gap: 0.5,
                    }}
                  >
                    {link.label}
                  </Link>
                ))}
              </Stack>
            </Grid>
          ))}

          {/* ── Contact Info Column ── */}
          <Grid item xs={12} md={4 - (Math.min(footerSections.length, 2) > 0 ? 0 : 0)}>
            <Typography variant="subtitle2" fontWeight={800} gutterBottom sx={{ color: 'white', mb: 1.5, letterSpacing: 0.5 }}>
              Contact Info
            </Typography>
            <Stack spacing={2}>
              {branding?.contactAddress && (
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                  <MapPin size={16} style={{ color: '#a5b4fc', marginTop: 2, flexShrink: 0 }} />
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>{branding.contactAddress}</Typography>
                </Box>
              )}
              {branding?.contactPhone && (
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <Phone size={16} style={{ color: '#a5b4fc', flexShrink: 0 }} />
                  <Link href={`tel:${branding.contactPhone}`} underline="none" sx={{ color: 'rgba(255,255,255,0.55)', '&:hover': { color: '#a5b4fc' } }} variant="body2">
                    {branding.contactPhone}
                  </Link>
                </Box>
              )}
              {branding?.contactEmail && (
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <Mail size={16} style={{ color: '#a5b4fc', flexShrink: 0 }} />
                  <Link href={`mailto:${branding.contactEmail}`} underline="none" sx={{ color: 'rgba(255,255,255,0.55)', '&:hover': { color: '#a5b4fc' } }} variant="body2">
                    {branding.contactEmail}
                  </Link>
                </Box>
              )}
            </Stack>
          </Grid>

        </Grid>

        <Divider sx={{ my: 5, borderColor: 'rgba(255,255,255,0.1)' }} />

        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)' }}>
            {config?.webCopyrightText || `© ${new Date().getFullYear()} ${branding?.companyName}. All rights reserved.`}
          </Typography>
          {/* Footer flat quick links (inline) */}
          {flatItems.length > 0 && (
            <Stack direction="row" spacing={3} flexWrap="wrap" justifyContent="center">
              {flatItems.map(link => (
                <Link
                  key={link.id}
                  component={RouterLink}
                  to={link.url}
                  underline="none"
                  variant="caption"
                  sx={{ color: 'rgba(255,255,255,0.4)', '&:hover': { color: '#a5b4fc' }, transition: 'color 0.18s' }}
                >
                  {link.label}
                </Link>
              ))}
            </Stack>
          )}
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;

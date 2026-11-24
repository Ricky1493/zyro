import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Container, Typography, Box, CircularProgress, Breadcrumbs,
  Link, Grid, Paper, List, ListItem, ListItemButton, ListItemText,
  Divider, Button, Chip
} from '@mui/material';
import {
  Home, ChevronRight, ArrowBack, VerifiedUser, Security
} from '@mui/icons-material';
import { Helmet } from 'react-helmet-async';
import { publicService } from '../services/api';

const SECTION_TITLES = {
  col1: 'Get to Know Us',
  col2: 'Connect with Us',
  col3: 'Business & Fleet',
  col4: 'Policies & Help'
};

const CMSPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { branding, loading: companyLoading } = useSelector((state) => state.company || {});
  const companyId = branding?.id || 1;
  
  const [pageData, setPageData] = useState(null);
  const [sectionPages, setSectionPages] = useState([]);
  const [sectionTitle, setSectionTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const fetchPage = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // 1. Fetch current page
        const { data } = await publicService.getCmsPage(companyId, slug);
        if (isMounted && data?.success && data?.data) {
          const currentPage = data.data;
          setPageData(currentPage);

          // 2. Fetch all footer pages to populate related sidebar
          try {
            const footerRes = await publicService.getCmsFooter(companyId);
            if (isMounted && footerRes.data?.success && footerRes.data.data) {
              const allPages = footerRes.data.data.pages || [];
              const footerSettings = footerRes.data.data.footer || {};
              const section = currentPage.footerSection || 'col4';
              
              const title = footerSettings[`${section}Title`] || SECTION_TITLES[section] || 'Help & Information';
              setSectionTitle(title);

              const related = allPages
                .filter(p => p.showInFooter && p.footerSection === section)
                .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
              setSectionPages(related);
            }
          } catch (sidebarErr) {
            console.warn("Sidebar load error (non-fatal):", sidebarErr);
          }
        } else {
          if (isMounted) setError('Page not found');
        }
      } catch (err) {
        console.error("Error fetching CMS page:", err);
        if (isMounted) setError('Failed to load page content');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    if (slug) {
      fetchPage();
    }
    return () => { isMounted = false; };
  }, [slug, companyId]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh', bgcolor: '#f1f3f6' }}>
        <CircularProgress sx={{ color: '#febd69' }} />
      </Box>
    );
  }

  if (error || !pageData) {
    return (
      <Box sx={{ bgcolor: '#f1f3f6', minHeight: '60vh', py: 8 }}>
        <Container maxWidth="md">
          <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#1e293b', mb: 2 }}>
              Page Not Found
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 500, mx: 'auto' }}>
              The page <strong>/{slug}</strong> could not be found. It may have been moved, renamed, or is currently unpublished.
            </Typography>
            <Button
              variant="contained"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/')}
              sx={{ bgcolor: '#febd69', color: '#131921', fontWeight: 700, px: 3, py: 1.2, '&:hover': { bgcolor: '#f3a847' } }}
            >
              Return to Storefront
            </Button>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#f4f6f8', minHeight: '80vh', py: 4 }}>
      <Helmet>
        <title>{pageData.metaTitle || pageData.title} | {branding?.websiteName || branding?.companyName || 'Gabriel India'}</title>
        {pageData.metaDescription && <meta name="description" content={pageData.metaDescription} />}
      </Helmet>

      <Container maxWidth="lg">
        {/* Breadcrumb Navigation */}
        <Breadcrumbs separator={<ChevronRight fontSize="small" sx={{ color: '#94a3b8' }} />} sx={{ mb: 3 }}>
          <Link
            component={RouterLink}
            to="/"
            sx={{ display: 'flex', alignItems: 'center', color: '#64748b', textDecoration: 'none', fontSize: '0.88rem', '&:hover': { color: '#0f172a' } }}
          >
            <Home sx={{ mr: 0.5, fontSize: 18 }} /> Home
          </Link>
          {sectionTitle && (
            <Typography sx={{ color: '#64748b', fontSize: '0.88rem' }}>
              {sectionTitle}
            </Typography>
          )}
          <Typography sx={{ color: '#0f172a', fontWeight: 600, fontSize: '0.88rem' }}>
            {pageData.title}
          </Typography>
        </Breadcrumbs>

        <Grid container spacing={4}>
          {/* Main Article Content */}
          <Grid item xs={12} md={sectionPages.length > 1 ? 8 : 12}>
            <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', bgcolor: '#ffffff' }}>
              <Box sx={{ mb: 3, pb: 2, borderBottom: '1px solid #e2e8f0' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Chip 
                    label={sectionTitle || 'Official Document'} 
                    size="small" 
                    sx={{ bgcolor: '#e0f2fe', color: '#0369a1', fontWeight: 700, fontSize: '0.72rem' }} 
                  />
                  <Chip 
                    icon={<VerifiedUser sx={{ fontSize: '14px !important', color: '#059669 !important' }} />}
                    label="Official Gabriel OEM Spares" 
                    size="small" 
                    sx={{ bgcolor: '#ecfdf5', color: '#059669', fontWeight: 600, fontSize: '0.72rem' }} 
                  />
                </Box>
                <Typography variant="h4" component="h1" sx={{ fontWeight: 800, color: '#0f172a', mt: 1.5, letterSpacing: -0.5 }}>
                  {pageData.title}
                </Typography>
              </Box>

              {/* Dynamic HTML Content */}
              <Box 
                sx={{ 
                  color: '#334155',
                  lineHeight: 1.85,
                  fontSize: '0.98rem',
                  '& h2': { fontSize: '1.4rem', fontWeight: 700, color: '#0f172a', mt: 3, mb: 1.5 },
                  '& h3': { fontSize: '1.15rem', fontWeight: 700, color: '#1e293b', mt: 2.5, mb: 1 },
                  '& p': { mb: 2 },
                  '& ul, & ol': { pl: 3, mb: 2 },
                  '& li': { mb: 0.8 },
                  '& table': { width: '100%', borderCollapse: 'collapse', mb: 3 },
                  '& th, & td': { border: '1px solid #cbd5e1', p: 1.5, textAlign: 'left' },
                  '& th': { bgcolor: '#f8fafc', fontWeight: 700 },
                  '& blockquote': { borderLeft: '4px solid #febd69', pl: 2, my: 2, fontStyle: 'italic', color: '#475569' }
                }}
                dangerouslySetInnerHTML={{ __html: pageData.content }} 
              />
            </Paper>
          </Grid>

          {/* Related Section Pages Sidebar */}
          {sectionPages.length > 1 && (
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', bgcolor: '#ffffff', position: 'sticky', top: 20 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0f172a', mb: 2, pb: 1, borderBottom: '2px solid #febd69' }}>
                  {sectionTitle || 'Related Pages'}
                </Typography>

                <List disablePadding>
                  {sectionPages.map((item) => {
                    const isCurrent = item.slug === slug;
                    return (
                      <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
                        <ListItemButton
                          onClick={() => navigate(`/${item.slug}`)}
                          sx={{
                            borderRadius: 2,
                            bgcolor: isCurrent ? '#fef3c7' : 'transparent',
                            color: isCurrent ? '#b45309' : '#334155',
                            fontWeight: isCurrent ? 700 : 500,
                            py: 1,
                            px: 1.5,
                            '&:hover': { bgcolor: isCurrent ? '#fde68a' : '#f8fafc', color: '#0f172a' }
                          }}
                        >
                          <ListItemText 
                            primary={item.title} 
                            primaryTypographyProps={{ 
                              fontSize: '0.88rem', 
                              fontWeight: isCurrent ? 700 : 500 
                            }} 
                          />
                          {isCurrent && <ChevronRight fontSize="small" sx={{ color: '#b45309' }} />}
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>

                <Divider sx={{ my: 3 }} />

                {/* Need Help Box */}
                <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <Security sx={{ color: '#0284c7', fontSize: 28, mb: 1 }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a', mb: 0.5 }}>
                    Need Quick Assistance?
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 1.5 }}>
                    Our OEM automotive support team is available Mon-Sat, 9 AM - 6 PM.
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    fullWidth
                    onClick={() => navigate('/contact-us')}
                    sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
                  >
                    Contact Support
                  </Button>
                </Box>
              </Paper>
            </Grid>
          )}
        </Grid>
      </Container>
    </Box>
  );
};

export default CMSPage;

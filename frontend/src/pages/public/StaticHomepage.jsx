import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Container, Typography, Box, CircularProgress } from '@mui/material';
import api from '../../services/api';

export default function StaticHomepage() {
  const location = useLocation();
  const { slug } = useParams();
  const config = location.state?.config || {};
  
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const pageSlug = slug || 'home';

  useEffect(() => {
    const fetchPage = async () => {
      if (!config.companyId) {
        // If config is lost from state, we should ideally fetch it again or redirect
        setError('Configuration lost. Please refresh the page.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await api.get(`/public/cms/pages/${pageSlug}?companyId=${config.companyId}`);
        if (res.data?.success && res.data.data) {
          setPage(res.data.data);
          // Update document title
          if (res.data.data.metaTitle) {
            document.title = res.data.data.metaTitle;
          }
        } else {
          setError('Page not found');
        }
      } catch (err) {
        console.error("Failed to fetch page:", err);
        setError('Page not found');
      } finally {
        setLoading(false);
      }
    };

    fetchPage();
  }, [pageSlug, config.companyId]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !page) {
    return (
      <Container maxWidth="lg" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h4" color="error" gutterBottom>404</Typography>
        <Typography variant="h6">{error || 'Page not found'}</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6, minHeight: '60vh' }}>
      <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 'bold', mb: 4 }}>
        {page.title}
      </Typography>
      
      {/* Render raw HTML content from CMS */}
      <Box 
        className="cms-content"
        dangerouslySetInnerHTML={{ __html: page.content || '' }} 
        sx={{
          '& img': { maxWidth: '100%', height: 'auto', borderRadius: 1 },
          '& a': { color: 'primary.main', textDecoration: 'none' },
          '& h2': { mt: 4, mb: 2 },
          '& p': { mb: 2, fontSize: '1.1rem', lineHeight: 1.6 }
        }}
      />
    </Container>
  );
}

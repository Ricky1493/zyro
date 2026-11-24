import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Container, Typography, Box, CircularProgress, Grid, Card, CardMedia, CardContent, Button } from '@mui/material';
import api from '../../services/api';

export default function CommerceHomepage() {
  const location = useLocation();
  const config = location.state?.config || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      if (!config.companyId) {
        setLoading(false);
        return;
      }
      try {
        // Fetch full commerce config using the old endpoint
        const host = window.location.hostname;
        const companyCode = 'STAR001';
        const res = await api.get(`/public/company-config?host=${host}&companyCode=${companyCode}`);
        if (res.data?.success) {
          setData(res.data.data);
        }
      } catch (err) {
        console.error("Failed to load commerce config", err);
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, [config.companyId]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!data) {
    return (
      <Container maxWidth="lg" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h6">Failed to load commerce store. Please try again later.</Typography>
      </Container>
    );
  }

  return (
    <Box>
      {/* Banners */}
      {data.banners?.length > 0 && (
        <Box sx={{ width: '100%', height: '400px', backgroundImage: `url(${data.banners[0].imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center', display: 'flex', alignItems: 'center' }}>
          <Container maxWidth="lg">
            <Typography variant="h3" color="white" sx={{ fontWeight: 'bold', textShadow: '2px 2px 4px rgba(0,0,0,0.5)' }}>
              {data.banners[0].title}
            </Typography>
            <Typography variant="h5" color="white" sx={{ mt: 2, textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}>
              {data.banners[0].subtitle}
            </Typography>
            {data.banners[0].buttonText && (
              <Button variant="contained" size="large" sx={{ mt: 4 }} href={data.banners[0].buttonUrl}>
                {data.banners[0].buttonText}
              </Button>
            )}
          </Container>
        </Box>
      )}

      {/* Featured Products */}
      {data.featuredProducts?.length > 0 && (
        <Container maxWidth="lg" sx={{ py: 8 }}>
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', mb: 4, textAlign: 'center' }}>
            Featured Products
          </Typography>
          <Grid container spacing={4}>
            {data.featuredProducts.map((product) => (
              <Grid item key={product.id} xs={12} sm={6} md={3}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', transition: '0.3s', '&:hover': { transform: 'translateY(-5px)', boxShadow: 6 } }}>
                  <CardMedia
                    component="img"
                    height="200"
                    image={product.primaryImageUrl || 'https://via.placeholder.com/200'}
                    alt={product.productName}
                    sx={{ objectFit: 'contain', p: 2 }}
                  />
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography gutterBottom variant="h6" component="h2" sx={{ fontWeight: 'bold', fontSize: '1rem' }}>
                      {product.productName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      SKU: {product.sku}
                    </Typography>
                    <Typography variant="h6" color="primary.main" sx={{ fontWeight: 'bold' }}>
                      ${product.sellingPrice}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      )}

      {/* Homepage Sections */}
      {data.homepageSections?.map((section, index) => (
        <Box key={index} sx={{ py: 8, bgcolor: index % 2 !== 0 ? 'grey.50' : 'background.paper' }}>
          <Container maxWidth="lg">
            {section.title && (
              <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', mb: 2 }}>
                {section.title}
              </Typography>
            )}
            {section.subtitle && (
              <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
                {section.subtitle}
              </Typography>
            )}
            {section.content && (
              <Box dangerouslySetInnerHTML={{ __html: section.content }} />
            )}
          </Container>
        </Box>
      ))}
    </Box>
  );
}

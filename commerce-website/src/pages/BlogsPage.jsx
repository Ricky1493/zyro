import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const BlogsPage = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 8 }}>
      <Typography variant="h3" fontWeight={800} gutterBottom>
        Our Blogs
      </Typography>
      <Typography color="text.secondary">
        Stay updated with the latest trends and maintenance tips in the automotive industry.
      </Typography>
      <Box sx={{ mt: 10, textAlign: 'center' }}>
         <Typography variant="h6">Blog feed integration coming soon!</Typography>
      </Box>
    </Container>
  );
};

export default BlogsPage;

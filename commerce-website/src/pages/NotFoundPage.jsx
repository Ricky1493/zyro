import React from 'react';
import { Container, Typography, Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <Container sx={{ py: 20, textAlign: 'center' }}>
      <Typography variant="h1" fontWeight={900} color="primary" gutterBottom>
        404
      </Typography>
      <Typography variant="h4" gutterBottom>
        Oops! Page not found.
      </Typography>
      <Typography color="text.secondary" paragraph>
        The page you are looking for might have been removed or is temporarily unavailable.
      </Typography>
      <Button component={RouterLink} to="/" variant="contained" size="large" sx={{ mt: 4 }}>
        Back to Home
      </Button>
    </Container>
  );
};

export default NotFoundPage;

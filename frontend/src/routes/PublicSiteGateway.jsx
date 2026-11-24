import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircularProgress, Box, Typography } from '@mui/material';
import api from '../services/api'; // Or create a publicApiService if needed

export default function PublicSiteGateway() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        // Determine host or use company code parameter (defaulting to ZYRODEMO / Gabriel India)
        const host = window.location.hostname;
        const urlParams = new URLSearchParams(window.location.search);
        const companyCode = urlParams.get('company') || 'ZYRODEMO';
        
        const res = await api.get(`/public/init?host=${host}&companyCode=${companyCode}`);
        
        if (res.data?.success && res.data.data) {
          const config = res.data.data;
          
          // Store config in Redux or Context if needed, but for now we just route.
          // Rule A: Neither Commerce nor Static is enabled -> CRM Only -> Admin Login
          if (!config.isCommerceEnabled && !config.isStaticWebsiteEnabled) {
            navigate('/ca/login', { replace: true });
          } 
          // Rule B: Only Static Website Enabled -> Static Homepage
          else if (!config.isCommerceEnabled && config.isStaticWebsiteEnabled) {
            navigate('/page/home', { replace: true, state: { config } });
          }
          // Rule C: Commerce Enabled -> Commerce Homepage
          else if (config.isCommerceEnabled) {
            navigate('/home', { replace: true, state: { config } });
          }
        } else {
          setError('Company not found');
        }
      } catch (err) {
        console.error("Failed to load public config:", err);
        // Fallback to CA Login if something goes wrong
        navigate('/ca/login', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, [navigate]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column' }}>
        <Typography variant="h5" color="error">{error}</Typography>
        <Typography variant="body1">Please verify the URL.</Typography>
      </Box>
    );
  }

  return null;
}

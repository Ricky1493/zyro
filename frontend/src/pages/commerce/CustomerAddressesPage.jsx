import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Autocomplete, Box, Paper, TextField, Typography, Button, alpha } from '@mui/material';
import { ArrowBack, LocationOn } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { fetchCustomers } from '../../redux/slices/commerceCustomerSlice';
import CustomerAddressesTab from '../../components/commerce/CustomerAddressesTab';

export default function CustomerAddressesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const companyId = useSelector(state => state.caAuth.user?.companyId);
  const { customers, loading } = useSelector(state => state.commerceCustomer);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    if (companyId) {
      dispatch(fetchCustomers({ companyId, params: { page: 1, pageSize: 1000 } }));
    }
  }, [dispatch, companyId]);

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh', pb: 4 }}>
      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #1a237e 0%, #283593 60%, #3949ab 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 6,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/commerce/customers')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Network
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              Customer Address Book
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              Manage billing and shipping locations for your B2B customers.
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Content Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1, boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <LocationOn sx={{ color: '#3949ab' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>Select a Customer</Typography>
          </Box>
          <Autocomplete
            options={customers}
            loading={loading}
            value={selectedCustomer}
            onChange={(_, value) => setSelectedCustomer(value)}
            getOptionLabel={option => `${option.customerName} (${option.customerCode || option.mobile})`}
            renderInput={params => <TextField {...params} size="small" placeholder="Search by name, code, or mobile..." />}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
          />
        </Paper>

        {selectedCustomer && (
          <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ p: 3, bgcolor: 'white' }}>
              <CustomerAddressesTab companyId={companyId} customerId={selectedCustomer.id} />
            </Box>
          </Paper>
        )}
      </Box>
    </Box>
  );
}

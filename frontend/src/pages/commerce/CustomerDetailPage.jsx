import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCustomerDetails } from '../../redux/slices/commerceCustomerSlice';
import { Box, Typography, Paper, Grid, Divider, Button, Chip } from '@mui/material';
import { ArrowBack, Edit, Person, LocationOn } from '@mui/icons-material';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;
  const currentCompany = companyId ? { id: companyId } : null;
  const { customerDetail, customerDetailLoading } = useSelector(state => state.commerceCustomer);

  useEffect(() => {
    if (currentCompany?.id && id) {
      dispatch(fetchCustomerDetails({ companyId: currentCompany.id, id }));
    }
  }, [dispatch, companyId, id]);

  if (customerDetailLoading) return <Box p={3}>Loading...</Box>;
  if (!customerDetail?.customer) return <Box p={3}>Customer not found</Box>;

  const { customer, addresses } = customerDetail;

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/commerce/customers')}>Back</Button>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Customer Details</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Edit />} onClick={() => navigate(`/ca/commerce/customers/${id}/edit`)}>
          Edit Customer
        </Button>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Person sx={{ fontSize: 40, color: 'primary.main' }} />
              <Box>
                <Typography variant="h6">{customer.customerName}</Typography>
                <Typography variant="body2" color="text.secondary">{customer.customerCode}</Typography>
              </Box>
            </Box>
            <Chip 
              label={customer.status} 
              color={customer.status === 'Active' ? 'success' : 'default'} 
              size="small" 
              sx={{ mb: 3 }} 
            />
            
            <Divider sx={{ mb: 2 }} />
            
            <Typography variant="subtitle2" color="text.secondary">Contact Info</Typography>
            <Typography variant="body1"><b>Mobile:</b> {customer.mobile}</Typography>
            {customer.alternateMobile && <Typography variant="body1"><b>Alt Mobile:</b> {customer.alternateMobile}</Typography>}
            <Typography variant="body1"><b>Email:</b> {customer.email || 'N/A'}</Typography>
            <Typography variant="body1"><b>Contact Person:</b> {customer.contactPerson || 'N/A'}</Typography>
            
            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" color="text.secondary">Business Info</Typography>
            <Typography variant="body1"><b>Company:</b> {customer.companyName || 'N/A'}</Typography>
            <Typography variant="body1"><b>GST:</b> {customer.gstNumber || 'N/A'}</Typography>
            <Typography variant="body1"><b>PAN:</b> {customer.panNumber || 'N/A'}</Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocationOn /> Addresses ({addresses?.length || 0})
              </Typography>
              <Button size="small" variant="outlined" startIcon={<Add />} onClick={() => alert('Add Address Modal to be implemented')}>
                Add Address
              </Button>
            </Box>
            <Divider sx={{ mb: 2 }} />
            
            {addresses?.length === 0 ? (
              <Typography color="text.secondary">No addresses found.</Typography>
            ) : (
              <Grid container spacing={2}>
                {addresses?.map(addr => (
                  <Grid item xs={12} md={6} key={addr.id}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Box display="flex" justifyContent="space-between" mb={1}>
                        <Typography variant="subtitle1" fontWeight="bold">{addr.addressType}</Typography>
                        <Box>
                          {addr.isDefaultBilling && <Chip label="Billing" size="small" color="primary" sx={{ mr: 1, fontSize: '10px' }} />}
                          {addr.isDefaultShipping && <Chip label="Shipping" size="small" color="secondary" sx={{ fontSize: '10px' }} />}
                        </Box>
                      </Box>
                      <Typography variant="body2">{addr.addressLine1}</Typography>
                      {addr.addressLine2 && <Typography variant="body2">{addr.addressLine2}</Typography>}
                      <Typography variant="body2">{addr.city}, {addr.state} {addr.pincode}</Typography>
                      <Typography variant="body2" sx={{ mt: 1 }}><b>Contact:</b> {addr.contactPerson} ({addr.mobile})</Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

// Temporary Add icon definition for missing import
function Add(props) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M19 13H13V19H11V13H5V11H11V5H13V11H19V13Z" fill="currentColor" />
    </svg>
  );
}

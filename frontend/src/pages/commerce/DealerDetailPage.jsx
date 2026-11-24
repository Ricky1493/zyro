import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDealerDetails } from '../../redux/slices/commerceDealerSlice';
import { Box, Typography, Paper, Grid, Divider, Button, Chip } from '@mui/material';
import { ArrowBack, Edit, Store, LocationOn, AttachMoney } from '@mui/icons-material';

export default function DealerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;
  const currentCompany = companyId ? { id: companyId } : null;
  const { dealerDetail, dealerDetailLoading } = useSelector(state => state.commerceDealer);

  useEffect(() => {
    if (currentCompany?.id && id) {
      dispatch(fetchDealerDetails({ companyId: currentCompany.id, id }));
    }
  }, [dispatch, companyId, id]);

  if (dealerDetailLoading) return <Box p={3}>Loading...</Box>;
  if (!dealerDetail?.dealer) return <Box p={3}>Dealer not found</Box>;

  const { dealer, addresses, credit } = dealerDetail;

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/commerce/dealers')}>Back</Button>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Dealer Details</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Edit />} onClick={() => navigate(`/ca/commerce/dealers/${id}/edit`)}>
          Edit Dealer
        </Button>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Store sx={{ fontSize: 40, color: 'primary.main' }} />
              <Box>
                <Typography variant="h6">{dealer.dealerName}</Typography>
                <Typography variant="body2" color="text.secondary">{dealer.dealerCode}</Typography>
              </Box>
            </Box>
            <Chip 
              label={dealer.status} 
              color={dealer.status === 'Active' ? 'success' : 'default'} 
              size="small" 
              sx={{ mb: 3 }} 
            />
            
            <Divider sx={{ mb: 2 }} />
            
            <Typography variant="subtitle2" color="text.secondary">Contact Info</Typography>
            <Typography variant="body1"><b>Mobile:</b> {dealer.mobile}</Typography>
            {dealer.alternateMobile && <Typography variant="body1"><b>Alt Mobile:</b> {dealer.alternateMobile}</Typography>}
            <Typography variant="body1"><b>Email:</b> {dealer.email || 'N/A'}</Typography>
            <Typography variant="body1"><b>Contact Person:</b> {dealer.contactPerson || 'N/A'}</Typography>
            
            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" color="text.secondary">Business Info</Typography>
            <Typography variant="body1"><b>Payment Terms:</b> {dealer.paymentTerms || 'N/A'}</Typography>
            <Typography variant="body1"><b>GST:</b> {dealer.gstNumber || 'N/A'}</Typography>
            <Typography variant="body1"><b>PAN:</b> {dealer.panNumber || 'N/A'}</Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} md={8}>
          {credit && (
            <Paper sx={{ p: 3, mb: 3, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <AttachMoney /> Credit Information
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={4}>
                  <Typography variant="subtitle2">Credit Limit</Typography>
                  <Typography variant="h5">₹{credit.creditLimit}</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="subtitle2">Outstanding</Typography>
                  <Typography variant="h5">₹{credit.outstandingAmount}</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="subtitle2">Available Credit</Typography>
                  <Typography variant="h5">₹{credit.availableCredit}</Typography>
                </Grid>
              </Grid>
            </Paper>
          )}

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
        
        {/* Visit History Section (Phase 6 Integration) */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Visit History</Typography>
              <Button size="small" variant="text" onClick={() => navigate(`/ca/field-sales/visits?dealerId=${id}`)}>View All</Button>
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="body2" color="textSecondary">
              Visits related to this dealer can be managed in the Field Sales module. 
              Click "View All" to see the full visit history and outcomes for this dealer.
            </Typography>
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

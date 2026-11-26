import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Card, Tabs, Tab, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Stack, Chip, TextField,
  InputAdornment, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Grid, CircularProgress, Tooltip, Pagination, Divider
} from '@mui/material';
import {
  Add, Search, Refresh, Edit, MenuBook, Close, Person,
  Business, Phone, Email, LocationOn
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';

export default function BillingPartiesPage() {
  const { user } = useSelector(s => s.caAuth || {});
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  const [tab, setTab] = useState(0); // 0: Customers, 1: Suppliers
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [totalCount, setTotalCount] = useState(0);

  // List data
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Party Form Modal state
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    mobile: '',
    email: '',
    gstin: '',
    pan: '',
    address: '',
    city: '',
    stateCode: '27',
    creditLimit: 25000,
    creditDays: 15,
    openingBalance: 0,
    bankName: '',
    accountNo: '',
    ifsc: ''
  });
  const [saving, setSaving] = useState(false);

  // Statement / Ledger Modal state
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerParty, setLedgerParty] = useState(null);
  const [ledgerItems, setLedgerItems] = useState([]);

  useEffect(() => {
    loadParties();
  }, [companyId, tab, page]);

  const loadParties = async () => {
    try {
      setLoading(true);
      if (tab === 0) {
        const res = await billingService.getCustomers(companyId, { search: searchTerm, page, pageSize });
        const data = res.data?.data || {};
        setCustomers(data.items || []);
        setTotalCount(data.totalCount || 0);
      } else {
        const res = await billingService.getSuppliers(companyId, { search: searchTerm, page, pageSize });
        const data = res.data?.data || {};
        setSuppliers(data.items || []);
        setTotalCount(data.totalCount || 0);
      }
    } catch (err) {
      toast.error('Failed to load parties');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPartyModal = (party = null) => {
    setEditingParty(party);
    if (party) {
      setFormData({
        name: tab === 0 ? party.customerName : party.supplierName,
        contactPerson: party.contactPerson || '',
        mobile: party.mobile || '',
        email: party.email || '',
        gstin: party.gstin || '',
        pan: party.pan || '',
        address: tab === 0 ? party.billingAddress : party.address,
        city: party.city || '',
        stateCode: party.stateCode || '27',
        creditLimit: party.creditLimit || 25000,
        creditDays: party.creditDays || party.paymentTermsDays || 15,
        openingBalance: party.openingBalance || 0,
        bankName: party.bankName || '',
        accountNo: party.accountNo || '',
        ifsc: party.ifsc || ''
      });
    } else {
      setFormData({
        name: '',
        contactPerson: '',
        mobile: '',
        email: '',
        gstin: '',
        pan: '',
        address: '',
        city: '',
        stateCode: '27',
        creditLimit: 25000,
        creditDays: 15,
        openingBalance: 0,
        bankName: '',
        accountNo: '',
        ifsc: ''
      });
    }
    setPartyModalOpen(true);
  };

  const handleSaveParty = async () => {
    if (!formData.name.trim() || !formData.mobile.trim()) {
      toast.error('Party name and mobile number are required');
      return;
    }

    try {
      setSaving(true);
      if (tab === 0) {
        // Customer
        const payload = {
          id: editingParty?.id || 0,
          customerName: formData.name,
          customerType: 'Retail',
          mobile: formData.mobile,
          email: formData.email,
          gstin: formData.gstin,
          pan: formData.pan,
          billingAddress: formData.address,
          shippingAddress: formData.address,
          city: formData.city,
          stateCode: formData.stateCode,
          creditLimit: parseFloat(formData.creditLimit) || 0,
          creditDays: parseInt(formData.creditDays) || 15,
          openingBalance: parseFloat(formData.openingBalance) || 0
        };
        await billingService.saveCustomer(companyId, payload);
        toast.success(editingParty ? 'Customer updated' : 'Customer created');
      } else {
        // Supplier
        const payload = {
          id: editingParty?.id || 0,
          supplierName: formData.name,
          contactPerson: formData.contactPerson,
          mobile: formData.mobile,
          email: formData.email,
          gstin: formData.gstin,
          pan: formData.pan,
          address: formData.address,
          city: formData.city,
          stateCode: formData.stateCode,
          bankName: formData.bankName,
          accountNo: formData.accountNo,
          ifsc: formData.ifsc,
          paymentTermsDays: parseInt(formData.creditDays) || 15,
          openingBalance: parseFloat(formData.openingBalance) || 0
        };
        await billingService.saveSupplier(companyId, payload);
        toast.success(editingParty ? 'Supplier updated' : 'Supplier created');
      }
      setPartyModalOpen(false);
      loadParties();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save party');
    } finally {
      setSaving(false);
    }
  };

  // Open Statement / Ledger Modal
  const handleOpenLedger = async (party) => {
    setLedgerParty(party);
    setLedgerModalOpen(true);
    try {
      setLedgerLoading(true);
      const res = await billingService.getPartyLedger(companyId, {
        partyType: tab === 0 ? 'Customer' : 'Supplier',
        partyId: party.id
      });
      setLedgerItems(res.data?.data || []);
    } catch (err) {
      toast.error('Failed to load ledger transactions');
    } finally {
      setLedgerLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      <DashboardHeader
        title="Parties Directory"
        subtitle="Manage billing customers, suppliers, credit limits, outstanding balances and GSTINs"
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadParties}>
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenPartyModal()}
              sx={{ fontWeight: 700 }}
            >
              {tab === 0 ? 'Add Customer' : 'Add Supplier'}
            </Button>
          </Stack>
        }
      />

      {/* Tabs & Search Card */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={7}>
            <Tabs
              value={tab}
              onChange={(_, v) => { setTab(v); setPage(1); }}
              textColor="primary"
              indicatorColor="primary"
            >
              <Tab icon={<Person />} iconPosition="start" label="Customers (Debtors)" sx={{ fontWeight: 700 }} />
              <Tab icon={<Business />} iconPosition="start" label="Suppliers / Vendors (Creditors)" sx={{ fontWeight: 700 }} />
            </Tabs>
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              size="small"
              placeholder={`Search ${tab === 0 ? 'customers' : 'suppliers'} by name, mobile, GSTIN...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadParties(); }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search color="action" />
                  </InputAdornment>
                )
              }}
            />
          </Grid>
        </Grid>
      </Card>

      {/* Parties Table */}
      <Card sx={{ borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Party Name</TableCell>
                <TableCell>Phone / Mobile</TableCell>
                <TableCell>GSTIN / PAN</TableCell>
                <TableCell>City / State</TableCell>
                <TableCell align="right">{tab === 0 ? 'Credit Limit (₹)' : 'Pay Terms (Days)'}</TableCell>
                <TableCell align="right">Current Balance (₹)</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} />
                  </TableCell>
                </TableRow>
              ) : (tab === 0 ? customers : suppliers).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                    <Typography variant="body1" fontWeight={600} color="text.secondary">
                      No {tab === 0 ? 'customers' : 'suppliers'} found
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Click the '+ Add' button above to register a new party.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                (tab === 0 ? customers : suppliers).map((p) => {
                  const partyName = tab === 0 ? p.customerName : p.supplierName;
                  const partyCode = tab === 0 ? p.customerCode : p.supplierCode;
                  const balance = p.currentBalance || 0;
                  return (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Chip label={partyCode || `#${p.id}`} size="small" sx={{ fontWeight: 700, height: 22 }} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {partyName}
                        </Typography>
                        {p.contactPerson && (
                          <Typography variant="caption" color="text.secondary">
                            Contact: {p.contactPerson}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{p.mobile || '-'}</Typography>
                        {p.email && <Typography variant="caption" color="text.secondary">{p.email}</Typography>}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {p.gstin || '-'}
                        </Typography>
                        {p.pan && <Typography variant="caption" color="text.secondary">PAN: {p.pan}</Typography>}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{p.city || '-'}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        {tab === 0 ? `₹${(p.creditLimit || 0).toLocaleString('en-IN')}` : `${p.paymentTermsDays || 15} days`}
                      </TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          fontWeight={800}
                          color={balance > 0 ? 'error.main' : 'success.main'}
                        >
                          ₹{balance.toLocaleString('en-IN')}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          <Tooltip title="View Transaction Ledger Statement">
                            <IconButton size="small" color="secondary" onClick={() => handleOpenLedger(p)}>
                              <MenuBook fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit Party">
                            <IconButton size="small" color="primary" onClick={() => handleOpenPartyModal(p)}>
                              <Edit fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {totalCount > pageSize && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #e2e8f0' }}>
            <Pagination
              count={Math.ceil(totalCount / pageSize)}
              page={page}
              onChange={(_, p) => setPage(p)}
              color="primary"
            />
          </Box>
        )}
      </Card>

      {/* ── ADD / EDIT PARTY MODAL ────────────────────────────────────────── */}
      <Dialog
        open={partyModalOpen}
        onClose={() => setPartyModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{editingParty ? 'Edit' : 'Add'} {tab === 0 ? 'Customer' : 'Supplier'}</span>
          <IconButton onClick={() => setPartyModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                size="small"
                label={tab === 0 ? 'Customer / Company Name *' : 'Supplier / Vendor Name *'}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </Grid>
            {tab === 1 && (
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Contact Person Name"
                  value={formData.contactPerson}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                />
              </Grid>
            )}
            <Grid item xs={12} sm={6} md={tab === 0 ? 6 : 4}>
              <TextField
                fullWidth
                size="small"
                label="Mobile Phone *"
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={tab === 0 ? 6 : 4}>
              <TextField
                fullWidth
                size="small"
                label="Email Address"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={tab === 0 ? 6 : 4}>
              <TextField
                fullWidth
                size="small"
                label="GSTIN (15 Digits)"
                value={formData.gstin}
                onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                size="small"
                label="PAN Card Number"
                value={formData.pan}
                onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                size="small"
                label="City"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label={tab === 0 ? 'Credit Limit (₹)' : 'Payment Terms (Days)'}
                value={tab === 0 ? formData.creditLimit : formData.creditDays}
                onChange={(e) => setFormData({
                  ...formData,
                  [tab === 0 ? 'creditLimit' : 'creditDays']: e.target.value
                })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Complete Street Address"
                multiline
                rows={2}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </Grid>
            {tab === 1 && (
              <>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Bank Name"
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Account Number"
                    value={formData.accountNo}
                    onChange={(e) => setFormData({ ...formData, accountNo: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="IFSC Code"
                    value={formData.ifsc}
                    onChange={(e) => setFormData({ ...formData, ifsc: e.target.value.toUpperCase() })}
                  />
                </Grid>
              </>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setPartyModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveParty}
            disabled={saving}
            sx={{ fontWeight: 700, px: 3 }}
          >
            {saving ? <CircularProgress size={22} color="inherit" /> : 'Save Party'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── PARTY TRANSACTION LEDGER STATEMENT MODAL ──────────────────────── */}
      <Dialog
        open={ledgerModalOpen}
        onClose={() => setLedgerModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1, borderBottom: '1px solid #e2e8f0' }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>
              Party Statement of Account
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {ledgerParty ? (tab === 0 ? ledgerParty.customerName : ledgerParty.supplierName) : ''} • Balance: ₹{ledgerParty?.currentBalance || 0}
            </Typography>
          </Box>
          <IconButton onClick={() => setLedgerModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {ledgerLoading ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <CircularProgress size={30} />
            </Box>
          ) : ledgerItems.length === 0 ? (
            <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 6 }}>
              No transactions recorded for this party yet.
            </Typography>
          ) : (
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 1 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Ref #</TableCell>
                    <TableCell>Particulars</TableCell>
                    <TableCell align="right">Debit (₹)</TableCell>
                    <TableCell align="right">Credit (₹)</TableCell>
                    <TableCell align="right">Due (₹)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ledgerItems.map((tx, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{new Date(tx.txnDate).toLocaleDateString()}</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>{tx.refNo}</TableCell>
                      <TableCell>{tx.particulars}</TableCell>
                      <TableCell align="right">{tx.debitAmount > 0 ? `₹${tx.debitAmount.toFixed(2)}` : '-'}</TableCell>
                      <TableCell align="right">{tx.creditAmount > 0 ? `₹${tx.creditAmount.toFixed(2)}` : '-'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: tx.dueAmount > 0 ? 'error.main' : 'success.main' }}>
                        ₹{tx.dueAmount.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

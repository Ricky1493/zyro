import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Grid, MenuItem, Box, Typography,
  IconButton, CircularProgress, Alert, InputAdornment, Tooltip
} from '@mui/material';
import {
  Close as CloseIcon,
  Store as StoreIcon,
  MyLocation as GpsIcon,
  CheckCircle as SuccessIcon
} from '@mui/icons-material';
import { crmService } from '../../../services/crmServices';
import { fieldSalesService } from '../../../services/fieldSalesServices';

const CUSTOMER_TYPES = [
  'Retailer',
  'Wholesaler',
  'Distributor',
  'Direct Client',
  'Mechanic / Garage',
  'Dealer Outlet',
  'Key Account',
  'Other'
];

export default function VisitCustomerModal({ open, onClose, onSubmit, editingCustomer, companyId, currentUser }) {
  const [formData, setFormData] = useState({
    customerCode: '',
    customerName: '',
    shopOrCompanyName: '',
    customerType: 'Retailer',
    mobile: '',
    alternateMobile: '',
    email: '',
    address: '',
    landmark: '',
    stateId: '',
    cityId: '',
    pincode: '',
    latitude: '',
    longitude: '',
    routeId: '',
    assignedEmployeeId: '',
    status: 'Active',
    gstNumber: '',
    creditLimit: '',
    notes: '',
  });

  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsSuccess, setGpsSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && companyId) {
      loadDropdowns();
    }
  }, [open, companyId]);

  useEffect(() => {
    if (editingCustomer) {
      setFormData({
        customerCode: editingCustomer.customerCode || '',
        customerName: editingCustomer.customerName || '',
        shopOrCompanyName: editingCustomer.shopOrCompanyName || '',
        customerType: editingCustomer.customerType || 'Retailer',
        mobile: editingCustomer.mobile || '',
        alternateMobile: editingCustomer.alternateMobile || '',
        email: editingCustomer.email || '',
        address: editingCustomer.address || '',
        landmark: editingCustomer.landmark || '',
        stateId: editingCustomer.stateId || '',
        cityId: editingCustomer.cityId || '',
        pincode: editingCustomer.pincode || '',
        latitude: editingCustomer.latitude !== null && editingCustomer.latitude !== undefined ? editingCustomer.latitude : '',
        longitude: editingCustomer.longitude !== null && editingCustomer.longitude !== undefined ? editingCustomer.longitude : '',
        routeId: editingCustomer.routeId || '',
        assignedEmployeeId: editingCustomer.assignedEmployeeId || '',
        status: editingCustomer.status || 'Active',
        gstNumber: editingCustomer.gstNumber || '',
        creditLimit: editingCustomer.creditLimit !== null && editingCustomer.creditLimit !== undefined ? editingCustomer.creditLimit : '',
        notes: editingCustomer.notes || '',
      });
      if (editingCustomer.stateId) {
        loadCities(editingCustomer.stateId);
      }
    } else {
      setFormData({
        customerCode: '',
        customerName: '',
        shopOrCompanyName: '',
        customerType: 'Retailer',
        mobile: '',
        alternateMobile: '',
        email: '',
        address: '',
        landmark: '',
        stateId: '',
        cityId: '',
        pincode: '',
        latitude: '',
        longitude: '',
        routeId: '',
        assignedEmployeeId: currentUser?.id || '',
        status: 'Active',
        gstNumber: '',
        creditLimit: '',
        notes: '',
      });
      setCities([]);
    }
    setGpsSuccess(false);
    setError('');
  }, [editingCustomer, open, currentUser]);

  const loadDropdowns = async () => {
    try {
      const [stateRes, routeRes, empRes] = await Promise.allSettled([
        crmService.getStates(companyId),
        fieldSalesService.getRoutes(companyId, { page: 1, pageSize: 200, status: 'Active' }),
        fieldSalesService.getTeamEmployees(companyId),
      ]);

      if (stateRes.status === 'fulfilled') {
        setStates(stateRes.value.data?.data || []);
      }
      if (routeRes.status === 'fulfilled') {
        setRoutes(routeRes.value.data?.data?.items || []);
      }
      if (empRes.status === 'fulfilled') {
        setEmployees(empRes.value.data?.data || []);
      }
    } catch {
      // ignore
    }
  };

  const loadCities = async (stateId) => {
    if (!stateId) {
      setCities([]);
      return;
    }
    try {
      const res = await crmService.getCities(companyId, stateId);
      setCities(res.data?.data || []);
    } catch {
      setCities([]);
    }
  };

  const handleStateChange = (e) => {
    const val = e.target.value;
    setFormData((prev) => ({ ...prev, stateId: val, cityId: '' }));
    loadCities(val);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const captureGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(7),
          longitude: pos.coords.longitude.toFixed(7),
        }));
        setGpsLoading(false);
        setGpsSuccess(true);
      },
      (err) => {
        setGpsLoading(false);
        setError(`GPS Capture Error: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.customerName.trim()) {
      setError('Contact Person / Customer Name is required.');
      return;
    }
    if (!formData.mobile.trim()) {
      setError('Mobile Number is required.');
      return;
    }
    if (!formData.address.trim()) {
      setError('Address is required.');
      return;
    }

    setLoading(true);
    setError('');

    const payload = {
      customerCode: formData.customerCode.trim() || 'AUTO',
      customerName: formData.customerName.trim(),
      shopOrCompanyName: formData.shopOrCompanyName.trim() || null,
      customerType: formData.customerType,
      mobile: formData.mobile.trim(),
      alternateMobile: formData.alternateMobile.trim() || null,
      email: formData.email.trim() || null,
      address: formData.address.trim(),
      landmark: formData.landmark.trim() || null,
      stateId: formData.stateId ? parseInt(formData.stateId) : null,
      cityId: formData.cityId ? parseInt(formData.cityId) : null,
      pincode: formData.pincode.trim() || null,
      latitude: formData.latitude ? parseFloat(formData.latitude) : null,
      longitude: formData.longitude ? parseFloat(formData.longitude) : null,
      routeId: formData.routeId ? parseInt(formData.routeId) : null,
      assignedEmployeeId: formData.assignedEmployeeId ? parseInt(formData.assignedEmployeeId) : null,
      status: formData.status,
      gstNumber: formData.gstNumber.trim() || null,
      creditLimit: formData.creditLimit ? parseFloat(formData.creditLimit) : 0,
      notes: formData.notes.trim() || null,
    };

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save visit customer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <StoreIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              {editingCustomer ? 'Edit Visit Customer' : 'Add New Visit Customer'}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <Grid container spacing={2}>
            {/* Row 1: Code, Shop Name, Customer Type */}
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                size="small"
                label="Customer Code"
                name="customerCode"
                value={formData.customerCode}
                onChange={handleChange}
                placeholder="Auto e.g. VCUST-00001"
                helperText="Auto-generated if empty"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Shop / Outlet / Company Name"
                name="shopOrCompanyName"
                value={formData.shopOrCompanyName}
                onChange={handleChange}
                placeholder="e.g. Gupta Medical & General Store"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Customer Type"
                name="customerType"
                value={formData.customerType}
                onChange={handleChange}
                sx={{ minWidth: 140 }}
              >
                {CUSTOMER_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Row 2: Customer Name & Contacts */}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                required
                size="small"
                label="Contact Person Name"
                name="customerName"
                value={formData.customerName}
                onChange={handleChange}
                placeholder="e.g. Ramesh Kumar"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                required
                size="small"
                label="Mobile Number"
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                placeholder="10-digit primary phone"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Alternate Mobile"
                name="alternateMobile"
                value={formData.alternateMobile}
                onChange={handleChange}
              />
            </Grid>

            {/* Row 3: Email & Route Assignment */}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                type="email"
                label="Email Address"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Route Circuit"
                name="routeId"
                value={formData.routeId}
                onChange={handleChange}
                helperText="Assign to Route Master corridor"
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">-- No Route --</MenuItem>
                {routes.map((r) => (
                  <MenuItem key={r.id} value={r.id}>
                    {r.routeName} ({r.routeCode})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Assigned Sales Rep"
                name="assignedEmployeeId"
                value={formData.assignedEmployeeId}
                onChange={handleChange}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">-- Select Rep --</MenuItem>
                {employees.map((emp) => (
                  <MenuItem key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode || emp.designation || 'Staff'})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Row 4: Address Details */}
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                fullWidth
                required
                size="small"
                label="Street Address / Shop No."
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Shop 12, Ground Floor, Main Market"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Landmark"
                name="landmark"
                value={formData.landmark}
                onChange={handleChange}
                placeholder="Opposite Metro Pillar 120"
              />
            </Grid>

            {/* Row 5: State, City, Pincode */}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="State"
                name="stateId"
                value={formData.stateId}
                onChange={handleStateChange}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="">-- Select State --</MenuItem>
                {states.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.stateName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="City"
                name="cityId"
                value={formData.cityId}
                onChange={handleChange}
                disabled={!formData.stateId}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="">-- Select City --</MenuItem>
                {cities.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.cityName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Pincode"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
              />
            </Grid>

            {/* Row 6: Geolocation Capture */}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Latitude"
                name="latitude"
                value={formData.latitude}
                onChange={handleChange}
                placeholder="e.g. 28.613939"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Longitude"
                name="longitude"
                value={formData.longitude}
                onChange={handleChange}
                placeholder="e.g. 77.209021"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Button
                fullWidth
                variant="outlined"
                color={gpsSuccess ? 'success' : 'primary'}
                startIcon={gpsLoading ? <CircularProgress size={16} /> : gpsSuccess ? <SuccessIcon /> : <GpsIcon />}
                onClick={captureGPS}
                disabled={gpsLoading}
                sx={{ height: 40, borderRadius: 1.5 }}
              >
                {gpsLoading ? 'Capturing GPS...' : gpsSuccess ? 'GPS Captured!' : 'Capture Current GPS'}
              </Button>
            </Grid>

            {/* Row 7: Commercial & Status */}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="GST Number"
                name="gstNumber"
                value={formData.gstNumber}
                onChange={handleChange}
                placeholder="Optional GSTIN"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Credit Limit (₹)"
                name="creditLimit"
                value={formData.creditLimit}
                onChange={handleChange}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Inactive">Inactive</MenuItem>
                <MenuItem value="Blocked">Blocked</MenuItem>
              </TextField>
            </Grid>

            {/* Row 8: Notes */}
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                size="small"
                label="Special Notes / Instructions"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Owner meeting preferences, closing day, special requirements..."
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading && <CircularProgress size={16} />}
          >
            {editingCustomer ? 'Save Changes' : 'Create Visit Customer'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

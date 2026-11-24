import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Grid, MenuItem, Box, Typography,
  IconButton, CircularProgress, Alert
} from '@mui/material';
import { Close as CloseIcon, AltRoute as RouteIcon } from '@mui/icons-material';
import { crmService } from '../../../services/crmServices';
import { fieldSalesService } from '../../../services/fieldSalesServices';

export default function RouteModal({ open, onClose, onSubmit, editingRoute, companyId }) {
  const [formData, setFormData] = useState({
    routeCode: '',
    routeName: '',
    description: '',
    startLocation: '',
    endLocation: '',
    stateId: '',
    cityId: '',
    distanceKm: '',
    estimatedDurationHours: '',
    assignedEmployeeId: '',
    status: 'Active',
  });

  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && companyId) {
      loadDropdowns();
    }
  }, [open, companyId]);

  useEffect(() => {
    if (editingRoute) {
      setFormData({
        routeCode: editingRoute.routeCode || '',
        routeName: editingRoute.routeName || '',
        description: editingRoute.description || '',
        startLocation: editingRoute.startLocation || '',
        endLocation: editingRoute.endLocation || '',
        stateId: editingRoute.stateId || '',
        cityId: editingRoute.cityId || '',
        distanceKm: editingRoute.distanceKm !== null && editingRoute.distanceKm !== undefined ? editingRoute.distanceKm : '',
        estimatedDurationHours: editingRoute.estimatedDurationHours !== null && editingRoute.estimatedDurationHours !== undefined ? editingRoute.estimatedDurationHours : '',
        assignedEmployeeId: editingRoute.assignedEmployeeId || '',
        status: editingRoute.status || 'Active',
      });
      if (editingRoute.stateId) {
        loadCities(editingRoute.stateId);
      }
    } else {
      setFormData({
        routeCode: '',
        routeName: '',
        description: '',
        startLocation: '',
        endLocation: '',
        stateId: '',
        cityId: '',
        distanceKm: '',
        estimatedDurationHours: '',
        assignedEmployeeId: '',
        status: 'Active',
      });
      setCities([]);
    }
    setError('');
  }, [editingRoute, open]);

  const loadDropdowns = async () => {
    try {
      const [stateRes, empRes] = await Promise.allSettled([
        crmService.getStates(companyId),
        fieldSalesService.getTeamEmployees(companyId),
      ]);

      if (stateRes.status === 'fulfilled') {
        setStates(stateRes.value.data?.data || []);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.routeName.trim()) {
      setError('Route Name is required.');
      return;
    }

    setLoading(true);
    setError('');

    const payload = {
      routeCode: formData.routeCode.trim() || null,
      routeName: formData.routeName.trim(),
      description: formData.description.trim() || null,
      startLocation: formData.startLocation.trim() || null,
      endLocation: formData.endLocation.trim() || null,
      stateId: formData.stateId ? parseInt(formData.stateId) : null,
      cityId: formData.cityId ? parseInt(formData.cityId) : null,
      distanceKm: formData.distanceKm ? parseFloat(formData.distanceKm) : null,
      estimatedDurationHours: formData.estimatedDurationHours ? parseFloat(formData.estimatedDurationHours) : null,
      assignedEmployeeId: formData.assignedEmployeeId ? parseInt(formData.assignedEmployeeId) : null,
      status: formData.status,
    };

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save route.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <RouteIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              {editingRoute ? 'Edit Route Master' : 'Add New Route Master'}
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
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Route Code"
                name="routeCode"
                value={formData.routeCode}
                onChange={handleChange}
                placeholder="Auto-generated if empty"
                helperText="e.g. RT-0001"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                fullWidth
                required
                size="small"
                label="Route Name"
                name="routeName"
                value={formData.routeName}
                onChange={handleChange}
                placeholder="e.g. North Zone FMCG Circuit"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Start Location / Hub"
                name="startLocation"
                value={formData.startLocation}
                onChange={handleChange}
                placeholder="e.g. Central Warehouse / Depot A"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="End Location / Sector"
                name="endLocation"
                value={formData.endLocation}
                onChange={handleChange}
                placeholder="e.g. Sector 62 Market"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="State"
                name="stateId"
                value={formData.stateId}
                onChange={handleStateChange}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">-- Select State --</MenuItem>
                {states.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.stateName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="City"
                name="cityId"
                value={formData.cityId}
                onChange={handleChange}
                disabled={!formData.stateId}
                sx={{ minWidth: 180 }}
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
                type="number"
                inputProps={{ step: '0.1', min: '0' }}
                label="Est. Distance (km)"
                name="distanceKm"
                value={formData.distanceKm}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                inputProps={{ step: '0.25', min: '0' }}
                label="Est. Duration (hrs)"
                name="estimatedDurationHours"
                value={formData.estimatedDurationHours}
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
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Assigned Sales Representative / Manager"
                name="assignedEmployeeId"
                value={formData.assignedEmployeeId}
                onChange={handleChange}
                helperText="Primary rep or manager responsible for this route circuit"
                sx={{ minWidth: 220 }}
              >
                <MenuItem value="">-- Unassigned --</MenuItem>
                {employees.map((emp) => (
                  <MenuItem key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode || emp.designation || emp.roleName || 'Staff'})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                size="small"
                label="Route Description / Key Landmarks"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Key market areas, market days, special instructions..."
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
            {editingRoute ? 'Save Changes' : 'Create Route'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

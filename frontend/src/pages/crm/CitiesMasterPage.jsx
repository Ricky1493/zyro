import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Modal, TextField, IconButton, Switch, FormControlLabel, Select, MenuItem, InputLabel, FormControl, Pagination
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Add as AddIcon } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { crmService } from '../../services/crmServices';
import toast from 'react-hot-toast';

export default function CitiesMasterPage() {
  const { user } = useSelector(s => s.caAuth);
  const [cities, setCities] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterStateId, setFilterStateId] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [openModal, setOpenModal] = useState(false);
  const [formData, setFormData] = useState({ id: 0, stateId: '', cityName: '', isActive: true });

  const loadStates = async () => {
    try {
      const res = await crmService.getStates(user.companyId);
      setStates(res.data.data || []);
    } catch (e) {
      toast.error('Failed to load states');
    }
  };

  const loadCities = async (stId = '') => {
    setLoading(true);
    try {
      const res = await crmService.getCities(user.companyId, stId);
      setCities(res.data.data || []);
    } catch (e) {
      toast.error('Failed to load cities');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.companyId) {
      loadStates();
      loadCities();
    }
  }, [user]);

  const handleFilterChange = (e) => {
    const stId = e.target.value;
    setFilterStateId(stId);
    setCurrentPage(1);
    loadCities(stId);
  };

  const handleSave = async () => {
    if (!formData.stateId) return toast.error('Please select a state');
    if (!formData.cityName.trim()) return toast.error('City name is required');
    
    try {
      await crmService.saveCity(user.companyId, formData);
      toast.success(formData.id === 0 ? 'City added' : 'City updated');
      setOpenModal(false);
      loadCities(filterStateId);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save city');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this city?')) return;
    try {
      await crmService.deleteCity(user.companyId, id);
      toast.success('City deleted');
      loadCities(filterStateId);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete city');
    }
  };

  const openEdit = (city) => {
    setFormData({ ...city, stateId: city.stateId });
    setOpenModal(true);
  };

  const openAdd = () => {
    setFormData({ id: 0, stateId: filterStateId || '', cityName: '', isActive: true });
    setOpenModal(true);
  };

  const totalCities = cities.length;
  const activeCities = cities.filter(c => c.isActive).length;
  const inactiveCities = cities.filter(c => !c.isActive).length;
  const paginatedCities = cities.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" fontWeight="bold">City Master</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Filter by State</InputLabel>
            <Select value={filterStateId} label="Filter by State" onChange={handleFilterChange}>
              <MenuItem value=""><em>All States</em></MenuItem>
              {states.map(s => <MenuItem key={s.id} value={s.id}>{s.stateName}</MenuItem>)}
            </Select>
          </FormControl>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
            Add City
          </Button>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <Card sx={{ p: 2, flex: 1, borderRadius: 1, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
          <Typography variant="body2" color="text.secondary">Total Cities</Typography>
          <Typography variant="h5" fontWeight="bold" color="primary.main">{totalCities}</Typography>
        </Card>
        <Card sx={{ p: 2, flex: 1, borderRadius: 1, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
          <Typography variant="body2" color="text.secondary">Active</Typography>
          <Typography variant="h5" fontWeight="bold" color="success.main">{activeCities}</Typography>
        </Card>
        <Card sx={{ p: 2, flex: 1, borderRadius: 1, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
          <Typography variant="body2" color="text.secondary">Inactive</Typography>
          <Typography variant="h5" fontWeight="bold" color="error.main">{inactiveCities}</Typography>
        </Card>
      </Box>

      <Card>
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>State</TableCell>
                <TableCell>City Name</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} align="center">Loading...</TableCell></TableRow>
              ) : cities.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center">No cities found.</TableCell></TableRow>
              ) : (
                paginatedCities.map(ct => (
                  <TableRow key={ct.id} hover>
                    <TableCell>{ct.id}</TableCell>
                    <TableCell>{ct.stateName}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{ct.cityName}</TableCell>
                    <TableCell>
                      <Box sx={{
                        display: 'inline-block', px: 1.5, py: 0.5, borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600,
                        bgcolor: ct.isActive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        color: ct.isActive ? '#10b981' : '#ef4444'
                      }}>
                        {ct.isActive ? 'Active' : 'Inactive'}
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" onClick={() => openEdit(ct)} sx={{ color: 'text.secondary' }}><EditIcon fontSize="small" /></IconButton>
                      <IconButton size="small" onClick={() => handleDelete(ct.id)} color="error"><DeleteIcon fontSize="small" /></IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {totalCities > 0 && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="body2" color="text.secondary">
              Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalCities)} of {totalCities} entries
            </Typography>
            <Pagination
              count={Math.ceil(totalCities / pageSize) || 1}
              page={currentPage}
              onChange={(e, v) => setCurrentPage(v)}
              color="primary"
              shape="rounded"
            />
          </Box>
        )}
      </Card>

      <Modal open={openModal} onClose={() => setOpenModal(false)}>
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 400, bgcolor: 'background.paper', p: 4, borderRadius: 1 }}>
          <Typography variant="h6" mb={2}>{formData.id === 0 ? 'Add City' : 'Edit City'}</Typography>
          
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel>State</InputLabel>
            <Select 
              value={formData.stateId} 
              label="State" 
              onChange={(e) => setFormData({ ...formData, stateId: e.target.value })}
            >
              {states.map(s => <MenuItem key={s.id} value={s.id}>{s.stateName}</MenuItem>)}
            </Select>
          </FormControl>

          <TextField
            fullWidth label="City Name" size="small" sx={{ mb: 2 }}
            value={formData.cityName}
            onChange={(e) => setFormData({ ...formData, cityName: e.target.value })}
          />
          <FormControlLabel
            control={<Switch checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} />}
            label="Active"
            sx={{ mb: 2, display: 'block' }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleSave}>Save</Button>
          </Box>
        </Box>
      </Modal>
    </Box>
  );
}

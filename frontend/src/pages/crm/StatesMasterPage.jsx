import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Modal, TextField, IconButton, Switch, FormControlLabel, Pagination
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Add as AddIcon } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { crmService } from '../../services/crmServices';
import toast from 'react-hot-toast';

export default function StatesMasterPage() {
  const { user } = useSelector(s => s.caAuth);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [openModal, setOpenModal] = useState(false);
  const [formData, setFormData] = useState({ id: 0, stateName: '', isActive: true });

  const loadStates = async () => {
    setLoading(true);
    try {
      const res = await crmService.getStates(user.companyId);
      setStates(res.data.data || []);
    } catch (e) {
      toast.error('Failed to load states');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.companyId) loadStates();
  }, [user]);

  const handleSave = async () => {
    if (!formData.stateName.trim()) return toast.error('State name is required');
    try {
      await crmService.saveState(user.companyId, formData);
      toast.success(formData.id === 0 ? 'State added' : 'State updated');
      setOpenModal(false);
      loadStates();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save state');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this state?')) return;
    try {
      await crmService.deleteState(user.companyId, id);
      toast.success('State deleted');
      loadStates();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete state');
    }
  };

  const openEdit = (state) => {
    setFormData(state);
    setOpenModal(true);
  };

  const totalStates = states.length;
  const activeStates = states.filter(s => s.isActive).length;
  const inactiveStates = states.filter(s => !s.isActive).length;
  const paginatedStates = states.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" fontWeight="bold">State Master</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setFormData({ id: 0, stateName: '', isActive: true }); setOpenModal(true); }}>
          Add State
        </Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <Card sx={{ p: 2, flex: 1, borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
          <Typography variant="body2" color="text.secondary">Total States</Typography>
          <Typography variant="h5" fontWeight="bold" color="primary.main">{totalStates}</Typography>
        </Card>
        <Card sx={{ p: 2, flex: 1, borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
          <Typography variant="body2" color="text.secondary">Active</Typography>
          <Typography variant="h5" fontWeight="bold" color="success.main">{activeStates}</Typography>
        </Card>
        <Card sx={{ p: 2, flex: 1, borderRadius: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
          <Typography variant="body2" color="text.secondary">Inactive</Typography>
          <Typography variant="h5" fontWeight="bold" color="error.main">{inactiveStates}</Typography>
        </Card>
      </Box>

      <Card>
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>State Name</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} align="center">Loading...</TableCell></TableRow>
              ) : states.length === 0 ? (
                <TableRow><TableCell colSpan={4} align="center">No states found.</TableCell></TableRow>
              ) : (
                paginatedStates.map(st => (
                  <TableRow key={st.id} hover>
                    <TableCell>{st.id}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{st.stateName}</TableCell>
                    <TableCell>
                      <Box sx={{
                        display: 'inline-block', px: 1.5, py: 0.5, borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600,
                        bgcolor: st.isActive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        color: st.isActive ? '#10b981' : '#ef4444'
                      }}>
                        {st.isActive ? 'Active' : 'Inactive'}
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" onClick={() => openEdit(st)} sx={{ color: 'text.secondary' }}><EditIcon fontSize="small" /></IconButton>
                      <IconButton size="small" onClick={() => handleDelete(st.id)} color="error"><DeleteIcon fontSize="small" /></IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {totalStates > 0 && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="body2" color="text.secondary">
              Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalStates)} of {totalStates} entries
            </Typography>
            <Pagination
              count={Math.ceil(totalStates / pageSize) || 1}
              page={currentPage}
              onChange={(e, v) => setCurrentPage(v)}
              color="primary"
              shape="rounded"
            />
          </Box>
        )}
      </Card>

      <Modal open={openModal} onClose={() => setOpenModal(false)}>
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 400, bgcolor: 'background.paper', p: 4, borderRadius: 2 }}>
          <Typography variant="h6" mb={2}>{formData.id === 0 ? 'Add State' : 'Edit State'}</Typography>
          <TextField
            fullWidth label="State Name" size="small" sx={{ mb: 2 }}
            value={formData.stateName}
            onChange={(e) => setFormData({ ...formData, stateName: e.target.value })}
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

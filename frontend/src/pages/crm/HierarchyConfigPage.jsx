import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, Typography, Button, IconButton, Chip, Tooltip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Switch,
  FormControlLabel, CircularProgress, Alert
} from '@mui/material';
import { Add, Edit, Delete, DragIndicator } from '@mui/icons-material';
import { fetchHierarchyLevels } from '../../redux/slices/catalogSlice';
import { catalogService } from '../../services/catalogServices';
import toast from 'react-hot-toast';

const INITIAL_LEVEL = { id: 0, levelName: '', sortOrder: 0, isRequired: true, isEnabled: true };

export default function HierarchyConfigPage() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { hierarchyLevels, hierarchyLevelsLoading } = useSelector(s => s.catalog);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_LEVEL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => { if (user?.companyId) dispatch(fetchHierarchyLevels(user.companyId)); };

  useEffect(() => { load(); }, [user]);

  const handleOpen = (level = null) => {
    setError('');
    setForm(level ? { ...level } : { ...INITIAL_LEVEL, sortOrder: hierarchyLevels.length + 1 });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.levelName.trim()) { setError('Level name is required'); return; }
    setSaving(true);
    try {
      await catalogService.saveHierarchyLevel(user.companyId, { ...form, companyId: user.companyId });
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save level');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this hierarchy level?')) return;
    try {
      await catalogService.deleteHierarchyLevel(user.companyId, id);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete level');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Hierarchy Configuration</Typography>
          <Typography variant="body2" color="textSecondary">
            Define your company's product hierarchy. This drives all catalog menus and forms.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()} sx={{ borderRadius: 2 }}>
          Add Level
        </Button>
      </Box>

      <Card sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
        <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Hierarchy Levels</Typography>
          <Typography variant="body2" color="textSecondary">Ordered from top-level to product level. Drag to reorder.</Typography>
        </Box>
        {hierarchyLevelsLoading ? (
          <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: 'background.default' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Order</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Level Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Required</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {hierarchyLevels.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                        <Typography variant="h6" color="textSecondary">No hierarchy levels configured</Typography>
                        <Typography variant="body2" color="textSecondary">Add levels to define your product structure</Typography>
                        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>Add First Level</Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : (
                  hierarchyLevels.map((level, idx) => (
                    <TableRow key={level.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <DragIndicator sx={{ color: 'text.disabled', cursor: 'grab' }} fontSize="small" />
                          <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main', width: 28, height: 28, borderRadius: '50%', bgcolor: 'primary.50', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>
                            {idx + 1}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{level.levelName}</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={level.isRequired ? 'Required' : 'Optional'} size="small" color={level.isRequired ? 'primary' : 'default'} />
                      </TableCell>
                      <TableCell>
                        <Chip label={level.isEnabled ? 'Enabled' : 'Disabled'} size="small" color={level.isEnabled ? 'success' : 'default'} />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleOpen(level)}><Edit fontSize="small" /></IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" color="error" onClick={() => handleDelete(level.id)}><Delete fontSize="small" /></IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Level Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{form.id ? 'Edit Level' : 'Add Hierarchy Level'}</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <TextField
            label="Level Name" fullWidth size="small" sx={{ mb: 2 }}
            value={form.levelName} onChange={e => setForm(p => ({ ...p, levelName: e.target.value }))}
            placeholder="e.g. Category, Make, Brand, Model..."
          />
          <TextField
            label="Sort Order" fullWidth size="small" type="number" sx={{ mb: 2 }}
            value={form.sortOrder} onChange={e => setForm(p => ({ ...p, sortOrder: parseInt(e.target.value) || 0 }))}
          />
          <Box sx={{ display: 'flex', gap: 3 }}>
            <FormControlLabel
              control={<Switch checked={form.isRequired} onChange={e => setForm(p => ({ ...p, isRequired: e.target.checked }))} />}
              label="Required"
            />
            <FormControlLabel
              control={<Switch checked={form.isEnabled} onChange={e => setForm(p => ({ ...p, isEnabled: e.target.checked }))} />}
              label="Enabled"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={20} /> : 'Save Level'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

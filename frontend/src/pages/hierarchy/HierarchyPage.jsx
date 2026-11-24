import { useEffect, useState } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, TextField, MenuItem, Button,
  IconButton, Tooltip, Switch, Dialog, DialogTitle,
  DialogContent, DialogActions, CircularProgress, Alert, Chip, alpha, useTheme,
  Divider,
} from '@mui/material';
import {
  Add, Delete, Edit, AccountTree, DragIndicator,
  KeyboardArrowUp, KeyboardArrowDown, CheckCircle, Circle,
} from '@mui/icons-material';
import { companyService, hierarchyService } from '../../services/apiServices';
import { useForm } from 'react-hook-form';

const PRESET_EXAMPLES = [
  { label: 'E-Commerce', levels: ['Category', 'Subcategory', 'Brand', 'Product'] },
  { label: 'Automotive', levels: ['Category', 'Make', 'Model', 'Product'] },
  { label: 'Gabriel Style', levels: ['Product Group', 'Vehicle Type', 'Make', 'Model', 'Product'] },
];

const LEVEL_COLORS = ['#1976D2', '#00ACC1', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

export default function HierarchyPage() {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    companyService.getAll({ pageSize: 999 }).then(({ data }) => setCompanies(data.data?.items || []));
  }, []);

  const loadLevels = async (companyId) => {
    setSelectedCompany(companyId);
    setLoading(true);
    try {
      const { data } = await hierarchyService.get(companyId);
      const loaded = data.data || [];
      setLevels(loaded.sort((a, b) => a.sortOrder - b.sortOrder));
    } finally {
      setLoading(false);
    }
  };

  const openDialog = (level = null) => {
    reset(level
      ? { id: level.id, sortOrder: level.sortOrder, levelName: level.levelName, isRequired: level.isRequired, isEnabled: level.isEnabled }
      : { id: 0, sortOrder: (levels.length + 1), isRequired: true, isEnabled: true }
    );
    setDialog(level || { id: 0 });
  };

  const saveLevel = async (values) => {
    setSaving(true);
    try {
      await hierarchyService.save(selectedCompany, {
        ...values,
        sortOrder: +values.sortOrder,
        isRequired: !!values.isRequired,
        isEnabled: values.isEnabled !== false,
      });
      await loadLevels(selectedCompany);
      setDialog(null);
      setSuccess('Level saved!');
    } catch { setError('Failed to save level.'); }
    finally { setSaving(false); }
  };

  const deleteLevel = async (id) => {
    if (!window.confirm('Delete this level?')) return;
    try {
      await hierarchyService.delete(selectedCompany, id);
      setLevels(prev => prev.filter(l => l.id !== id));
      setSuccess('Level deleted.');
    } catch { setError('Failed to delete level.'); }
  };

  const moveLevel = async (index, direction) => {
    const newLevels = [...levels];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newLevels.length) return;
    [newLevels[index], newLevels[targetIndex]] = [newLevels[targetIndex], newLevels[index]];
    // Reassign sortOrder
    const updated = newLevels.map((l, i) => ({ ...l, sortOrder: i + 1 }));
    setLevels(updated);
    // Save each reordered level
    for (const l of updated) {
      try {
        await hierarchyService.save(selectedCompany, { ...l, isRequired: !!l.isRequired, isEnabled: !!l.isEnabled });
      } catch {}
    }
  };

  const applyPreset = async (preset) => {
    if (!window.confirm(`Apply "${preset.label}" preset? This will replace existing levels.`)) return;
    try {
      for (const l of levels) {
        await hierarchyService.delete(selectedCompany, l.id);
      }
      for (let i = 0; i < preset.levels.length; i++) {
        await hierarchyService.save(selectedCompany, {
          id: 0, sortOrder: i + 1, levelName: preset.levels[i],
          isRequired: i < preset.levels.length - 1, isEnabled: true,
        });
      }
      await loadLevels(selectedCompany);
      setSuccess(`Preset "${preset.label}" applied!`);
    } catch { setError('Failed to apply preset.'); }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 'none', height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3.5 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.2 }}>Product Hierarchy Builder</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Define the product classification structure for each company
          </Typography>
        </Box>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Grid container spacing={3} sx={{ height: '100%', alignItems: 'stretch' }}>
        {/* Left panel: company selector + presets (25%) */}
        <Grid item xs={12} lg={3}>
          <Card sx={{ height: '100%', borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>Select Company</Typography>
              <TextField
                id="hierarchy-company"
                select
                fullWidth
                label="Company"
                value={selectedCompany}
                onChange={(e) => loadLevels(e.target.value)}
              >
                {companies.map((c) => <MenuItem key={c.id} value={c.id}>{c.companyName}</MenuItem>)}
              </TextField>

              {selectedCompany && (
                <>
                  <Divider sx={{ my: 3 }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1 }}>Quick Presets</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                    Apply a template to quickly set up hierarchy
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {PRESET_EXAMPLES.map(preset => (
                      <Button
                        key={preset.label}
                        variant="outlined"
                        size="small"
                        fullWidth
                        onClick={() => applyPreset(preset)}
                        sx={{ justifyContent: 'flex-start', textAlign: 'left', py: 1, borderRadius: 2 }}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </Box>

                  {/* Visual tree preview */}
                  {levels.length > 0 && (
                    <>
                      <Divider sx={{ my: 3 }} />
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>Preview</Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        {levels.map((l, i) => (
                          <Box key={l.id} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {i > 0 && (
                              <Box sx={{ width: 16, height: 16, borderLeft: '2px solid', borderBottom: '2px solid', borderColor: 'divider', ml: 1.5, mt: -1, flexShrink: 0 }} />
                            )}
                            <Box sx={{
                              display: 'flex', alignItems: 'center', gap: 1.5,
                              ml: i === 0 ? 0 : 1, width: '100%',
                              px: 1.5, py: 1, borderRadius: 2,
                              bgcolor: alpha(LEVEL_COLORS[i % LEVEL_COLORS.length], 0.08),
                              border: `1px solid ${alpha(LEVEL_COLORS[i % LEVEL_COLORS.length], 0.2)}`,
                            }}>
                              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: LEVEL_COLORS[i % LEVEL_COLORS.length], flexShrink: 0 }} />
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>{l.levelName}</Typography>
                            </Box>
                          </Box>
                        ))}
                      </Box>
                    </>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right panel: level builder (75%) */}
        <Grid item xs={12} lg={9}>
          <Card sx={{ height: '100%', borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ p: { xs: 3, md: 4 }, flexGrow: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <AccountTree sx={{ color: 'primary.main' }} />
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>Hierarchy Levels</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {levels.length} level{levels.length !== 1 ? 's' : ''} configured
                    </Typography>
                  </Box>
                </Box>
                {selectedCompany && (
                  <Button
                    id="btn-add-level"
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => openDialog()}
                    size="small"
                  >
                    Add Level
                  </Button>
                )}
              </Box>

              {!selectedCompany ? (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <AccountTree sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
                  <Typography sx={{ color: 'text.secondary', fontWeight: 500 }}>
                    Select a company to configure its product hierarchy
                  </Typography>
                </Box>
              ) : loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                  <CircularProgress />
                </Box>
              ) : levels.length === 0 ? (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <Typography sx={{ color: 'text.secondary' }}>
                    No levels defined yet. Click "Add Level" or choose a preset.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {levels.map((level, index) => {
                    const color = LEVEL_COLORS[index % LEVEL_COLORS.length];
                    return (
                      <Box
                        key={level.id}
                        sx={{
                          display: 'flex', alignItems: 'center', gap: 1.5,
                          p: 2, borderRadius: 2,
                          border: `1px solid ${isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'}`,
                          bgcolor: 'background.paper',
                          transition: 'box-shadow 0.15s',
                          '&:hover': { boxShadow: isLight ? '0 2px 8px rgba(0,0,0,0.06)' : '0 2px 8px rgba(0,0,0,0.3)' },
                        }}
                      >
                        {/* Drag handle indicator */}
                        <DragIndicator sx={{ color: 'text.disabled', fontSize: 20, flexShrink: 0, cursor: 'grab' }} />

                        {/* Level badge */}
                        <Box sx={{
                          width: 34, height: 34, borderRadius: '8px', flexShrink: 0,
                          bgcolor: alpha(color, 0.12),
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `1px solid ${alpha(color, 0.25)}`,
                        }}>
                          <Typography sx={{ fontSize: '0.75rem', fontWeight: 800, color }}>
                            L{level.sortOrder}
                          </Typography>
                        </Box>

                        {/* Name */}
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                            {level.levelName}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            Level {level.sortOrder}
                          </Typography>
                        </Box>

                        {/* Required chip */}
                        <Chip
                          label={level.isRequired ? 'Required' : 'Optional'}
                          size="small"
                          color={level.isRequired ? 'warning' : 'default'}
                          variant="outlined"
                          sx={{ flexShrink: 0, display: { xs: 'none', sm: 'flex' } }}
                        />

                        {/* Active toggle */}
                        <Tooltip title={level.isEnabled ? 'Enabled' : 'Disabled'}>
                          <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                            {level.isEnabled
                              ? <CheckCircle sx={{ color: 'success.main', fontSize: 18 }} />
                              : <Circle sx={{ color: 'text.disabled', fontSize: 18 }} />
                            }
                          </Box>
                        </Tooltip>

                        {/* Reorder buttons */}
                        <Box sx={{ display: 'flex', flexShrink: 0 }}>
                          <Tooltip title="Move Up">
                            <span>
                              <IconButton size="small" disabled={index === 0} onClick={() => moveLevel(index, -1)}>
                                <KeyboardArrowUp fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Move Down">
                            <span>
                              <IconButton size="small" disabled={index === levels.length - 1} onClick={() => moveLevel(index, 1)}>
                                <KeyboardArrowDown fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Box>

                        {/* Action buttons */}
                        <Box sx={{ display: 'flex', flexShrink: 0, gap: 0.25 }}>
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => openDialog(level)}>
                              <Edit fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" color="error" onClick={() => deleteLevel(level.id)}>
                              <Delete fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Add/Edit Dialog */}
      <Dialog open={!!dialog} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {dialog?.id ? 'Edit Hierarchy Level' : 'Add Hierarchy Level'}
        </DialogTitle>
        <form onSubmit={handleSubmit(saveLevel)}>
          <DialogContent sx={{ pt: 1 }}>
            <Grid container spacing={2.5}>
              <Grid item xs={4}>
                <TextField
                  id="level-no"
                  label="Level No."
                  type="number"
                  fullWidth
                  size="small"
                  inputProps={{ min: 1, max: 10 }}
                  {...register('sortOrder', { required: true })}
                />
              </Grid>
              <Grid item xs={8}>
                <TextField
                  id="level-name"
                  label="Level Name *"
                  fullWidth
                  size="small"
                  placeholder="e.g. Category, Brand, Make..."
                  {...register('levelName', { required: true })}
                />
              </Grid>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, borderRadius: 1, bgcolor: 'action.hover' }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>Required Level</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>Must be selected when classifying a product</Typography>
                  </Box>
                  <Switch id="level-required" {...register('isRequired')} color="warning" size="small" />
                </Box>
              </Grid>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, borderRadius: 1, bgcolor: 'action.hover', mt: -2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>Enabled</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>Status of this level</Typography>
                  </Box>
                  <Switch id="level-active" {...register('isEnabled')} color="success" size="small" />
                </Box>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialog(null)} sx={{ color: 'text.secondary' }}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={saving}
              startIcon={saving ? <CircularProgress size={14} color="inherit" /> : undefined}
            >
              {dialog?.id ? 'Update Level' : 'Add Level'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}

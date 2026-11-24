import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Card, Typography, Button, IconButton, Chip, Tooltip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Switch,
  FormControlLabel, CircularProgress, Select, MenuItem, InputLabel, FormControl,
  Tabs, Tab
} from '@mui/material';
import { Add, Edit, Delete, Settings, CloudUpload } from '@mui/icons-material';
import { fetchHierarchyLevels, fetchAllHierarchyNodes } from '../../redux/slices/catalogSlice';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import { catalogService } from '../../services/catalogServices';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

const INITIAL_NODE = { id: 0, levelId: 0, parentId: '', nodeName: '', slug: '', description: '', imageUrl: '', isActive: true, sortOrder: 0 };

export default function HierarchyNodePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { levelId } = useParams();
  
  const { user } = useSelector(s => s.caAuth);
  const { hierarchyLevels, nodesByLevel, nodesLoading } = useSelector(s => s.catalog);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_NODE);
  const [ancestors, setAncestors] = useState({}); // stores selected parent IDs for cascading dropdowns
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [importing, setImporting] = useState(false);

  const enabledLevels = useMemo(() => [...hierarchyLevels].filter(l => l.isEnabled).sort((a,b) => a.sortOrder - b.sortOrder), [hierarchyLevels]);
  
  const activeLevelId = levelId ? parseInt(levelId) : (enabledLevels.length > 0 ? enabledLevels[0].id : 0);

  const load = () => {
    if (user?.companyId) {
      dispatch(fetchHierarchyLevels(user.companyId));
      dispatch(fetchAllHierarchyNodes(user.companyId));
      dispatch(fetchEmployees({ companyId: user.companyId, params: { page: 1, pageSize: 100 } }));
    }
  };

  useEffect(() => { load(); }, [user]);

  const handleTabChange = (e, newValue) => {
    navigate(`/ca/catalog/nodes/${newValue}`);
  };

  const handleOpen = (node = null) => {
    if (node) {
      // Reconstruct ancestors
      const initialAncestors = {};
      let currentParentId = node.parentId;
      let currentIndex = enabledLevels.findIndex(l => l.id === node.levelId) - 1;
      
      while (currentParentId && currentIndex >= 0) {
        // Find which level this parent belongs to
        const parentNode = Object.values(nodesByLevel).flat().find(n => n.id === currentParentId);
        if (parentNode) {
          initialAncestors[parentNode.levelId] = parentNode.id;
          currentParentId = parentNode.parentId;
        } else {
          break;
        }
        currentIndex--;
      }
      setAncestors(initialAncestors);
      setForm({ ...node });
    } else {
      setAncestors({});
      setForm({ ...INITIAL_NODE, levelId: activeLevelId });
    }
    setModalOpen(true);
  };

  const handleLevelChange = (newLevelId) => {
    setForm({ ...form, levelId: newLevelId });
    setAncestors({}); // reset cascading selections on level change
  };

  const handleAncestorChange = (levelIdToChange, selectedValue, levelIndex) => {
    const newAncestors = { ...ancestors, [levelIdToChange]: selectedValue };
    // Clear all subsequent selections because the parent chain changed
    const targetIndex = enabledLevels.findIndex(l => l.id === form.levelId);
    for (let i = levelIndex + 1; i < targetIndex; i++) {
      delete newAncestors[enabledLevels[i].id];
    }
    setAncestors(newAncestors);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await catalogService.uploadMedia(user.companyId, file);
      // res.data should be the string path
      setForm({ ...form, imageUrl: typeof res.data === 'string' ? res.data : (res.data?.url || res.url) });
      toast.success('Image uploaded');
    } catch (err) {
      toast.error('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const getImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    // Remove /api if it's there to serve from root /uploads
    const host = baseUrl.endsWith('/api') ? baseUrl.slice(0, -4) : baseUrl;
    return `${host}${url}`;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let finalSlug = form.slug?.trim();
      if (!finalSlug) {
        finalSlug = form.nodeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      }

      // Determine the actual parentId (deepest selected ancestor)
      const targetIndex = enabledLevels.findIndex(l => l.id === form.levelId);
      let deepestParentId = null;
      for (let i = targetIndex - 1; i >= 0; i--) {
        const ancId = ancestors[enabledLevels[i].id];
        if (ancId) {
          deepestParentId = ancId;
          break;
        }
      }

      // Validate required ancestors
      for (let i = 0; i < targetIndex; i++) {
        const lvl = enabledLevels[i];
        if (lvl.isRequired && !ancestors[lvl.id]) {
          toast.error(`${lvl.levelName} is required!`);
          setSaving(false);
          return;
        }
      }

      await catalogService.saveHierarchyNode(user.companyId, { 
        ...form, 
        slug: finalSlug, 
        parentId: deepestParentId,
        companyId: user.companyId 
      });
      setModalOpen(false);
      load();
      toast.success('Node saved successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save node');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this node?')) return;
    try {
      await catalogService.deleteHierarchyNode(user.companyId, id);
      toast.success('Node deleted successfully');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete node');
    }
  };

  const currentNodes = nodesByLevel[activeLevelId] || [];
  
  // Calculate Ancestor Selects for the Form
  const targetLevelIndex = enabledLevels.findIndex(l => l.id === form.levelId);
  const ancestorLevels = targetLevelIndex > 0 ? enabledLevels.slice(0, targetLevelIndex) : [];

  const handleDownloadSample = () => {
    const activeLevelIndex = enabledLevels.findIndex(l => l.id === activeLevelId);
    let rowData = {};
    
    if (activeLevelIndex > 0) {
      for (let i = 0; i < activeLevelIndex; i++) {
        rowData[enabledLevels[i].levelName] = `Sample ${enabledLevels[i].levelName}`;
      }
    }

    rowData['Node Name'] = 'Sample Node';
    rowData['Slug'] = 'sample-node';
    rowData['Description'] = 'A sample description';
    rowData['Sort Order'] = '0';

    const ws = XLSX.utils.json_to_sheet([rowData]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sample');
    
    const levelName = enabledLevels.find(l => l.id === activeLevelId)?.levelName || 'Node';
    XLSX.writeFile(wb, `${levelName}_Import_Sample.xlsx`);
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await catalogService.importHierarchyNodes(user.companyId, activeLevelId, formData);
      const msg = typeof res.data === 'string' ? res.data : (res.message || 'Import successful');
      if (msg.includes('0 imported')) {
        toast.error(msg);
      } else {
        toast.success(msg);
      }
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setImporting(false);
      e.target.value = null;
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight="bold">Catalog Nodes</Typography>
          <Typography variant="body2" color="text.secondary">Manage categories, makes, models and sub-nodes</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" onClick={handleDownloadSample}>
            Sample CSV
          </Button>
          <Button component="label" variant="outlined" startIcon={importing ? <CircularProgress size={20} /> : <CloudUpload />} disabled={importing || !enabledLevels.length}>
            Import
            <input type="file" hidden accept=".csv,.xlsx,.xls" onChange={handleImport} />
          </Button>
          <Button variant="outlined" startIcon={<Settings />} onClick={() => navigate('/ca/catalog/hierarchy-config')}>
            Settings
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()} disabled={!enabledLevels.length}>
            Add Node
          </Button>
        </Box>
      </Box>

      {enabledLevels.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" mb={2}>No Hierarchy Levels Configured</Typography>
          <Button variant="contained" onClick={() => navigate('/ca/catalog/hierarchy-config')}>Configure Levels First</Button>
        </Card>
      ) : (
        <Card>
          <Tabs 
            value={activeLevelId} 
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            {enabledLevels.map(level => (
              <Tab key={level.id} label={level.levelName} value={level.id} />
            ))}
          </Tabs>

          {nodesLoading ? (
            <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Image</TableCell>
                    <TableCell>Node Name</TableCell>
                    <TableCell>Parent Node</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Sort Order</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {currentNodes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No nodes found for this level</Typography>
                      </TableCell>
                    </TableRow>
                  ) : [...currentNodes].sort((a, b) => a.sortOrder - b.sortOrder).map(node => {
                    let parentNode = null;
                    if (node.parentId) {
                      parentNode = Object.values(nodesByLevel).flat().find(n => n.id === node.parentId);
                    }
                    
                    return (
                      <TableRow key={node.id}>
                        <TableCell>
                          {node.imageUrl ? (
                            <img src={getImageUrl(node.imageUrl)} alt={node.nodeName} style={{ width: 40, height: 40, borderRadius: 4, objectFit: 'cover' }} />
                          ) : (
                            <Box sx={{ width: 40, height: 40, borderRadius: 1, bgcolor: 'grey.200', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Typography variant="caption" color="text.secondary">No Img</Typography>
                            </Box>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="subtitle2">{node.nodeName}</Typography>
                          <Typography variant="caption" color="text.secondary">{node.slug}</Typography>
                        </TableCell>
                        <TableCell>
                          {parentNode ? (
                            <Chip size="small" label={parentNode.nodeName} variant="outlined" />
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={node.isActive ? 'Active' : 'Inactive'} color={node.isActive ? 'success' : 'default'} />
                        </TableCell>
                        <TableCell>{node.sortOrder}</TableCell>
                        <TableCell align="right">
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => handleOpen(node)}><Edit fontSize="small" /></IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" color="error" onClick={() => handleDelete(node.id)}><Delete fontSize="small" /></IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>
      )}

      {/* Form Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{form.id ? 'Edit Node' : 'Add Node'}</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>

            {/* Cascading Ancestor Selects */}
            {ancestorLevels.map((al, index) => {
              // Find the immediate selected parent in the chain to filter this level
              let filterParentId = null;
              if (index > 0) {
                // Find the closest ancestor that actually has a value selected
                for (let j = index - 1; j >= 0; j--) {
                  if (ancestors[ancestorLevels[j].id]) {
                    filterParentId = ancestors[ancestorLevels[j].id];
                    break;
                  }
                }
              }

              let options = nodesByLevel[al.id] || [];
              if (index > 0) {
                 // If previous is not selected, we cannot select this
                 if (!filterParentId) {
                   options = [];
                 } else {
                   // We need to recursively verify this node traces back to the filterParentId
                   options = options.filter(n => {
                      let p = n.parentId;
                      while(p) {
                         if (p === filterParentId) return true;
                         const pNode = Object.values(nodesByLevel).flat().find(x => x.id === p);
                         p = pNode ? pNode.parentId : null;
                      }
                      return false;
                   });
                 }
              }

              return (
                <FormControl fullWidth size="small" key={al.id}>
                  <InputLabel>{al.levelName} {al.isRequired ? '*' : '(Optional)'}</InputLabel>
                  <Select 
                    value={ancestors[al.id] || ''} 
                    label={`${al.levelName} ${al.isRequired ? '*' : '(Optional)'}`}
                    onChange={e => handleAncestorChange(al.id, e.target.value, index)}
                  >
                    {!al.isRequired && <MenuItem value=""><em>None</em></MenuItem>}
                    {options.map(opt => <MenuItem key={opt.id} value={opt.id}>{opt.nodeName}</MenuItem>)}
                  </Select>
                </FormControl>
              );
            })}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {form.imageUrl && <img src={getImageUrl(form.imageUrl)} alt="preview" style={{ width: 60, height: 60, borderRadius: 8, objectFit: 'cover' }} />}
              <Button component="label" variant="outlined" startIcon={uploadingImage ? <CircularProgress size={20} /> : <CloudUpload />} disabled={uploadingImage}>
                {form.imageUrl ? 'Change Image' : 'Upload Image'}
                <input type="file" hidden accept="image/*" onChange={handleImageUpload} />
              </Button>
            </Box>

            <TextField 
              label="Node Name" 
              size="small" 
              fullWidth 
              value={form.nodeName} 
              onChange={e => setForm({ ...form, nodeName: e.target.value })} 
              required
            />

            <TextField 
              label="Slug (URL friendly)" 
              size="small" 
              fullWidth 
              value={form.slug} 
              onChange={e => setForm({ ...form, slug: e.target.value })} 
              helperText="Leave blank to auto-generate"
            />

            <TextField 
              label="Description" 
              size="small" 
              fullWidth 
              multiline rows={2} 
              value={form.description || ''} 
              onChange={e => setForm({ ...form, description: e.target.value })} 
            />

            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField 
                label="Sort Order" 
                size="small" 
                type="number"
                value={form.sortOrder} 
                onChange={e => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })} 
              />
              <FormControlLabel 
                control={<Switch checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />} 
                label="Active" 
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={24} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

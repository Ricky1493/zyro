import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, Switch, FormControlLabel, 
  Grid, TextField, Dialog, DialogTitle, DialogContent, 
  DialogActions, IconButton, Tooltip, CircularProgress,
  Avatar, Select, MenuItem, InputLabel, FormControl, Card, CardContent, Chip, Alert
} from '@mui/material';
import { Edit, Delete, Save, Add, CloudUpload } from '@mui/icons-material';
import { cmsService } from '../../../services/cmsServices';
import { getFullAssetUrl } from '../../../services/api';
import toast from 'react-hot-toast';

export default function BannerManager() {
  const { user } = useSelector(s => s.caAuth);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({});

  // UI State
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (user?.companyId) loadBanners();
  }, [user]);

  const loadBanners = async () => {
    setLoading(true);
    try {
      const { data } = await cmsService.getBanners(user.companyId);
      if (data.success) {
        setBanners(data.data);
      }
    } catch (err) {
      toast.error('Error loading banners');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (banner) => {
    try {
      const payload = { ...banner, isActive: !banner.isActive };
      await cmsService.updateBanner(user.companyId, banner.id, payload);
      toast.success(`Banner ${payload.isActive ? 'activated' : 'deactivated'}`);
      loadBanners();
    } catch (err) {
      toast.error('Error updating status');
    }
  };

  const handleDelete = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteBanner(user.companyId, id);
      toast.success('Banner deleted');
      loadBanners();
    } catch (err) {
      toast.error('Error deleting banner');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
    }
  };

  const openAdd = () => {
    setFormData({ bannerType: 'Hero', sortOrder: 0, isActive: true, imageUrl: '' });
    setOpenDialog(true);
  };

  const openEdit = (banner) => {
    setFormData({ ...banner });
    setOpenDialog(true);
  };

  const handleImageUpload = async (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folderName', 'Banners');
      const res = await cmsService.uploadMedia(user.companyId, fd);
      if (res.data.success) {
        setFormData(prev => ({ ...prev, [fieldName]: res.data.data.fileUrl }));
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error('Error uploading image');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async () => {
    if (!formData.imageUrl || !formData.bannerType) {
      toast.error('Image URL and Banner Type are required');
      return;
    }
    setIsSaving(true);
    try {
      if (formData.id) {
        await cmsService.updateBanner(user.companyId, formData.id, formData);
      } else {
        await cmsService.saveBanner(user.companyId, formData);
      }
      toast.success('Banner saved successfully');
      setOpenDialog(false);
      loadBanners();
    } catch (err) {
      toast.error('Error saving banner');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Banner Management</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={openAdd}>Add Banner</Button>
      </Box>
      
      <Grid container spacing={3}>
        {banners.length === 0 && (
          <Grid item xs={12}>
            <Box sx={{ p: 5, textAlign: 'center', opacity: 0.5, border: '2px dashed', borderColor: 'divider', borderRadius: 3 }}>
              <Typography variant="body1">No banners found. Create one!</Typography>
            </Box>
          </Grid>
        )}
        {banners.map((row) => (
          <Grid item xs={12} md={6} lg={4} key={row.id}>
            <Card sx={{ borderRadius: 3, overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', border: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ height: 160, position: 'relative', bgcolor: 'action.hover' }}>
                <img 
                  src={row.imageUrl?.startsWith('http') ? row.imageUrl : getFullAssetUrl(row.imageUrl)} 
                  alt={row.title} 
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80';
                  }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                />
                <Box sx={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 0.5 }}>
                  <Chip size="small" color="primary" label={row.bannerType} sx={{ fontWeight: 700 }} />
                </Box>
              </Box>
              <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }} noWrap>{row.title || 'Untitled Banner'}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Sort Order: {row.sortOrder}</Typography>
                
                <Box sx={{ mt: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Chip 
                      label={row.isActive ? 'Active' : 'Inactive'} 
                      size="small" 
                      color={row.isActive ? 'success' : 'default'} 
                      variant="filled" 
                      onClick={() => handleToggle(row)}
                      sx={{ cursor: 'pointer' }}
                    />
                    {row.showOnHomepage && (
                      <Chip label="Home" size="small" color="secondary" variant="outlined" />
                    )}
                  </Box>
                  <Box>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => openEdit(row)} color="primary" size="small" sx={{ border: '1px solid', borderColor: 'primary.light', mr: 1 }}><Edit fontSize="small" /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => setDeleteTarget({ id: row.id, label: row.title || 'Untitled Banner' })} color="error" size="small"><Delete fontSize="small" /></IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #455a64 0%, #78909c 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {formData.id ? '✏️ Edit Banner' : '➕ Add Banner'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ px: 3, pt: 3, pb: 2 }}>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Banner Type</InputLabel>
                <Select
                  value={formData.bannerType || ''}
                  label="Banner Type"
                  onChange={e => setFormData({...formData, bannerType: e.target.value})}
                >
                  <MenuItem value="Homepage Banner">Homepage Banner</MenuItem>
                  <MenuItem value="Offer Banner">Offer Banner</MenuItem>
                  <MenuItem value="Category Banner">Category Banner</MenuItem>
                  <MenuItem value="Dealer Banner">Dealer Banner</MenuItem>
                  <MenuItem value="Customer Banner">Customer Banner</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Sort Order" type="number" value={formData.sortOrder || 0} onChange={e => setFormData({...formData, sortOrder: parseInt(e.target.value) || 0})} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Title (Optional)" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Subtitle (Optional)" value={formData.subtitle || ''} onChange={e => setFormData({...formData, subtitle: e.target.value})} />
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Button variant="outlined" component="label" startIcon={uploadingImg ? <CircularProgress size={20} /> : <CloudUpload />} disabled={uploadingImg}>
                  {uploadingImg ? 'Uploading...' : 'Upload Image'}
                  <input type="file" hidden accept="image/*" onChange={(e) => handleImageUpload(e, 'imageUrl')} />
                </Button>
                {formData.imageUrl && <Avatar src={getFullAssetUrl(formData.imageUrl)} variant="rounded" sx={{ width: 60, height: 40 }} />}
                <TextField sx={{ flex: 1 }} label="Image URL" placeholder="/uploads/cms/..." value={formData.imageUrl || ''} onChange={e => setFormData({...formData, imageUrl: e.target.value})} required />
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Button Text" value={formData.buttonText || ''} onChange={e => setFormData({...formData, buttonText: e.target.value})} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Button URL" value={formData.buttonUrl || ''} onChange={e => setFormData({...formData, buttonUrl: e.target.value})} />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControlLabel
                control={<Switch checked={!!formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} color="primary" />}
                label="Is Active"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControlLabel
                control={<Switch checked={!!formData.showOnHomepage} onChange={e => setFormData({...formData, showOnHomepage: e.target.checked})} color="secondary" />}
                label="Show On Homepage"
              />
            </Grid>
          </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={() => setOpenDialog(false)} variant="outlined" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={isSaving} sx={{ borderRadius: 2 }}>
            {isSaving ? 'Saving...' : 'Save Banner'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Box sx={{ width: 56, height: 56, borderRadius: '50%', bgcolor: 'error.50', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
            <Delete sx={{ color: 'error.main', fontSize: 28 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Confirm Delete</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Are you sure you want to delete <strong>{deleteTarget?.label}</strong>? This action cannot be undone.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button variant="outlined" onClick={() => setDeleteTarget(null)} sx={{ borderRadius: 2, minWidth: 100 }}>Cancel</Button>
            <Button
              variant="contained"
              color="error"
              disabled={isSaving}
              startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Delete />}
              sx={{ borderRadius: 2, minWidth: 100 }}
              onClick={() => handleDelete(deleteTarget.id)}
            >
              {isSaving ? 'Deleting...' : 'Delete'}
            </Button>
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, Switch, FormControlLabel, 
  Grid, TextField, Dialog, DialogTitle, DialogContent, 
  DialogActions, IconButton, Tooltip, CircularProgress,
  Avatar, Card, CardContent, Chip
} from '@mui/material';
import { Edit, Delete, Save, Add, CloudUpload, UploadFile } from '@mui/icons-material';
import { cmsService } from '../../../services/cmsServices';
import { getFullAssetUrl } from '../../../services/api';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

export default function TestimonialsManager() {
  const { user } = useSelector(s => s.caAuth);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingBulk, setUploadingBulk] = useState(false);
  
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({});

  // UI State
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (user?.companyId) loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data } = await cmsService.getTestimonials(user.companyId);
      if (data.success) {
        setItems(data.data);
      }
    } catch (err) {
      toast.error('Error loading testimonials');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (item) => {
    try {
      const payload = { ...item, isActive: !item.isActive };
      await cmsService.updateTestimonial(user.companyId, item.id, payload);
      toast.success(`Testimonial ${payload.isActive ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (err) {
      toast.error('Error updating status');
    }
  };

  const handleDelete = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteTestimonial(user.companyId, id);
      toast.success('Testimonial deleted');
      loadData();
    } catch (err) {
      toast.error('Error deleting testimonial');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folderName', 'Testimonials');
      const res = await cmsService.uploadMedia(user.companyId, fd);
      if (res.data.success) {
        setFormData(prev => ({ ...prev, photoUrl: res.data.data.fileUrl }));
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error('Error uploading image');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleBulkUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingBulk(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet);
      
      let successCount = 0;
      toast.loading(`Uploading ${rows.length} records...`, { id: 'bulk' });
      for (let row of rows) {
        if (!row.CustomerName || !row.TestimonialText) continue;
        const payload = {
          customerName: row.CustomerName,
          designation: row.Designation || '',
          companyName: row.CompanyName || '',
          photoUrl: row.PhotoUrl || '',
          testimonialText: row.TestimonialText,
          sortOrder: parseInt(row.SortOrder) || 0,
          isActive: true
        };
        try {
          await cmsService.saveTestimonial(user.companyId, payload);
          successCount++;
        } catch (ignored) {}
      }
      toast.success(`Successfully uploaded ${successCount} testimonials`, { id: 'bulk' });
      loadData();
    } catch (err) {
      toast.error('Error parsing file', { id: 'bulk' });
    } finally {
      setUploadingBulk(false);
      e.target.value = null;
    }
  };

  const openAdd = () => {
    setFormData({ customerName: '', designation: '', companyName: '', photoUrl: '', testimonialText: '', sortOrder: 0, isActive: true });
    setOpenDialog(true);
  };

  const openEdit = (item) => {
    setFormData({ ...item });
    setOpenDialog(true);
  };

  const downloadSample = () => {
    const sampleData = [
      { CustomerName: 'John Doe', Designation: 'Manager', CompanyName: 'XYZ Corp', TestimonialText: 'Great service!', SortOrder: 1, PhotoUrl: 'https://example.com/photo.jpg' },
      { CustomerName: 'Jane Smith', Designation: 'Owner', CompanyName: 'Smith Garage', TestimonialText: 'High quality parts.', SortOrder: 2, PhotoUrl: '' }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sample");
    XLSX.writeFile(wb, "testimonials_sample.xlsx");
  };

  const handleSave = async () => {
    if (!formData.customerName || formData.customerName.trim() === '' || !formData.testimonialText || formData.testimonialText.trim() === '') {
      toast.error('Name and Testimonial text are required');
      return;
    }
    setIsSaving(true);
    try {
      if (formData.id) {
        await cmsService.updateTestimonial(user.companyId, formData.id, formData);
      } else {
        await cmsService.saveTestimonial(user.companyId, formData);
      }
      toast.success('Testimonial saved');
      setOpenDialog(false);
      loadData();
    } catch (err) {
      toast.error('Error saving testimonial');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Testimonials</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" color="secondary" onClick={downloadSample}>Download Sample</Button>
          <Button variant="outlined" component="label" startIcon={uploadingBulk ? <CircularProgress size={20} /> : <UploadFile />} disabled={uploadingBulk}>
            Bulk Upload (Excel)
            <input type="file" hidden accept=".xlsx, .xls, .csv" onChange={handleBulkUpload} />
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={openAdd}>Add Testimonial</Button>
        </Box>
      </Box>
      
      <Grid container spacing={3}>
        {items.length === 0 && (
          <Grid item xs={12}>
            <Box sx={{ p: 5, textAlign: 'center', opacity: 0.5, border: '2px dashed', borderColor: 'divider', borderRadius: 3 }}>
              <Typography variant="body1">No testimonials found. Add one!</Typography>
            </Box>
          </Grid>
        )}
        {items.map((row) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={row.id}>
            <Card sx={{ 
              height: 320, width: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, overflow: 'hidden',
              border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              transition: 'all 0.2s ease-in-out', position: 'relative',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(0,0,0,0.08)', borderColor: 'primary.main' }
            }}>
              <CardContent sx={{ flexGrow: 1, p: 3, display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Avatar src={getFullAssetUrl(row.photoUrl)} sx={{ width: 56, height: 56 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.customerName}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.designation} {row.companyName && `(${row.companyName})`}
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="body1" sx={{ fontStyle: 'italic', color: 'text.secondary', mb: 2, flex: 1 }}>
                  "{row.testimonialText}"
                </Typography>
              </CardContent>
              <Box sx={{ p: 2, pt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <Chip 
                    label={row.isActive ? 'Active' : 'Inactive'} 
                    size="small" 
                    color={row.isActive ? 'success' : 'default'} 
                    variant="filled" 
                    onClick={() => handleToggle(row)}
                    sx={{ cursor: 'pointer', fontWeight: 600 }}
                  />
                  <Typography variant="caption" color="text.secondary">Sort: {row.sortOrder}</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Tooltip title="Edit">
                    <IconButton onClick={() => openEdit(row)} color="primary" size="small" sx={{ border: '1px solid', borderColor: 'primary.light', mr: 1, bgcolor: 'background.paper' }}><Edit fontSize="small" /></IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton onClick={() => setDeleteTarget({ id: row.id, label: row.customerName })} color="error" size="small" sx={{ bgcolor: 'background.paper' }}><Delete fontSize="small" /></IconButton>
                  </Tooltip>
                </Box>
              </Box>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #455a64 0%, #78909c 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {formData.id ? '✏️ Edit Testimonial' : '➕ Add Testimonial'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ px: 3, pt: 3, pb: 2 }}>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={8}>
              <TextField fullWidth label="Customer Name" value={formData.customerName || ''} onChange={e => setFormData({...formData, customerName: e.target.value})} required />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="Sort Order" type="number" value={formData.sortOrder || 0} onChange={e => setFormData({...formData, sortOrder: parseInt(e.target.value) || 0})} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Designation" value={formData.designation || ''} onChange={e => setFormData({...formData, designation: e.target.value})} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Company Name" value={formData.companyName || ''} onChange={e => setFormData({...formData, companyName: e.target.value})} />
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Button variant="outlined" component="label" startIcon={uploadingImg ? <CircularProgress size={20} /> : <CloudUpload />} disabled={uploadingImg}>
                  {uploadingImg ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" hidden accept="image/*" onChange={handleImageUpload} />
                </Button>
                {formData.photoUrl && <Avatar src={getFullAssetUrl(formData.photoUrl)} variant="rounded" sx={{ width: 40, height: 40 }} />}
                <TextField sx={{ flex: 1 }} label="Photo URL" placeholder="/uploads/cms/..." value={formData.photoUrl || ''} onChange={e => setFormData({...formData, photoUrl: e.target.value})} />
              </Box>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline rows={4} label="Testimonial Text" value={formData.testimonialText || ''} onChange={e => setFormData({...formData, testimonialText: e.target.value})} required />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Switch checked={!!formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} color="primary" />}
                label="Is Active"
              />
            </Grid>
          </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={() => setOpenDialog(false)} variant="outlined" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={isSaving} sx={{ borderRadius: 2 }}>
            {isSaving ? 'Saving...' : 'Save Testimonial'}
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
            Are you sure you want to delete testimonial by <strong>{deleteTarget?.label}</strong>? This action cannot be undone.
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

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, Switch, FormControlLabel, 
  Grid, TextField, Dialog, DialogTitle, DialogContent, 
  DialogActions, IconButton, Tooltip, CircularProgress,
  Accordion, AccordionSummary, AccordionDetails
} from '@mui/material';
import { Edit, Delete, Save, Add, ExpandMore, UploadFile } from '@mui/icons-material';
import { cmsService } from '../../../services/cmsServices';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

export default function FaqsManager() {
  const { user } = useSelector(s => s.caAuth);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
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
      const { data } = await cmsService.getFaqs(user.companyId);
      if (data.success) {
        setItems(data.data.sort((a,b) => a.sortOrder - b.sortOrder));
      }
    } catch (err) {
      toast.error('Error loading FAQs');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (item) => {
    try {
      const payload = { ...item, isActive: !item.isActive };
      await cmsService.updateFaq(user.companyId, item.id, payload);
      toast.success(`FAQ ${payload.isActive ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (err) {
      toast.error('Error updating status');
    }
  };

  const handleDelete = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteFaq(user.companyId, id);
      toast.success('FAQ deleted');
      loadData();
    } catch (err) {
      toast.error('Error deleting FAQ');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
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
      toast.loading(`Uploading ${rows.length} FAQs...`, { id: 'bulk' });
      for (let row of rows) {
        if (!row.Question || !row.Answer) continue;
        const payload = {
          category: row.Category || '',
          question: row.Question,
          answer: row.Answer,
          sortOrder: parseInt(row.SortOrder) || 0,
          isActive: true
        };
        try {
          await cmsService.saveFaq(user.companyId, payload);
          successCount++;
        } catch (ignored) {}
      }
      toast.success(`Successfully uploaded ${successCount} FAQs`, { id: 'bulk' });
      loadData();
    } catch (err) {
      toast.error('Error parsing file', { id: 'bulk' });
    } finally {
      setUploadingBulk(false);
      e.target.value = null;
    }
  };

  const openAdd = () => {
    setFormData({ category: '', question: '', answer: '', sortOrder: 0, isActive: true });
    setOpenDialog(true);
  };

  const openEdit = (item) => {
    setFormData({ ...item });
    setOpenDialog(true);
  };

  const downloadSample = () => {
    const sampleData = [
      { Category: 'General', Question: 'How to order?', Answer: 'Visit our shop page and add items to cart.', SortOrder: 1 },
      { Category: 'Shipping', Question: 'How long does delivery take?', Answer: 'Usually 3-5 business days.', SortOrder: 2 }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sample");
    XLSX.writeFile(wb, "faqs_sample.xlsx");
  };

  const handleSave = async () => {
    if (!formData.question || formData.question.trim() === '' || !formData.answer || formData.answer.trim() === '') {
      toast.error('Question and Answer are required');
      return;
    }
    setIsSaving(true);
    try {
      if (formData.id) {
        await cmsService.updateFaq(user.companyId, formData.id, formData);
      } else {
        await cmsService.saveFaq(user.companyId, formData);
      }
      toast.success('FAQ saved');
      setOpenDialog(false);
      loadData();
    } catch (err) {
      toast.error('Error saving FAQ');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>FAQs</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" color="secondary" onClick={downloadSample}>Download Sample</Button>
          <Button variant="outlined" component="label" startIcon={uploadingBulk ? <CircularProgress size={20} /> : <UploadFile />} disabled={uploadingBulk}>
            Bulk Upload (Excel)
            <input type="file" hidden accept=".xlsx, .xls, .csv" onChange={handleBulkUpload} />
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={openAdd}>Add FAQ</Button>
        </Box>
      </Box>
      
      {items.length === 0 ? (
        <Typography align="center" color="textSecondary" sx={{ py: 5 }}>No FAQs found. Add one above.</Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map((row) => (
            <Accordion key={row.id} sx={{ borderRadius: '12px !important', '&:before': { display: 'none' }, border: '1px solid', borderColor: 'divider', borderLeft: `4px solid ${row.isActive ? '#4caf50' : '#9e9e9e'}`, overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', pr: 2 }}>
                  <Typography sx={{ fontWeight: 600, flex: 1 }}>{row.question}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', width: 120 }}>Cat: {row.category || 'General'}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', width: 80 }}>Order: {row.sortOrder}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mr: 2 }} onClick={(e) => e.stopPropagation()}>
                    <Switch 
                      checked={row.isActive} 
                      onChange={() => handleToggle(row)} 
                      color="primary" 
                      size="small"
                    />
                  </Box>
                  <Tooltip title="Edit">
                    <IconButton onClick={(e) => { e.stopPropagation(); openEdit(row); }} size="small" color="primary" sx={{ border: '1px solid', borderColor: 'primary.light', mr: 1 }}>
                      <Edit fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton onClick={(e) => { e.stopPropagation(); setDeleteTarget({ id: row.id, label: row.question }); }} size="small" color="error">
                      <Delete fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </AccordionSummary>
              <AccordionDetails sx={{ bgcolor: 'background.default', p: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: 'text.secondary' }}>{row.answer}</Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1, overflow: 'hidden' } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #455a64 0%, #78909c 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {formData.id ? '✏️ Edit FAQ' : '➕ Add FAQ'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ px: 3, pt: 3, pb: 2 }}>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={8}>
              <TextField fullWidth label="Category" value={formData.category || ''} onChange={e => setFormData({...formData, category: e.target.value})} placeholder="e.g. Orders, Returns" />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="Sort Order" type="number" value={formData.sortOrder || 0} onChange={e => setFormData({...formData, sortOrder: parseInt(e.target.value) || 0})} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Question" value={formData.question || ''} onChange={e => setFormData({...formData, question: e.target.value})} required />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline rows={4} label="Answer" value={formData.answer || ''} onChange={e => setFormData({...formData, answer: e.target.value})} required />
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
          <Button onClick={() => setOpenDialog(false)} variant="outlined" sx={{ borderRadius: 1 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={isSaving} sx={{ borderRadius: 1 }}>
            {isSaving ? 'Saving...' : 'Save FAQ'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Box sx={{ width: 56, height: 56, borderRadius: '4px', bgcolor: 'error.50', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
            <Delete sx={{ color: 'error.main', fontSize: 28 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Confirm Delete</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Are you sure you want to delete the FAQ <strong>"{deleteTarget?.label}"</strong>? This action cannot be undone.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button variant="outlined" onClick={() => setDeleteTarget(null)} sx={{ borderRadius: 1, minWidth: 100 }}>Cancel</Button>
            <Button
              variant="contained"
              color="error"
              disabled={isSaving}
              startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Delete />}
              sx={{ borderRadius: 1, minWidth: 100 }}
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

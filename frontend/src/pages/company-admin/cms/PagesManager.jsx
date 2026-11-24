import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, Switch, FormControlLabel, 
  Grid, TextField, Dialog, DialogTitle, DialogContent, 
  DialogActions, IconButton, Tooltip, CircularProgress,
  Card, CardContent, Chip, Select, MenuItem, FormControl, 
  InputLabel, Divider, Stack
} from '@mui/material';
import { Edit, Delete, Save, Add, OpenInNew, Navigation, ViewColumn } from '@mui/icons-material';
import { cmsService } from '../../../services/cmsServices';
import toast from 'react-hot-toast';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

export default function PagesManager() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const [pages, setPages] = useState([]);
  const [footerSettings, setFooterSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({});

  // UI State
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (user?.companyId) loadPages();
  }, [user]);

  const loadPages = async () => {
    setLoading(true);
    try {
      const [pagesRes, footerRes] = await Promise.all([
        cmsService.getPages(user.companyId),
        cmsService.getFooterSettings(user.companyId).catch(() => null)
      ]);
      if (pagesRes.data.success) {
        setPages(pagesRes.data.data);
      }
      if (footerRes?.data?.success && footerRes.data.data) {
        setFooterSettings(footerRes.data.data);
      }
    } catch (err) {
      toast.error('Error loading pages');
    } finally {
      setLoading(false);
    }
  };

  const getSectionLabel = (sec) => {
    if (sec === 'col1') return `Col 1: ${footerSettings?.col1Title || 'Get to Know Us'}`;
    if (sec === 'col2') return `Col 2: ${footerSettings?.col2Title || 'Connect with Us'}`;
    if (sec === 'col3') return `Col 3: ${footerSettings?.col3Title || 'Business & Fleet'}`;
    if (sec === 'col4') return `Col 4: ${footerSettings?.col4Title || 'Policies & Help'}`;
    return sec;
  };

  const handleToggle = async (page) => {
    try {
      const payload = { ...page, isActive: !page.isActive };
      await cmsService.updatePage(user.companyId, page.id, payload);
      toast.success(`Page ${payload.isActive ? 'activated' : 'deactivated'}`);
      loadPages();
    } catch (err) {
      toast.error('Error updating status');
    }
  };

  const handleDelete = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deletePage(user.companyId, id);
      toast.success('Page deleted');
      loadPages();
    } catch (err) {
      toast.error('Error deleting page');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
    }
  };

  const openAdd = () => {
    console.log('Opening Add Page dialog');
    setFormData({ 
      title: '', 
      slug: '', 
      content: '', 
      metaTitle: '', 
      metaDescription: '', 
      isActive: true,
      showInHeader: false,
      headerOrder: 0,
      showInFooter: true,
      footerSection: 'col1',
      sortOrder: 1
    });
    setOpenDialog(true);
  };

  const openEdit = (page) => {
    console.log('Opening Edit Page dialog', page.id);
    setFormData({ 
      ...page,
      showInHeader: !!page.showInHeader,
      headerOrder: page.headerOrder ?? 0,
      showInFooter: page.showInFooter !== undefined ? !!page.showInFooter : true,
      footerSection: page.footerSection || 'col1',
      sortOrder: page.sortOrder ?? 0
    });
    setOpenDialog(true);
  };

  const handleSave = async () => {
    if (!formData.title || formData.title.trim() === '' || !formData.slug || formData.slug.trim() === '') {
      toast.error('Title and Slug are required');
      return;
    }
    setIsSaving(true);
    try {
      if (formData.id) {
        await cmsService.updatePage(user.companyId, formData.id, formData);
      } else {
        await cmsService.savePage(user.companyId, formData);
      }
      toast.success('Page saved successfully');
      setOpenDialog(false);
      loadPages();
    } catch (err) {
      toast.error('Error saving page');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Static Pages</Typography>
          <Typography variant="body2" color="text.secondary">
            Create pages and assign them to your Top Header Menu or Footer Columns.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button 
            variant="outlined" 
            startIcon={<ViewColumn />} 
            onClick={() => navigate('/ca/website/footer')}
            sx={{ borderRadius: 2 }}
          >
            Footer Column Titles
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={openAdd} sx={{ borderRadius: 2 }}>
            Add Page
          </Button>
        </Box>
      </Box>
      
      <Grid container spacing={3}>
        {pages.length === 0 && (
          <Grid item xs={12}>
            <Box sx={{ p: 5, textAlign: 'center', opacity: 0.5, border: '2px dashed', borderColor: 'divider', borderRadius: 3 }}>
              <Typography variant="body1">No pages found. Create one!</Typography>
            </Box>
          </Grid>
        )}
        {pages.map((row) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={row.id}>
            <Card sx={{ 
              height: 350, width: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, overflow: 'hidden',
              border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              transition: 'all 0.2s ease-in-out',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(0,0,0,0.08)', borderColor: 'primary.main' }
            }}>
              <CardContent sx={{ flexGrow: 1, p: 2.5, display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                <Box sx={{ mb: 1.5 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }} noWrap>{row.title}</Typography>
                  <Typography variant="body2" color="primary.main" sx={{ mt: 0.5, fontFamily: 'monospace' }}>/{row.slug}</Typography>
                </Box>

                {/* Placement Badges */}
                <Stack direction="row" spacing={0.8} sx={{ mb: 1.5, flexWrap: 'wrap', gap: 0.8 }}>
                  {row.showInHeader ? (
                    <Chip 
                      icon={<Navigation sx={{ fontSize: '13px !important' }} />} 
                      label={`Header #${row.headerOrder || 1}`} 
                      size="small" 
                      color="info" 
                      variant="outlined" 
                      sx={{ fontWeight: 600, fontSize: '0.72rem' }} 
                    />
                  ) : null}
                  {row.showInFooter ? (
                    <Chip 
                      icon={<ViewColumn sx={{ fontSize: '13px !important' }} />} 
                      label={`${getSectionLabel(row.footerSection)} (${row.sortOrder || 0})`} 
                      size="small" 
                      color="secondary" 
                      variant="outlined" 
                      sx={{ fontWeight: 600, fontSize: '0.72rem' }} 
                    />
                  ) : (
                    <Chip label="No Footer" size="small" variant="outlined" sx={{ fontSize: '0.72rem', color: 'text.secondary' }} />
                  )}
                </Stack>

                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 'auto' }}>
                  Last Updated: {new Date(row.updatedAt).toLocaleDateString()}
                </Typography>
              </CardContent>
              <Box sx={{ p: 2, pt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                <Chip 
                  label={row.isActive ? 'Active' : 'Inactive'} 
                  size="small" 
                  color={row.isActive ? 'success' : 'default'} 
                  variant="filled" 
                  onClick={() => handleToggle(row)}
                  sx={{ cursor: 'pointer', fontWeight: 600 }}
                />
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Tooltip title="View Page">
                    <IconButton 
                      component="a" 
                      href={`http://localhost:5176/${row.slug}`} 
                      target="_blank" 
                      color="default" 
                      size="small" 
                      sx={{ mr: 1 }}
                    >
                      <OpenInNew fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit">
                    <IconButton onClick={() => openEdit(row)} color="primary" size="small" sx={{ border: '1px solid', borderColor: 'primary.light', mr: 1, bgcolor: 'background.paper' }}><Edit fontSize="small" /></IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton onClick={() => setDeleteTarget({ id: row.id, label: row.title })} color="error" size="small" sx={{ bgcolor: 'background.paper' }}><Delete fontSize="small" /></IconButton>
                  </Tooltip>
                </Box>
              </Box>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {formData.id ? '✏️ Edit Page & Placement' : '➕ Add Page & Placement'}
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8' }}>
            Configure page content, SEO metadata, and specify whether it appears in Header and which Footer Section.
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ px: 3, pt: 3, pb: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Page Title" value={formData.title || ''} onChange={e => {
                const title = e.target.value;
                const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
                if (!formData.id) {
                  setFormData({...formData, title, slug});
                } else {
                  setFormData({...formData, title});
                }
              }} required />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Slug (URL Segment)" value={formData.slug || ''} onChange={e => setFormData({...formData, slug: e.target.value})} required helperText={`Storefront URL: /${formData.slug || ''}`} />
            </Grid>

            {/* Menu & Navigation Placement Box */}
            <Grid item xs={12}>
              <Box sx={{ p: 2.5, bgcolor: '#f8fafc', borderRadius: 2.5, border: '1px solid #e2e8f0' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#1e293b' }}>
                  🧭 Menu Placement & Section Settings
                </Typography>

                <Grid container spacing={3}>
                  {/* Header Menu Placement */}
                  <Grid item xs={12} md={5}>
                    <FormControlLabel
                      control={<Switch checked={!!formData.showInHeader} onChange={e => setFormData({...formData, showInHeader: e.target.checked})} color="primary" />}
                      label={<Typography variant="body2" fontWeight={600}>Show in Top Header Menu</Typography>}
                    />
                    {formData.showInHeader && (
                      <TextField
                        fullWidth
                        size="small"
                        label="Header Order Position"
                        type="number"
                        sx={{ mt: 1.5 }}
                        value={formData.headerOrder || 0}
                        onChange={e => setFormData({...formData, headerOrder: parseInt(e.target.value) || 0})}
                        helperText="Display position in header navigation bar"
                      />
                    )}
                  </Grid>

                  <Grid item xs={12} md={1} sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
                    <Divider orientation="vertical" />
                  </Grid>

                  {/* Footer Menu Placement */}
                  <Grid item xs={12} md={6}>
                    <FormControlLabel
                      control={<Switch checked={!!formData.showInFooter} onChange={e => setFormData({...formData, showInFooter: e.target.checked})} color="secondary" />}
                      label={<Typography variant="body2" fontWeight={600}>Show in Footer Menu</Typography>}
                    />
                    {formData.showInFooter && (
                      <Box sx={{ mt: 1.5 }}>
                        <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                          <InputLabel>Footer Section / Column</InputLabel>
                          <Select
                            value={formData.footerSection || 'col1'}
                            label="Footer Section / Column"
                            onChange={e => setFormData({...formData, footerSection: e.target.value})}
                          >
                            <MenuItem value="col1">Column 1: {footerSettings?.col1Title || 'Get to Know Us'}</MenuItem>
                            <MenuItem value="col2">Column 2: {footerSettings?.col2Title || 'Connect with Us'}</MenuItem>
                            <MenuItem value="col3">Column 3: {footerSettings?.col3Title || 'Business & Fleet'}</MenuItem>
                            <MenuItem value="col4">Column 4: {footerSettings?.col4Title || 'Policies & Help'}</MenuItem>
                          </Select>
                        </FormControl>
                        <TextField
                          fullWidth
                          size="small"
                          label="Sort Position in Column"
                          type="number"
                          value={formData.sortOrder || 0}
                          onChange={e => setFormData({...formData, sortOrder: parseInt(e.target.value) || 0})}
                          helperText="Link order within this column (1, 2, 3...)"
                        />
                        <Box sx={{ mt: 1, textAlign: 'right' }}>
                          <Link 
                            component="button" 
                            type="button" 
                            variant="caption" 
                            onClick={() => { setOpenDialog(false); navigate('/ca/website/footer'); }}
                            sx={{ color: 'primary.main', textDecoration: 'none', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
                          >
                            ⚙️ Rename or customize column titles
                          </Link>
                        </Box>
                      </Box>
                    )}
                  </Grid>
                </Grid>
              </Box>
            </Grid>

            <Grid item xs={12}>
              <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', fontWeight: 600 }}>Page Content (Rich HTML)</Typography>
              <Box sx={{ 
                '.ql-container': { height: '280px' },
                '.ql-editor': { minHeight: '280px' }
              }}>
                <ReactQuill theme="snow" value={formData.content || ''} onChange={val => setFormData({...formData, content: val})} />
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Meta Title (SEO)" value={formData.metaTitle || ''} onChange={e => setFormData({...formData, metaTitle: e.target.value})} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Meta Description (SEO)" value={formData.metaDescription || ''} onChange={e => setFormData({...formData, metaDescription: e.target.value})} />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Switch checked={!!formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} color="success" />}
                label={<Typography variant="body2" fontWeight={600}>Is Active (Published on Live Site)</Typography>}
              />
            </Grid>
          </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={() => setOpenDialog(false)} variant="outlined" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={isSaving} sx={{ borderRadius: 2 }}>
            {isSaving ? 'Saving...' : 'Save Page'}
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

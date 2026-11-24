// Blogs Manager component for CMS
import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, Switch, FormControlLabel, 
  Grid, TextField, Dialog, DialogTitle, DialogContent, 
  DialogActions, IconButton, Tooltip, CircularProgress,
  Tabs, Tab, Avatar, Select, MenuItem, InputLabel, FormControl, Card, CardContent, Chip
} from '@mui/material';
import { Edit, Delete, Save, Add, CloudUpload, UploadFile } from '@mui/icons-material';
import { cmsService } from '../../../services/cmsServices';
import { getFullAssetUrl } from '../../../services/api';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

function TabPanel(props) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && (<Box sx={{ pt: 3 }}>{children}</Box>)}
    </div>
  );
}

export default function BlogsManager() {
  const { user } = useSelector(s => s.caAuth);
  const [tabIndex, setTabIndex] = useState(0);
  
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  
  const [openCatDialog, setOpenCatDialog] = useState(false);
  const [openPostDialog, setOpenPostDialog] = useState(false);
  
  const [catForm, setCatForm] = useState({});
  const [postForm, setPostForm] = useState({});
  const [uploadingBulk, setUploadingBulk] = useState(false);

  // UI State
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (user?.companyId) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, postRes] = await Promise.all([
        cmsService.getBlogCategories(user.companyId),
        cmsService.getBlogPosts(user.companyId)
      ]);
      if (catRes.data.success) setCategories(catRes.data.data);
      if (postRes.data.success) setPosts(postRes.data.data);
    } catch (err) {
      toast.error('Error loading blogs data');
    } finally {
      setLoading(false);
    }
  };

  // CATEGORY METHODS
  const handleCatToggle = async (cat) => {
    try {
      const payload = { ...cat, isActive: !cat.isActive };
      await cmsService.updateBlogCategory(user.companyId, cat.id, payload);
      toast.success(`Category ${payload.isActive ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (err) { toast.error('Error updating status'); }
  };

  const handleCatDelete = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteBlogCategory(user.companyId, id);
      toast.success('Category deleted');
      loadData();
    } catch (err) { toast.error('Error deleting category'); }
    finally { setIsSaving(false); setDeleteTarget(null); }
  };

  const saveCategory = async () => {
    if (!catForm.categoryName || catForm.categoryName.trim() === '' || !catForm.slug || catForm.slug.trim() === '') return toast.error('Name and Slug required');
    setIsSaving(true);
    try {
      if (catForm.id) await cmsService.updateBlogCategory(user.companyId, catForm.id, catForm);
      else await cmsService.saveBlogCategory(user.companyId, catForm);
      toast.success('Category saved');
      setOpenCatDialog(false);
      loadData();
    } catch (err) { toast.error('Error saving category'); }
    finally { setIsSaving(false); }
  };

  // POST METHODS
  const handlePostToggle = async (post) => {
    try {
      const payload = { ...post, isActive: !post.isActive };
      await cmsService.updateBlogPost(user.companyId, post.id, payload);
      toast.success(`Post ${payload.isActive ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (err) { toast.error('Error updating status'); }
  };

  const handlePostDelete = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteBlogPost(user.companyId, id);
      toast.success('Post deleted');
      loadData();
    } catch (err) { toast.error('Error deleting post'); }
    finally { setIsSaving(false); setDeleteTarget(null); }
  };

  const handleImageUpload = async (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folderName', 'Blogs');
      const res = await cmsService.uploadMedia(user.companyId, fd);
      if (res.data.success) {
        setPostForm(prev => ({ ...prev, [fieldName]: res.data.data.fileUrl }));
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error('Error uploading image');
    } finally {
      setUploadingImg(false);
    }
  };

  const savePost = async () => {
    if (!postForm.title || postForm.title.trim() === '' || !postForm.slug || postForm.slug.trim() === '') return toast.error('Title and Slug required');
    setIsSaving(true);
    try {
      if (postForm.id) await cmsService.updateBlogPost(user.companyId, postForm.id, postForm);
      else await cmsService.saveBlogPost(user.companyId, postForm);
      toast.success('Post saved');
      setOpenPostDialog(false);
      loadData();
    } catch (err) { toast.error('Error saving post'); }
    finally { setIsSaving(false); }
  };

  const downloadSample = () => {
    const sampleData = [
      { Title: 'My First Blog', Slug: 'my-first-blog', CategoryName: 'Maintenance', ShortDescription: 'Brief intro...', Content: '<h1>Hello World</h1>', Tags: 'news, update', FeatureImageUrl: '', PublishedDate: '2026-06-11' },
      { Title: 'Automotive Trends', Slug: 'auto-trends', CategoryName: 'Industry News', ShortDescription: 'What is new...', Content: '<p>Content here...</p>', Tags: 'trends, auto', FeatureImageUrl: '', PublishedDate: '' }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sample");
    XLSX.writeFile(wb, "blogs_sample.xlsx");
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
      toast.loading(`Uploading ${rows.length} blogs...`, { id: 'bulk' });
      for (let row of rows) {
        if (!row.Title || !row.Slug) continue;

        // Lookup Category ID by Name
        let categoryId = null;
        if (row.CategoryName) {
            const foundCat = categories.find(c => c.categoryName.toLowerCase() === row.CategoryName.trim().toLowerCase());
            if (foundCat) categoryId = foundCat.id;
        }

        const payload = {
          categoryId: categoryId,
          title: row.Title,
          slug: row.Slug,
          shortDescription: row.ShortDescription || '',
          content: row.Content || '',
          featureImageUrl: row.FeatureImageUrl || '',
          tags: row.Tags || '',
          publishedDate: row.PublishedDate || null,
          isActive: true
        };
        try {
          await cmsService.saveBlogPost(user.companyId, payload);
          successCount++;
        } catch (ignored) {}
      }
      toast.success(`Successfully uploaded ${successCount} blogs`, { id: 'bulk' });
      loadData();
    } catch (err) {
      toast.error('Error parsing file', { id: 'bulk' });
    } finally {
      setUploadingBulk(false);
      e.target.value = null;
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>Blog Management</Typography>
      
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabIndex} onChange={(e, val) => setTabIndex(val)}>
          <Tab label="Blog Posts" />
          <Tab label="Categories" />
        </Tabs>
      </Box>

      {/* POSTS TAB */}
      <TabPanel value={tabIndex} index={0}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">All Posts</Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant="outlined" color="secondary" onClick={downloadSample}>Download Sample</Button>
            <Button variant="outlined" component="label" startIcon={uploadingBulk ? <CircularProgress size={20} /> : <UploadFile />} disabled={uploadingBulk}>
              Bulk Upload (Excel)
              <input type="file" hidden accept=".xlsx, .xls, .csv" onChange={handleBulkUpload} />
            </Button>
            <Button variant="contained" startIcon={<Add />} onClick={() => { setPostForm({ title:'', slug:'', isActive: true }); setOpenPostDialog(true); }}>Add Post</Button>
          </Box>
        </Box>
        <Grid container spacing={3}>
          {posts.length === 0 && (
            <Grid item xs={12}>
              <Box sx={{ p: 5, textAlign: 'center', opacity: 0.5, border: '2px dashed', borderColor: 'divider', borderRadius: 3 }}>
                <Typography variant="body1">No posts found. Create one!</Typography>
              </Box>
            </Grid>
          )}
          {posts.map(row => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={row.id}>
              <Card sx={{ 
                height: 320, width: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, overflow: 'hidden',
                border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                transition: 'all 0.2s ease-in-out',
                '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(0,0,0,0.08)', borderColor: 'primary.main' }
              }}>
                <Box sx={{ height: 160, width: '100%', position: 'relative', bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
                  {row.featureImageUrl ? (
                    <img src={getFullAssetUrl(row.featureImageUrl)} alt={row.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography color="text.secondary">No Image</Typography>
                    </Box>
                  )}
                  <Box sx={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 0.5 }}>
                    {row.categoryName && <Chip size="small" color="primary" label={row.categoryName} sx={{ fontWeight: 700 }} />}
                  </Box>
                </Box>
                <CardContent sx={{ flexGrow: 1, p: 2.5, display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }} noWrap>{row.title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {row.publishedDate ? `Published: ${new Date(row.publishedDate).toLocaleDateString()}` : 'Draft'}
                  </Typography>
                </CardContent>
                <Box sx={{ p: 2, pt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                  <Chip 
                    label={row.isActive ? 'Active' : 'Inactive'} 
                    size="small" 
                    color={row.isActive ? 'success' : 'default'} 
                    variant="filled" 
                    onClick={() => handlePostToggle(row)}
                    sx={{ cursor: 'pointer', fontWeight: 600 }}
                  />
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => { setPostForm({...row}); setOpenPostDialog(true); }} color="primary" size="small" sx={{ border: '1px solid', borderColor: 'primary.light', mr: 1, bgcolor: 'background.paper' }}><Edit fontSize="small" /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => setDeleteTarget({ type: 'post', id: row.id, label: row.title })} color="error" size="small" sx={{ bgcolor: 'background.paper' }}><Delete fontSize="small" /></IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      </TabPanel>

      {/* CATEGORIES TAB */}
      <TabPanel value={tabIndex} index={1}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Categories</Typography>
          <Button variant="contained" startIcon={<Add />} onClick={() => { setCatForm({ categoryName:'', slug:'', isActive: true }); setOpenCatDialog(true); }}>Add Category</Button>
        </Box>
        <Grid container spacing={3}>
          {categories.length === 0 && (
            <Grid item xs={12}>
              <Box sx={{ p: 5, textAlign: 'center', opacity: 0.5, border: '2px dashed', borderColor: 'divider', borderRadius: 3 }}>
                <Typography variant="body1">No categories found. Create one!</Typography>
              </Box>
            </Grid>
          )}
          {categories.map(row => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={row.id}>
              <Card sx={{ 
                height: 320, width: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, overflow: 'hidden',
                border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                transition: 'all 0.2s ease-in-out',
                '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(0,0,0,0.08)', borderColor: 'primary.main' }
              }}>
                <CardContent sx={{ flexGrow: 1, p: 2.5, display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }} noWrap>{row.categoryName}</Typography>
                  <Typography variant="body2" color="primary.main" sx={{ mt: 0.5, mb: 2, fontFamily: 'monospace' }}>/{row.slug}</Typography>
                </CardContent>
                <Box sx={{ p: 2, pt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                  <Chip 
                    label={row.isActive ? 'Active' : 'Inactive'} 
                    size="small" 
                    color={row.isActive ? 'success' : 'default'} 
                    variant="filled" 
                    onClick={() => handleCatToggle(row)}
                    sx={{ cursor: 'pointer', fontWeight: 600 }}
                  />
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => { setCatForm({...row}); setOpenCatDialog(true); }} color="primary" size="small" sx={{ border: '1px solid', borderColor: 'primary.light', mr: 1, bgcolor: 'background.paper' }}><Edit fontSize="small" /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => setDeleteTarget({ type: 'cat', id: row.id, label: row.categoryName })} color="error" size="small" sx={{ bgcolor: 'background.paper' }}><Delete fontSize="small" /></IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      </TabPanel>

      {/* CATEGORY DIALOG */}
      <Dialog open={openCatDialog} onClose={() => setOpenCatDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #455a64 0%, #78909c 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {catForm.id ? '✏️ Edit Category' : '➕ Add Category'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ px: 3, pt: 3, pb: 2 }}>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField fullWidth label="Category Name" value={catForm.categoryName || ''} onChange={e => {
                  const name = e.target.value;
                  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
                  if (!catForm.id) setCatForm({...catForm, categoryName: name, slug});
                  else setCatForm({...catForm, categoryName: name});
                }} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Slug" value={catForm.slug || ''} onChange={e => setCatForm({...catForm, slug: e.target.value})} />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel control={<Switch checked={!!catForm.isActive} onChange={e => setCatForm({...catForm, isActive: e.target.checked})} />} label="Active" />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={() => setOpenCatDialog(false)} variant="outlined" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button variant="contained" onClick={saveCategory} startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={isSaving} sx={{ borderRadius: 2 }}>
            {isSaving ? 'Saving...' : 'Save Category'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* POST DIALOG */}
      <Dialog open={openPostDialog} onClose={() => setOpenPostDialog(false)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #455a64 0%, #78909c 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {postForm.id ? '✏️ Edit Post' : '➕ Add Post'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ px: 3, pt: 3, pb: 2 }}>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={8}>
                <TextField fullWidth label="Post Title" value={postForm.title || ''} onChange={e => {
                  const title = e.target.value;
                  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
                  if (!postForm.id) setPostForm({...postForm, title, slug});
                  else setPostForm({...postForm, title});
                }} />
              </Grid>
              <Grid item xs={12} md={4}>
                <FormControl fullWidth>
                  <InputLabel>Category</InputLabel>
                  <Select value={postForm.categoryId || ''} label="Category" onChange={e => setPostForm({...postForm, categoryId: e.target.value})}>
                    <MenuItem value=""><em>None</em></MenuItem>
                    {categories.map(c => <MenuItem key={c.id} value={c.id}>{c.categoryName}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Slug" value={postForm.slug || ''} onChange={e => setPostForm({...postForm, slug: e.target.value})} />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth type="date" label="Published Date" InputLabelProps={{ shrink: true }} value={postForm.publishedDate ? postForm.publishedDate.split('T')[0] : ''} onChange={e => setPostForm({...postForm, publishedDate: e.target.value})} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Short Description" multiline rows={2} value={postForm.shortDescription || ''} onChange={e => setPostForm({...postForm, shortDescription: e.target.value})} />
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block' }}>Content</Typography>
                <Box sx={{ '.ql-container': { height: '250px' }, '.ql-editor': { minHeight: '250px' } }}>
                  <ReactQuill theme="snow" value={postForm.content || ''} onChange={val => setPostForm({...postForm, content: val})} />
                </Box>
              </Grid>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Button variant="outlined" component="label" startIcon={uploadingImg ? <CircularProgress size={20} /> : <CloudUpload />} disabled={uploadingImg}>
                    {uploadingImg ? 'Uploading...' : 'Upload Image'}
                    <input type="file" hidden accept="image/*" onChange={(e) => handleImageUpload(e, 'featureImageUrl')} />
                  </Button>
                  {postForm.featureImageUrl && <Avatar src={getFullAssetUrl(postForm.featureImageUrl)} variant="rounded" sx={{ width: 60, height: 40 }} />}
                  <TextField sx={{ flex: 1 }} label="Feature Image URL" value={postForm.featureImageUrl || ''} onChange={e => setPostForm({...postForm, featureImageUrl: e.target.value})} />
                </Box>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Tags (comma separated)" value={postForm.tags || ''} onChange={e => setPostForm({...postForm, tags: e.target.value})} />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel control={<Switch checked={!!postForm.isActive} onChange={e => setPostForm({...postForm, isActive: e.target.checked})} />} label="Active" />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={() => setOpenPostDialog(false)} variant="outlined" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button variant="contained" onClick={savePost} startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={isSaving} sx={{ borderRadius: 2 }}>
            {isSaving ? 'Saving...' : 'Save Post'}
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
              onClick={() => {
                if (deleteTarget?.type === 'cat') handleCatDelete(deleteTarget.id);
                else if (deleteTarget?.type === 'post') handlePostDelete(deleteTarget.id);
              }}
            >
              {isSaving ? 'Deleting...' : 'Delete'}
            </Button>
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
}

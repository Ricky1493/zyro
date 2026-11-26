import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, Grid, Dialog, DialogTitle, 
  DialogContent, DialogActions, IconButton, CircularProgress,
  Card, CardMedia, CardContent, CardActions, TextField
} from '@mui/material';
import { Delete, ContentCopy, CloudUpload } from '@mui/icons-material';
import { cmsService } from '../../../services/cmsServices';
import { getFullAssetUrl } from '../../../services/api';
import toast from 'react-hot-toast';

export default function MediaLibraryManager() {
  const { user } = useSelector(s => s.caAuth);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [openUpload, setOpenUpload] = useState(false);
  const [file, setFile] = useState(null);
  const [folderName, setFolderName] = useState('General');
  const [uploading, setUploading] = useState(false);

  // UI State
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (user?.companyId) loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data } = await cmsService.getMediaLibrary(user.companyId);
      if (data.success) {
        setItems(data.data);
      }
    } catch (err) {
      toast.error('Error loading media');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setIsDeleting(true);
    try {
      await cmsService.deleteMedia(user.companyId, id);
      toast.success('Media deleted');
      loadData();
    } catch (err) {
      toast.error('Error deleting media');
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return toast.error('Please select a file');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folderName', folderName);
      
      await cmsService.uploadMedia(user.companyId, formData);
      toast.success('File uploaded');
      setOpenUpload(false);
      setFile(null);
      loadData();
    } catch (err) {
      toast.error('Error uploading file');
    } finally {
      setUploading(false);
    }
  };

  const copyUrl = (url) => {
    navigator.clipboard.writeText(url);
    toast.success('URL copied to clipboard');
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Media Library</Typography>
        <Button variant="contained" startIcon={<CloudUpload />} onClick={() => setOpenUpload(true)}>Upload Media</Button>
      </Box>
      
      {items.length === 0 ? (
        <Typography align="center" color="textSecondary" sx={{ py: 5 }}>No media found.</Typography>
      ) : (
        <Grid container spacing={3}>
          {items.map((item) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={item.id}>
            <Card sx={{ 
              height: 320, width: '100%', display: 'flex', flexDirection: 'column', borderRadius: 1, overflow: 'hidden',
              border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              transition: 'all 0.2s ease-in-out',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(0,0,0,0.08)', borderColor: 'primary.main' }
            }}>
              <CardMedia
                component="img"
                height="160"
                image={getFullAssetUrl(item.fileUrl)}
                alt={item.fileName}
                sx={{ width: '100%', objectFit: 'contain', bgcolor: 'action.hover', p: 2, borderBottom: '1px solid', borderColor: 'divider' }}
                onError={(e) => { e.target.src = 'https://via.placeholder.com/160?text=No+Preview'; }}
              />
              <CardContent sx={{ flexGrow: 1, p: 2.5, display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }} noWrap title={item.fileName}>{item.fileName}</Typography>
                <Typography variant="caption" color="textSecondary" sx={{ mt: 'auto', display: 'block', mb: 0.5 }}>
                  📁 {item.folderName || 'General'}
                </Typography>
                <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                  {item.fileType} • {(item.sizeBytes / 1024).toFixed(1)} KB
                </Typography>
              </CardContent>
              <Box sx={{ p: 2, pt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                <Button size="small" variant="outlined" sx={{ borderRadius: 1 }} startIcon={<ContentCopy fontSize="small" />} onClick={() => copyUrl(item.fileUrl)}>Copy URL</Button>
                <IconButton size="small" color="error" sx={{ bgcolor: 'background.paper' }} onClick={() => setDeleteTarget({ id: item.id, label: item.fileName })}>
                  <Delete fontSize="small" />
                </IconButton>
              </Box>
            </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={openUpload} onClose={() => setOpenUpload(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1, overflow: 'hidden' } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #455a64 0%, #78909c 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            ☁️ Upload Media
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ px: 3, pt: 3, pb: 2 }}>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <Button variant="outlined" component="label" fullWidth sx={{ py: 4, borderStyle: 'dashed', borderRadius: 1, borderWidth: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <CloudUpload sx={{ fontSize: 40, color: 'text.secondary' }} />
                <Typography variant="body1" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  {file ? file.name : "Click to Select File"}
                </Typography>
                {!file && <Typography variant="body2" color="text.secondary">Images, Videos, or PDFs</Typography>}
                <input type="file" hidden onChange={(e) => setFile(e.target.files[0])} accept="image/*,video/*,application/pdf" />
              </Button>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Folder Name (Optional)" value={folderName} onChange={e => setFolderName(e.target.value)} helperText="Organize files by folder name" />
            </Grid>
          </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={() => setOpenUpload(false)} disabled={uploading} variant="outlined" sx={{ borderRadius: 1 }}>Cancel</Button>
          <Button variant="contained" onClick={handleUpload} disabled={uploading || !file} startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <CloudUpload />} sx={{ borderRadius: 1 }}>
            {uploading ? 'Uploading...' : 'Upload'}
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
            Are you sure you want to delete the file <strong>"{deleteTarget?.label}"</strong>? This action cannot be undone.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button variant="outlined" onClick={() => setDeleteTarget(null)} sx={{ borderRadius: 1, minWidth: 100 }}>Cancel</Button>
            <Button
              variant="contained"
              color="error"
              disabled={isDeleting}
              startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : <Delete />}
              sx={{ borderRadius: 1, minWidth: 100 }}
              onClick={() => handleDelete(deleteTarget.id)}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
}

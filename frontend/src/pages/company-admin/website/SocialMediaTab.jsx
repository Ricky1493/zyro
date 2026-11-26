import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, CircularProgress, 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Switch, FormControlLabel
} from '@mui/material';
import { Share, Add, Edit, Delete } from '@mui/icons-material';
import { phase7WebsiteService } from '../../../services/apiServices';
import toast from 'react-hot-toast';

export default function SocialMediaTab() {
  const { user } = useSelector(s => s.caAuth);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [formData, setFormData] = useState({ platform: '', url: '', isActive: true });

  useEffect(() => {
    if (user?.companyId) loadLinks();
  }, [user]);

  const loadLinks = async () => {
    setLoading(true);
    try {
      const { data } = await phase7WebsiteService.getSocialMediaLinks(user.companyId);
      if (data.success) setLinks(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (link = null) => {
    if (link) {
      setEditingId(link.id);
      setFormData({ platform: link.platform, url: link.url, isActive: link.isActive });
    } else {
      setEditingId(null);
      setFormData({ platform: '', url: '', isActive: true });
    }
    setOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        await phase7WebsiteService.updateSocialMediaLink(user.companyId, editingId, formData);
      } else {
        await phase7WebsiteService.createSocialMediaLink(user.companyId, formData);
      }
      setOpen(false);
      loadLinks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving social media link');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this link?')) return;
    try {
      await phase7WebsiteService.deleteSocialMediaLink(user.companyId, id);
      loadLinks();
    } catch (err) {
      toast.error('Error deleting link');
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Share fontSize="small" color="primary" /> Social Media Links
        </Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>
          Add Link
        </Button>
      </Box>

      <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #eee', borderRadius: 1 }}>
        <Table>
          <TableHead sx={{ bgcolor: '#fafafa' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Platform</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>URL</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {links.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>No social media links added.</TableCell>
              </TableRow>
            ) : links.map((row) => (
              <TableRow key={row.id}>
                <TableCell sx={{ fontWeight: 500 }}>{row.platform}</TableCell>
                <TableCell sx={{ color: 'primary.main' }}>
                  <a href={row.url} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                    {row.url}
                  </a>
                </TableCell>
                <TableCell>{row.isActive ? 'Active' : 'Inactive'}</TableCell>
                <TableCell align="right">
                  <IconButton size="small" onClick={() => handleOpen(row)}><Edit fontSize="small" /></IconButton>
                  <IconButton size="small" color="error" onClick={() => handleDelete(row.id)}><Delete fontSize="small" /></IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Link' : 'Add Link'}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField 
              label="Platform (e.g. Facebook, Twitter, LinkedIn)" value={formData.platform} 
              onChange={e => setFormData({ ...formData, platform: e.target.value })} 
              fullWidth size="small" required
              disabled={!!editingId}
            />
            <TextField 
              label="URL" value={formData.url} 
              onChange={e => setFormData({ ...formData, url: e.target.value })} 
              fullWidth size="small" required
            />
            <FormControlLabel
              control={<Switch checked={formData.isActive} onChange={e => setFormData({ ...formData, isActive: e.target.checked })} />}
              label="Active"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!formData.platform || !formData.url}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Button, Paper, List, ListItem, ListItemText, 
  IconButton, TextField, Dialog, DialogTitle, DialogContent, 
  DialogActions, Switch, FormControlLabel, Tabs, Tab, Divider, Chip,
  MenuItem as MuiMenuItem, Select, FormControl, InputLabel, CircularProgress
} from '@mui/material';
import { Edit, Delete, Add, KeyboardArrowUp, KeyboardArrowDown, Link as LinkIcon, OpenInNew, SubdirectoryArrowRight } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { cmsService } from '../../../services/apiServices';

export default function NavigationMenuManager() {
  const [tabValue, setTabValue] = useState(0);
  const [menus, setMenus] = useState([
    { id: 1, type: 'header', label: 'Home', url: '/', newTab: false, order: 1, parentId: null },
    { id: 2, type: 'header', label: 'About Us', url: '/about', newTab: false, order: 2, parentId: null },
    { id: 3, type: 'header', label: 'Products', url: '/products', newTab: false, order: 3, parentId: null },
    { id: 4, type: 'header', label: 'Contact', url: '/contact', newTab: false, order: 4, parentId: null },
    { id: 5, type: 'footer', label: 'Privacy Policy', url: '/privacy', newTab: false, order: 1, parentId: null },
    { id: 6, type: 'footer', label: 'Terms of Service', url: '/terms', newTab: false, order: 2, parentId: null },
  ]);

  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user } = useSelector(s => s.caAuth);

  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (user?.companyId) {
      fetchPages();
      fetchMenus();
    }
  }, [user]);

  const fetchMenus = async () => {
    try {
      setLoading(true);
      const res = await cmsService.getMenus(user.companyId);
      if (res.data?.success && res.data.data && res.data.data.length > 0) {
        setMenus(res.data.data);
      } else if (res.data?.success && res.data.data && res.data.data.length === 0) {
        setMenus([]); // Use empty if empty from server
      }
    } catch (err) {
      console.error('Failed to fetch menus', err);
    } finally {
      setLoading(false);
    }
  };

  const syncMenusWithServer = async (newMenus) => {
    try {
      await cmsService.saveMenus(user.companyId, newMenus);
    } catch (err) {
      toast.error('Failed to sync menus with server');
    }
  };

  const fetchPages = async () => {
    try {
      setLoading(true);
      const res = await cmsService.getPages(user.companyId);
      if (res.data?.success && res.data.data) {
        setPages(res.data.data);
      }
    } catch (err) {
      console.error(err);
      // Dummy data fallback
      setPages([
        { id: 1, title: 'Home', slug: 'home' },
        { id: 2, title: 'About', slug: 'about' },
        { id: 3, title: 'Contact', slug: 'contact' },
        { id: 4, title: 'Privacy Policy', slug: 'privacy-policy' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => setTabValue(newValue);

  const openAdd = () => {
    setFormData({ label: '', url: '', newTab: false, type: tabValue === 0 ? 'header' : 'footer', parentId: null });
    setOpenDialog(true);
  };

  const openEdit = (item) => {
    setFormData({ ...item });
    setOpenDialog(true);
  };

  const handleSave = () => {
    if (!formData.label || !formData.url) {
      toast.error('Label and URL are required');
      return;
    }
    
    let updatedMenus = menus;
    if (formData.id) {
      updatedMenus = menus.map(m => m.id === formData.id ? formData : m);
      setMenus(updatedMenus);
      toast.success('Menu item updated');
    } else {
      const parentId = formData.parentId || null;
      const siblings = menus.filter(m => m.type === formData.type && m.parentId === parentId);
      const maxOrder = Math.max(0, ...siblings.map(m => m.order));
      const newItem = { ...formData, id: crypto.randomUUID(), order: maxOrder + 1, parentId };
      updatedMenus = [...menus, newItem];
      setMenus(updatedMenus);
      toast.success('Menu item added');
    }
    setOpenDialog(false);
    syncMenusWithServer(updatedMenus);
  };

  const handleDelete = (id) => {
    // Delete item and its children
    const newMenus = menus.filter(m => m.id !== id && m.parentId !== id);
    setMenus(newMenus);
    toast.success('Menu item removed');
    syncMenusWithServer(newMenus);
  };

  const moveItem = (item, direction) => {
    const siblings = menus.filter(m => m.type === item.type && m.parentId === item.parentId).sort((a, b) => a.order - b.order);
    const index = siblings.findIndex(m => m.id === item.id);
    if ((direction === -1 && index === 0) || (direction === 1 && index === siblings.length - 1)) return;
    
    const itemToSwap = siblings[index + direction];
    
    const newMenus = menus.map(m => {
      if (m.id === item.id) return { ...m, order: itemToSwap.order };
      if (m.id === itemToSwap.id) return { ...m, order: item.order };
      return m;
    });

    setMenus(newMenus);
    syncMenusWithServer(newMenus);
  };

  const handleAddAllPages = () => {
    const existingUrls = menus.filter(m => m.type === (tabValue === 0 ? 'header' : 'footer')).map(m => m.url);
    const pagesToAdd = pages.filter(p => !existingUrls.includes(`/${p.slug}`));
    
    if (pagesToAdd.length === 0) {
      toast.success('All pages are already in the menu.');
      return;
    }

    const type = tabValue === 0 ? 'header' : 'footer';
    const rootSiblings = menus.filter(m => m.type === type && !m.parentId);
    let maxOrder = Math.max(0, ...rootSiblings.map(m => m.order));

    const newMenuItems = pagesToAdd.map((p, index) => ({
      id: crypto.randomUUID() + index,
      type: type,
      parentId: null,
      label: p.title,
      url: `/${p.slug}`,
      newTab: false,
      order: maxOrder + index + 1
    }));

    const updatedMenus = [...menus, ...newMenuItems];
    setMenus(updatedMenus);
    toast.success(`Added ${pagesToAdd.length} pages to the menu.`);
    syncMenusWithServer(updatedMenus);
  };

  const currentType = tabValue === 0 ? 'header' : 'footer';
  
  // Build hierarchy for rendering
  const currentMenus = menus.filter(m => m.type === currentType);
  const rootMenus = currentMenus.filter(m => !m.parentId).sort((a, b) => a.order - b.order);
  
  const getChildren = (parentId) => currentMenus.filter(m => m.parentId === parentId).sort((a, b) => a.order - b.order);

  const renderMenuItem = (item, depth = 0) => {
    const children = getChildren(item.id);
    const siblings = currentMenus.filter(m => m.parentId === item.parentId).sort((a, b) => a.order - b.order);
    const index = siblings.findIndex(m => m.id === item.id);
    
    return (
      <React.Fragment key={item.id}>
        <ListItem 
          sx={{ 
            bgcolor: depth === 0 ? 'background.paper' : 'background.default', 
            mb: 1, 
            ml: 2 + (depth * 4), 
            mr: 2,
            mt: depth === 0 && index === 0 ? 2 : 0,
            borderRadius: 1, 
            border: '1px solid', 
            borderColor: 'divider',
            '&:hover': { borderColor: 'primary.main', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
            transition: 'all 0.2s'
          }}
        >
          {depth > 0 && <SubdirectoryArrowRight sx={{ color: 'text.disabled', mr: 2 }} />}
          
          <Box sx={{ display: 'flex', flexDirection: 'column', mr: 2 }}>
            <IconButton size="small" disabled={index === 0} onClick={() => moveItem(item, -1)}>
              <KeyboardArrowUp fontSize="small" />
            </IconButton>
            <IconButton size="small" disabled={index === siblings.length - 1} onClick={() => moveItem(item, 1)}>
              <KeyboardArrowDown fontSize="small" />
            </IconButton>
          </Box>
          
          <ListItemText 
            primary={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography sx={{ fontWeight: 600, fontSize: depth === 0 ? '1rem' : '0.9rem' }}>{item.label}</Typography>
                {item.newTab && <Chip label="New Tab" size="small" color="info" variant="outlined" sx={{ height: 20, fontSize: '0.7rem' }} />}
              </Box>
            }
            secondary={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5, color: 'text.secondary' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <LinkIcon sx={{ fontSize: 14 }} />
                  <Typography variant="caption">{item.url}</Typography>
                </Box>
                {item.parentId && (
                  <Chip 
                    label={`Parent: ${currentMenus.find(m => m.id === item.parentId)?.label || 'Unknown'}`} 
                    size="small" 
                    variant="outlined" 
                    sx={{ height: 20, fontSize: '0.65rem', color: 'text.secondary' }} 
                  />
                )}
              </Box>
            }
          />
          
          <Box>
            <IconButton color="primary" onClick={() => openEdit(item)} sx={{ mr: 1, bgcolor: 'primary.50' }}>
              <Edit fontSize="small" />
            </IconButton>
            <IconButton color="error" onClick={() => handleDelete(item.id)} sx={{ bgcolor: 'error.50' }}>
              <Delete fontSize="small" />
            </IconButton>
          </Box>
        </ListItem>
        {children.map(child => renderMenuItem(child, depth + 1))}
      </React.Fragment>
    );
  };

  const handlePageSelect = (e) => {
    const slug = e.target.value;
    if (slug) {
      const page = pages.find(p => p.slug === slug);
      setFormData({ 
        ...formData, 
        url: `/${slug}`, 
        label: formData.label || (page ? page.title : '') 
      });
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 900, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>Navigation Menu Builder</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" onClick={handleAddAllPages} sx={{ borderRadius: 1 }}>
            Add All Pages
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={openAdd} sx={{ borderRadius: 1 }}>
            Add Link
          </Button>
        </Box>
      </Box>

      <Paper sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }} elevation={0}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Header Menu" sx={{ fontWeight: 600 }} />
            <Tab label="Footer Menu" sx={{ fontWeight: 600 }} />
          </Tabs>
        </Box>

        <List sx={{ p: 0, bgcolor: 'background.default', minHeight: 400 }}>
          {rootMenus.length === 0 && (
            <Box sx={{ p: 5, textAlign: 'center', color: 'text.secondary' }}>
              <Typography>No menu items added to the {currentType} yet.</Typography>
            </Box>
          )}
          {rootMenus.map(item => renderMenuItem(item))}
        </List>
      </Paper>

      {/* Add / Edit Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          {formData.id ? 'Edit Menu Item' : 'Add Menu Item'}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
            
            <FormControl fullWidth>
              <InputLabel>Parent Menu (Optional)</InputLabel>
              <Select
                value={formData.parentId || ''}
                label="Parent Menu (Optional)"
                onChange={e => setFormData({ ...formData, parentId: e.target.value === '' ? null : e.target.value })}
              >
                <MuiMenuItem value=""><em>None (Root Level)</em></MuiMenuItem>
                {rootMenus.filter(m => m.id !== formData.id).map(m => (
                  <MuiMenuItem key={m.id} value={m.id}>{m.label}</MuiMenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Link to Existing Page</InputLabel>
              <Select
                value=""
                label="Link to Existing Page"
                onChange={handlePageSelect}
                disabled={loading}
              >
                <MuiMenuItem value="" disabled><em>Select a page...</em></MuiMenuItem>
                {pages.map(p => (
                  <MuiMenuItem key={p.id} value={p.slug}>{p.title}</MuiMenuItem>
                ))}
              </Select>
            </FormControl>

            <Divider>OR</Divider>

            <TextField 
              fullWidth 
              label="Custom URL / Link" 
              placeholder="e.g. /about or https://google.com"
              value={formData.url || ''} 
              onChange={e => setFormData({...formData, url: e.target.value})} 
            />

            <TextField 
              fullWidth 
              label="Menu Label" 
              placeholder="e.g. About Us"
              value={formData.label || ''} 
              onChange={e => setFormData({...formData, label: e.target.value})} 
            />
            
            <FormControlLabel
              control={<Switch checked={!!formData.newTab} onChange={e => setFormData({...formData, newTab: e.target.checked})} color="primary" />}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  Open link in new tab <OpenInNew sx={{ fontSize: 16, color: 'text.secondary' }} />
                </Box>
              }
            />
          </Box>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenDialog(false)} variant="outlined" sx={{ borderRadius: 1 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} sx={{ borderRadius: 1 }}>Save Menu Item</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

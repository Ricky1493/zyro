import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, FormControlLabel, Switch, CircularProgress, IconButton
} from '@mui/material';
import { Close } from '@mui/icons-material';
import { useSelector, useDispatch } from 'react-redux';
import { caRoleService } from '../../../services/companyAdminServices';
import { fetchRoles } from '../../../redux/slices/roleSlice';
import toast from 'react-hot-toast';

const INITIAL_STATE = {
  id: 0,
  roleName: '',
  description: '',
  isActive: true,
};

export default function RoleModal({ open, onClose, editData }) {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editData) {
      setFormData({
        id: editData.id || 0,
        roleName: editData.roleName || '',
        description: editData.description || '',
        isActive: editData.isActive ?? true,
      });
    } else {
      setFormData(INITIAL_STATE);
    }
  }, [editData, open]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await caRoleService.save(user.companyId, formData);
      dispatch(fetchRoles(user.companyId));
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save role');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {formData.id === 0 ? 'Create Role' : 'Edit Role'}
        <IconButton onClick={onClose} size="small"><Close /></IconButton>
      </DialogTitle>
      
      <form onSubmit={handleSubmit}>
        <DialogContent dividers sx={{ display: 'flex', flexDir: 'column', gap: 2 }}>
          <TextField 
            fullWidth 
            label="Role Name" 
            name="roleName" 
            value={formData.roleName} 
            onChange={handleChange} 
            required 
            sx={{ mb: 2 }}
          />
          <TextField 
            fullWidth 
            label="Description" 
            name="description" 
            value={formData.description} 
            onChange={handleChange} 
            multiline 
            rows={3} 
            sx={{ mb: 2 }}
          />
          <FormControlLabel
            control={<Switch name="isActive" checked={formData.isActive} onChange={handleChange} />}
            label="Active Status"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} color="inherit">Cancel</Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? <CircularProgress size={24} /> : 'Save Role'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

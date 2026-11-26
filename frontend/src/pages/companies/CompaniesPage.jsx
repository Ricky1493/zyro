import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Chip, IconButton, Tooltip, TextField,
  MenuItem, Avatar, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, alpha
} from '@mui/material';
import {
  Add, Edit, Visibility, CheckCircle, Block, Search, People, Tune, Login
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { fetchCompanies, setCompanyStatus, setPage } from '../../redux/slices/companySlice';
import { caImpersonateAsync } from '../../redux/slices/caAuthSlice';
import { getImageUrl } from '../../utils/imageUtils';

const statusColor = { active: 'success', inactive: 'warning', suspended: 'error' };

export default function CompaniesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, totalCount, page, pageSize, loading } = useSelector((s) => s.company);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchCompanies({ search, status: statusFilter, page, pageSize }));
  }, [dispatch, search, statusFilter, page, pageSize]);

  const handleStatusChange = async (id, status) => {
    setActionLoading(true);
    await dispatch(setCompanyStatus({ id, status }));
    setConfirmDialog(null);
    setActionLoading(false);
  };

  const handleImpersonate = async (id) => {
    try {
      await dispatch(caImpersonateAsync(id)).unwrap();
      window.open('/ca/dashboard', '_blank');
    } catch (error) {
      alert(error || 'Failed to impersonate as company admin.');
    }
  };

  const columns = [
    {
      field: 'companyName',
      headerName: 'Company',
      flex: 1.5,
      minWidth: 250,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, height: '100%' }}>
          <Avatar 
            src={getImageUrl(params.row.logoUrl)}
            sx={{ width: 32, height: 32, bgcolor: params.row.themeColor || '#27B08B', fontSize: '0.875rem' }}
          >
            {params.value?.[0]}
          </Avatar>
          <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>{params.value}</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>{params.row.email}</Typography>
          </Box>
        </Box>
      )
    },
    {
      field: 'companyCode',
      headerName: 'Code',
      flex: 0.8,
      minWidth: 100,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
          {params.value}
        </Typography>
      )
    },
    {
      field: 'contactPerson',
      headerName: 'Contact',
      flex: 1.2,
      minWidth: 180,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%' }}>
          <Typography variant="body2" sx={{ lineHeight: 1.2 }}>{params.value}</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>{params.row.mobile}</Typography>
        </Box>
      )
    },
    {
      field: 'planName',
      headerName: 'Plan',
      flex: 0.8,
      minWidth: 120,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ color: params.value ? 'primary.main' : 'text.secondary', fontWeight: 500 }}>
          {params.value || '—'}
        </Typography>
      )
    },
    {
      field: 'modules',
      headerName: 'Modules',
      flex: 1,
      minWidth: 160,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', height: '100%', flexWrap: 'wrap' }}>
          {params.row.crmEnabled && <Chip label="CRM" size="small" color="primary" variant="outlined" sx={{ height: 22 }} />}
          {params.row.commerceEnabled && <Chip label="Commerce" size="small" color="secondary" variant="outlined" sx={{ height: 22 }} />}
          {params.row.staticWebsiteEnabled && <Chip label="Static Web" size="small" color="success" variant="outlined" sx={{ height: 22 }} />}
          {!params.row.crmEnabled && !params.row.commerceEnabled && !params.row.staticWebsiteEnabled && <Typography variant="caption" sx={{ color: 'text.secondary' }}>None</Typography>}
        </Box>
      )
    },
    {
      field: 'status',
      headerName: 'Status',
      flex: 0.8,
      minWidth: 120,
      renderCell: (params) => (
        <Chip
          label={params.value.charAt(0).toUpperCase() + params.value.slice(1)}
          size="small"
          color={statusColor[params.value]}
          sx={{ height: 24, fontWeight: 600, fontSize: '0.75rem' }}
        />
      )
    },
    {
      field: 'actions',
      headerName: 'Actions',
      flex: 1,
      minWidth: 140,
      sortable: false,
      align: 'right',
      headerAlign: 'right',
      renderCell: (params) => {
        const c = params.row;
        return (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', height: '100%' }}>
            <Tooltip title="View Company">
              <IconButton size="small" onClick={() => navigate(`/companies/${c.id}`)}>
                <Visibility fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Manage Users">
              <IconButton size="small" color="primary" onClick={() => navigate(`/companies/${c.id}/users`)}>
                <People fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Manage Modules">
              <IconButton size="small" color="secondary" onClick={() => navigate(`/companies/${c.id}/modules`)}>
                <Tune fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Edit Company">
              <IconButton size="small" onClick={() => navigate(`/companies/${c.id}/edit`)}>
                <Edit fontSize="small" />
              </IconButton>
            </Tooltip>
            {c.status !== 'active' && (
              <Tooltip title="Activate">
                <IconButton size="small" color="success" onClick={() => setConfirmDialog({ id: c.id, status: 'active', name: c.companyName })}>
                  <CheckCircle fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {c.status === 'active' && (
              <Tooltip title="Suspend">
                <IconButton size="small" color="error" onClick={() => setConfirmDialog({ id: c.id, status: 'suspended', name: c.companyName })}>
                  <Block fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {c.status === 'active' && (
              <Tooltip title="Login as Admin">
                <IconButton size="small" color="info" onClick={() => handleImpersonate(c.id)}>
                  <Login fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        );
      }
    }
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', maxWidth: 'none' }}>
      {/* Page Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.2 }}>Companies</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Manage all tenant companies on the platform
          </Typography>
        </Box>
        <Button
          id="btn-add-company"
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/companies/new')}
          sx={{ borderRadius: '10px', fontWeight: 600 }}
        >
          Add Company
        </Button>
      </Box>

      {/* Main Table Card */}
      <Box sx={{
        flexGrow: 1, bgcolor: 'background.paper', borderRadius: 1, 
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column',
        overflow: 'hidden', minHeight: 600, border: '1px solid', borderColor: 'divider',
      }}>
        {/* Toolbar */}
        <Box sx={{
          p: 2.5, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap',
          borderBottom: '1px solid', borderColor: 'divider',
        }}>
          <TextField
            id="company-search"
            placeholder="Search companies by name, code, or email..."
            size="small"
            value={search}
            onChange={(e) => { setSearch(e.target.value); dispatch(setPage(1)); }}
            sx={{ minWidth: 320 }}
            slotProps={{ input: { startAdornment: <Search sx={{ mr: 1.5, color: 'text.secondary', fontSize: 20 }} /> } }}
          />
          <TextField
            id="company-status-filter"
            select label="Status Filter" size="small"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); dispatch(setPage(1)); }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
            <MenuItem value="suspended">Suspended</MenuItem>
          </TextField>
          <Box sx={{ flexGrow: 1 }} />
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {totalCount} total companies
          </Typography>
        </Box>

        {/* DataGrid */}
        <Box sx={{ flexGrow: 1, width: '100%' }}>
          <DataGrid
            rows={items}
            columns={columns}
            rowCount={totalCount}
            loading={loading}
            paginationMode="server"
            paginationModel={{ page: page - 1, pageSize }}
            onPaginationModelChange={(model) => dispatch(setPage(model.page + 1))}
            pageSizeOptions={[10, 25, 50]}
            disableRowSelectionOnClick
            disableColumnMenu
            getRowId={(row) => row.id}
            sx={{
              border: 'none',
              '& .MuiDataGrid-columnHeaders': {
                bgcolor: 'rgba(0,0,0,0.02)',
                borderBottom: '1px solid',
                borderColor: 'divider',
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 700,
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'text.secondary',
              },
              '& .MuiDataGrid-cell': {
                display: 'flex',
                alignItems: 'center',
                borderBottom: '1px solid',
                borderColor: 'divider',
              },
              '& .MuiDataGrid-row:hover': {
                bgcolor: 'action.hover',
              },
            }}
          />
        </Box>
      </Box>

      {/* Confirm Dialog */}
      <Dialog open={!!confirmDialog} onClose={() => setConfirmDialog(null)}>
        <DialogTitle>Confirm Action</DialogTitle>
        <DialogContent>
          <Typography>
            Set status to <strong>{confirmDialog?.status}</strong> for <strong>{confirmDialog?.name}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog(null)}>Cancel</Button>
          <Button
            variant="contained"
            color={confirmDialog?.status === 'active' ? 'success' : 'error'}
            onClick={() => handleStatusChange(confirmDialog.id, confirmDialog.status)}
            disabled={actionLoading}
          >
            {actionLoading ? <CircularProgress size={18} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

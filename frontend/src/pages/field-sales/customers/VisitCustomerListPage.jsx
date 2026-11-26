import React, { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box, Card, Typography, Button, TextField, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TablePagination, Chip, IconButton, Tooltip,
  InputAdornment, Alert, Snackbar, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogContentText,
  DialogActions, Stack, Link as MuiLink
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Store as StoreIcon,
  AltRoute as RouteIcon,
  LocationOn as LocationIcon,
  Phone as PhoneIcon,
  Person as PersonIcon,
  Groups as TeamIcon
} from '@mui/icons-material';
import {
  fetchVisitCustomers,
  fetchTeamEmployees,
  createVisitCustomer,
  updateVisitCustomer,
  deleteVisitCustomer
} from '../../../redux/slices/visitCustomerSlice';
import { fieldSalesService } from '../../../services/fieldSalesServices';
import VisitCustomerModal from './VisitCustomerModal';

export default function VisitCustomerListPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.caAuth);
  const companyId = user?.companyId;

  const {
    items: customers,
    totalCount,
    loading,
    error,
    teamEmployees,
  } = useSelector((state) => state.visitCustomers);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [routes, setRoutes] = useState([]);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);

  // Notification snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Load team employees and routes on mount
  useEffect(() => {
    if (companyId) {
      dispatch(fetchTeamEmployees({ companyId }));
      fieldSalesService.getRoutes(companyId, { page: 1, pageSize: 200, status: 'Active' })
        .then((res) => {
          setRoutes(res.data?.data?.items || []);
        })
        .catch(() => {});
    }
  }, [dispatch, companyId]);

  const loadData = useCallback(() => {
    if (!companyId) return;
    dispatch(
      fetchVisitCustomers({
        companyId,
        params: {
          search: searchTerm || undefined,
          status: statusFilter || undefined,
          customerType: typeFilter || undefined,
          routeId: routeFilter ? parseInt(routeFilter) : undefined,
          filterEmployeeId: employeeFilter ? parseInt(employeeFilter) : undefined,
          page: page + 1,
          pageSize: rowsPerPage,
        },
      })
    );
  }, [dispatch, companyId, searchTerm, statusFilter, typeFilter, routeFilter, employeeFilter, page, rowsPerPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (cust) => {
    setEditingCustomer(cust);
    setModalOpen(true);
  };

  const handleModalSubmit = async (payload) => {
    if (editingCustomer) {
      const res = await dispatch(updateVisitCustomer({ companyId, id: editingCustomer.id, data: payload }));
      if (res.error) throw new Error(res.error.message || 'Failed to update visit customer');
      setSnackbar({ open: true, message: 'Visit customer updated successfully!', severity: 'success' });
    } else {
      const res = await dispatch(createVisitCustomer({ companyId, data: payload }));
      if (res.error) throw new Error(res.error.message || 'Failed to create visit customer');
      setSnackbar({ open: true, message: 'Visit customer created successfully!', severity: 'success' });
    }
    loadData();
  };

  const handleDeleteConfirm = async () => {
    if (!customerToDelete) return;
    const res = await dispatch(deleteVisitCustomer({ companyId, id: customerToDelete.id }));
    if (res.error) {
      setSnackbar({ open: true, message: res.error.message || 'Failed to delete visit customer', severity: 'error' });
    } else {
      setSnackbar({ open: true, message: 'Visit customer deleted successfully!', severity: 'success' });
      loadData();
    }
    setDeleteDialogOpen(false);
    setCustomerToDelete(null);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <StoreIcon color="primary" /> Visit Customers
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage designated field sales client outlets, retailers and commercial stops
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenAdd}
          sx={{ borderRadius: 1, px: 2.5 }}
        >
          Add Customer
        </Button>
      </Stack>

      {/* Filters Card */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 1 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" flexWrap="wrap">
          {/* Search */}
          <TextField
            size="small"
            placeholder="Search code, name, shop, or phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0);
            }}
            sx={{ flex: 1, minWidth: 220 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            }}
          />

          {/* Team Scoped Dropdown (for Managers and Admin) */}
          {teamEmployees && teamEmployees.length > 1 && (
            <TextField
              select
              size="small"
              label="Team Member"
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setPage(0);
              }}
              sx={{ minWidth: 200 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <TeamIcon fontSize="small" color="primary" />
                  </InputAdornment>
                ),
              }}
            >
              <MenuItem value="">All Authorized Team</MenuItem>
              {teamEmployees.map((emp) => (
                <MenuItem key={emp.id} value={emp.id}>
                  {emp.fullName || `${emp.firstName} ${emp.lastName}`.trim()} {emp.isSelf ? '(You)' : ''} — {emp.roleName || emp.designation || 'Staff'}
                </MenuItem>
              ))}
            </TextField>
          )}

          {/* Route Filter */}
          <TextField
            select
            size="small"
            label="Route"
            value={routeFilter}
            onChange={(e) => {
              setRouteFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All Routes</MenuItem>
            {routes.map((r) => (
              <MenuItem key={r.id} value={r.id}>
                {r.routeName} ({r.routeCode})
              </MenuItem>
            ))}
          </TextField>

          {/* Type Filter */}
          <TextField
            select
            size="small"
            label="Type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">All Types</MenuItem>
            <MenuItem value="Retailer">Retailer</MenuItem>
            <MenuItem value="Wholesaler">Wholesaler</MenuItem>
            <MenuItem value="Distributor">Distributor</MenuItem>
            <MenuItem value="Direct Client">Direct Client</MenuItem>
            <MenuItem value="Mechanic / Garage">Mechanic / Garage</MenuItem>
            <MenuItem value="Key Account">Key Account</MenuItem>
          </TextField>

          {/* Status Filter */}
          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="Inactive">Inactive</MenuItem>
            <MenuItem value="Blocked">Blocked</MenuItem>
          </TextField>
        </Stack>
      </Card>

      {/* Table Card */}
      <Card sx={{ borderRadius: 1, overflow: 'hidden' }}>
        {error && (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        )}

        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'action.hover' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Code</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Shop & Contact</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Contact Info</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Location & GPS</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Route</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Assigned Rep</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Visits</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={32} />
                    <Typography variant="body2" sx={{ mt: 1 }} color="text.secondary">
                      Loading visit customers...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : customers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                    <StoreIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                      No visit customers found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Add customer outlets to begin scheduling field visits and beat plans.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                customers.map((cust) => (
                  <TableRow key={cust.id} hover>
                    <TableCell>
                      <Chip
                        label={cust.customerCode}
                        size="small"
                        variant="outlined"
                        sx={{ fontFamily: 'monospace', fontWeight: 700, borderRadius: 1 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {cust.shopOrCompanyName || cust.customerName}
                      </Typography>
                      {cust.shopOrCompanyName && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <PersonIcon fontSize="inherit" /> {cust.customerName}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={cust.customerType || 'Retailer'}
                        size="small"
                        variant="filled"
                        sx={{ bgcolor: 'action.selected', fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <PhoneIcon fontSize="inherit" color="action" /> {cust.mobile}
                      </Typography>
                      {cust.email && (
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 160, display: 'block' }}>
                          {cust.email}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 180 }}>
                        {cust.address}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {cust.cityName ? `${cust.cityName}, ` : ''}{cust.stateName || ''}
                      </Typography>
                      {cust.latitude && cust.longitude && (
                        <Box sx={{ mt: 0.5 }}>
                          <MuiLink
                            href={`https://maps.google.com/?q=${cust.latitude},${cust.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            underline="hover"
                            sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem' }}
                          >
                            <LocationIcon fontSize="inherit" color="error" /> Map Pin
                          </MuiLink>
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>
                      {cust.routeName ? (
                        <Chip
                          icon={<RouteIcon fontSize="small" />}
                          label={cust.routeName}
                          size="small"
                          color="info"
                          variant="outlined"
                        />
                      ) : (
                        <Typography variant="caption" color="text.disabled">—</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {cust.assignedEmployeeName ? (
                        <Typography variant="body2" fontWeight={600}>
                          {cust.assignedEmployeeName}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.disabled">Unassigned</Typography>
                      )}
                      {cust.createdByName && cust.createdByName !== cust.assignedEmployeeName && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          By: {cust.createdByName}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Total Visits Completed">
                        <Chip
                          label={cust.totalVisitsCount || 0}
                          size="small"
                          color={cust.totalVisitsCount > 0 ? 'success' : 'default'}
                          variant="filled"
                        />
                      </Tooltip>
                      {cust.lastVisitDate && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                          Last: {new Date(cust.lastVisitDate).toLocaleDateString()}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={cust.status}
                        size="small"
                        color={
                          cust.status === 'Active'
                            ? 'success'
                            : cust.status === 'Blocked'
                            ? 'error'
                            : 'default'
                        }
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit Customer">
                        <IconButton size="small" onClick={() => handleOpenEdit(cust)} color="primary">
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Customer">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setCustomerToDelete(cust);
                            setDeleteDialogOpen(true);
                          }}
                          color="error"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Card>

      {/* Add / Edit Modal */}
      <VisitCustomerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        editingCustomer={editingCustomer}
        companyId={companyId}
        currentUser={user}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete Customer</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete visit customer <strong>{customerToDelete?.customerName}</strong> ({customerToDelete?.customerCode})?
            This will mark the customer as deleted.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

// Deprecated: Email Providers are now configured company-wise in CompanyEmailSettingsForm.jsx
import {
  Box, Typography, Card, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, MenuItem, Switch, FormControlLabel
} from '@mui/material';
import { Edit, Delete, Add, Email } from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { emailProvidersService } from '../../services/apiServices';
import toast from 'react-hot-toast';

export default function EmailProvidersPage() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const { register, handleSubmit, control, reset, setValue, watch } = useForm({
    defaultValues: {
      providerName: 'Way2Web API',
      providerType: 'API',
      isActive: true,
      enableSSL: false,
    }
  });

  const providerType = watch('providerType');

  const fetchProviders = async () => {
    try {
      setLoading(true);
      const res = await emailProvidersService.getAll();
      setProviders(res.data?.data || []);
    } catch (err) {
      toast.error('Failed to load email providers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleOpen = (provider = null) => {
    if (provider) {
      setEditingId(provider.providerId);
      Object.keys(provider).forEach(k => setValue(k, provider[k]));
    } else {
      setEditingId(null);
      reset({ providerName: 'Way2Web API', providerType: 'API', isActive: true, enableSSL: false });
    }
    setOpenDialog(true);
  };

  const handleClose = () => {
    setOpenDialog(false);
    reset();
  };

  const onSubmit = async (data) => {
    try {
      if (editingId) data.providerId = editingId;
      await emailProvidersService.save(data);
      toast.success(editingId ? 'Provider updated' : 'Provider added');
      handleClose();
      fetchProviders();
    } catch (err) {
      toast.error('Failed to save provider');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this provider?')) return;
    try {
      await emailProvidersService.delete(id);
      toast.success('Provider deleted');
      fetchProviders();
    } catch (err) {
      toast.error('Failed to delete provider');
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" fontWeight="800">Global Email Providers</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>
          Add Provider
        </Button>
      </Box>

      <Card sx={{ borderRadius: 1 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
                <TableCell sx={{ fontWeight: 700 }}>Provider Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {providers.map((row) => (
                <TableRow key={row.providerId}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Email sx={{ color: 'primary.main' }} />
                      <Typography variant="body2" fontWeight="600">{row.providerName}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip label={row.providerType} size="small" />
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={row.isActive ? 'Active' : 'Inactive'} 
                      size="small" 
                      color={row.isActive ? 'success' : 'default'} 
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => handleOpen(row)} color="primary">
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleDelete(row.providerId)} color="error">
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && providers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                    <Typography color="text.secondary">No email providers configured.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={openDialog} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Provider' : 'Add Provider'}</DialogTitle>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Provider Name"
                  {...register('providerName')}
                  required
                >
                  {['Way2Web API', 'SMTP', 'SendGrid', 'SES', 'Mailgun'].map(opt => (
                    <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Type"
                  {...register('providerType')}
                  required
                >
                  <MenuItem value="API">API</MenuItem>
                  <MenuItem value="SMTP">SMTP</MenuItem>
                </TextField>
              </Grid>

              {providerType === 'API' && (
                <>
                  <Grid item xs={12}>
                    <TextField fullWidth label="API URL" {...register('apiUrl')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="API Username" {...register('apiUsername')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="API Password" type="password" {...register('apiPassword')} />
                  </Grid>
                </>
              )}

              {providerType === 'SMTP' && (
                <>
                  <Grid item xs={12} sm={8}>
                    <TextField fullWidth label="SMTP Host" {...register('smtpHost')} />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField fullWidth type="number" label="SMTP Port" {...register('smtpPort')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="SMTP Username" {...register('apiUsername')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="SMTP Password" type="password" {...register('apiPassword')} />
                  </Grid>
                  <Grid item xs={12}>
                    <Controller
                      name="enableSSL"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel control={<Switch {...field} checked={field.value} />} label="Enable SSL" />
                      )}
                    />
                  </Grid>
                </>
              )}

              <Grid item xs={12}>
                <TextField fullWidth label="Default Sender ID" {...register('defaultSenderId')} />
              </Grid>

              <Grid item xs={12}>
                <Controller
                  name="isActive"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel control={<Switch {...field} checked={field.value} />} label="Is Active" />
                  )}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained">Save</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}

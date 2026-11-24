import { useEffect, useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Button, TextField, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Alert, IconButton, Tooltip, Divider, Switch,
} from '@mui/material';
import { Add, Edit, CreditCard, CalendarMonth } from '@mui/icons-material';
import { companyService, planService, subscriptionService } from '../../services/apiServices';
import { useForm } from 'react-hook-form';

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(false);
  const [planDialog, setPlanDialog] = useState(false);
  const [assignDialog, setAssignDialog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const { register, handleSubmit, reset } = useForm();
  const { register: reg2, handleSubmit: hs2, reset: r2 } = useForm({ defaultValues: { billingCycle: 'monthly' } });

  useEffect(() => {
    planService.getAll().then(({ data }) => setPlans(data.data || []));
    companyService.getAll({ pageSize: 999 }).then(({ data }) => setCompanies(data.data?.items || []));
  }, []);

  const loadSubscription = async (companyId) => {
    setSelectedCompany(companyId);
    setLoading(true);
    try {
      const { data } = await subscriptionService.get(companyId);
      setSubscription(data.data);
    } catch {
      setSubscription(null);
    } finally {
      setLoading(false);
    }
  };

  const savePlan = async (values) => {
    setSaving(true);
    try {
      await planService.save({ ...values, monthlyPrice: +values.monthlyPrice, yearlyPrice: +values.yearlyPrice,
        userLimit: +values.userLimit, storageLimitGb: +values.storageLimitGb, id: 0, isActive: true });
      const { data } = await planService.getAll();
      setPlans(data.data);
      setPlanDialog(false);
      reset();
    } catch { setError('Failed to save plan.'); }
    finally { setSaving(false); }
  };

  const assignPlan = async (values) => {
    setSaving(true);
    try {
      await subscriptionService.assign(selectedCompany, {
        planId: +values.planId,
        billingCycle: values.billingCycle,
        startDate: values.startDate,
        endDate: values.endDate,
      });
      await loadSubscription(selectedCompany);
      setAssignDialog(false);
      setSuccess('Plan assigned successfully!');
    } catch { setError('Failed to assign plan.'); }
    finally { setSaving(false); }
  };

  const planTypeColor = { crm: 'primary', commerce: 'secondary', business: 'success' };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Subscriptions</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Manage plans and company subscriptions</Typography>
        </Box>
        <Button id="btn-add-plan" variant="contained" startIcon={<Add />} onClick={() => setPlanDialog(true)}>
          New Plan
        </Button>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Grid container spacing={3}>
        {/* Plans Grid */}
        <Grid item xs={12}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Subscription Plans</Typography>
          <Grid container spacing={2}>
            {plans.map((p) => (
              <Grid item xs={12} sm={6} md={4} key={p.id}>
                <Card sx={{ border: `1px solid rgba(99,102,241,0.2)`, transition: 'transform 0.2s',
                  '&:hover': { transform: 'translateY(-4px)' } }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{p.planName}</Typography>
                      <Chip label={p.planType} size="small" color={planTypeColor[p.planType]} />
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.light' }}>
                      ₹{p.monthlyPrice?.toLocaleString()}
                      <Typography component="span" variant="body2" sx={{ color: 'text.secondary' }}>/mo</Typography>
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                      ₹{p.yearlyPrice?.toLocaleString()}/yr
                    </Typography>
                    <Divider sx={{ my: 1.5, borderColor: 'rgba(99,102,241,0.1)' }} />
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>👤 {p.userLimit} Users</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>💾 {p.storageLimitGb} GB Storage</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Grid>

        {/* Company Subscription */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Company Subscription</Typography>
              <TextField id="sub-company-select" select fullWidth label="Select Company" value={selectedCompany}
                onChange={(e) => loadSubscription(e.target.value)} sx={{ mb: 2 }}>
                {companies.map((c) => <MenuItem key={c.id} value={c.id}>{c.companyName}</MenuItem>)}
              </TextField>
              {selectedCompany && (
                <Button id="btn-assign-plan" variant="outlined" fullWidth startIcon={<CreditCard />}
                  onClick={() => setAssignDialog(true)}>
                  Assign / Change Plan
                </Button>
              )}
            </CardContent>
          </Card>
        </Grid>

        {selectedCompany && (
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Current Subscription</Typography>
                {loading ? <CircularProgress /> : subscription ? (
                  <Grid container spacing={2}>
                    {[
                      ['Plan', subscription.planName], ['Type', subscription.planType?.toUpperCase()],
                      ['Billing', subscription.billingCycle], ['Status', subscription.status],
                      ['Start', new Date(subscription.startDate).toLocaleDateString()],
                      ['Expires', new Date(subscription.endDate).toLocaleDateString()],
                      ['Users', `${subscription.userLimit}`], ['Storage', `${subscription.storageLimitGb} GB`],
                    ].map(([k, v]) => (
                      <Grid item xs={6} key={k}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>{k}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{v}</Typography>
                      </Grid>
                    ))}
                  </Grid>
                ) : (
                  <Typography sx={{ color: 'text.secondary' }}>No active subscription found.</Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      {/* Create Plan Dialog */}
      <Dialog open={planDialog} onClose={() => setPlanDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Subscription Plan</DialogTitle>
        <form onSubmit={handleSubmit(savePlan)}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}><TextField id="plan-name" label="Plan Name *" fullWidth {...register('planName', { required: true })} /></Grid>
              <Grid item xs={12}>
                <TextField id="plan-type" select label="Plan Type *" fullWidth defaultValue="business" {...register('planType')}>
                  <MenuItem value="crm">CRM</MenuItem>
                  <MenuItem value="commerce">Commerce</MenuItem>
                  <MenuItem value="business">Business</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={6}><TextField id="plan-monthly" label="Monthly Price (₹)" type="number" fullWidth {...register('monthlyPrice')} /></Grid>
              <Grid item xs={6}><TextField id="plan-yearly" label="Yearly Price (₹)" type="number" fullWidth {...register('yearlyPrice')} /></Grid>
              <Grid item xs={6}><TextField id="plan-users" label="User Limit" type="number" fullWidth {...register('userLimit')} /></Grid>
              <Grid item xs={6}><TextField id="plan-storage" label="Storage (GB)" type="number" fullWidth {...register('storageLimitGb')} /></Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPlanDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? <CircularProgress size={18} /> : 'Create Plan'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Assign Plan Dialog */}
      <Dialog open={assignDialog} onClose={() => setAssignDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Assign Plan</DialogTitle>
        <form onSubmit={hs2(assignPlan)}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField id="assign-plan" select label="Plan *" fullWidth {...reg2('planId')}>
                  {plans.map((p) => <MenuItem key={p.id} value={p.id}>{p.planName}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField id="assign-billing" select label="Billing Cycle" fullWidth defaultValue="monthly" {...reg2('billingCycle')}>
                  <MenuItem value="monthly">Monthly</MenuItem>
                  <MenuItem value="yearly">Yearly</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={6}><TextField id="assign-start" label="Start Date" type="date" fullWidth InputLabelProps={{ shrink: true }} {...reg2('startDate')} /></Grid>
              <Grid item xs={6}><TextField id="assign-end" label="End Date" type="date" fullWidth InputLabelProps={{ shrink: true }} {...reg2('endDate')} /></Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAssignDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? <CircularProgress size={18} /> : 'Assign Plan'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}

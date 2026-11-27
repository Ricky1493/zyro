import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box, Card, Typography, Button, TextField,
  MenuItem, Select, FormControl, InputLabel, Divider, useTheme,
  alpha, Switch, CircularProgress, Chip,
  InputAdornment, Autocomplete, Avatar, Stack
} from '@mui/material';
import {
  ArrowBack, Save, SaveAlt, Add, Person, Business, Phone,
  Email, LocationOn, Description, AttachMoney, Event, CheckCircle,
  Inventory2, Clear
} from '@mui/icons-material';
import PageHeader from '../../components/common/PageHeader';
import { crmService } from '../../services/crmServices';
import { catalogService } from '../../services/catalogServices';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import toast from 'react-hot-toast';

const INITIAL_STATE = {
  leadName: '',
  mobile: '',
  alternateMobile: '',
  email: '',
  companyName: '',
  designation: '',
  website: '',
  source: 'Manual',
  status: 'New',
  priority: 'Medium',
  assignedEmployeeId: '',
  estimatedDealValue: '',
  budgetAmount: '',
  purchaseTimeline: '',
  decisionMakerName: '',
  decisionMakerRole: '',
  productInterests: '',
  requirement: '',
  remarks: '',
  address: '',
  city: '',
  state: '',
  // Initial follow-up
  scheduleFollowUp: false,
  followUpType: 'Call',
  followUpDate: '',
  followUpNotes: ''
};

const SOURCES = [
  'Website Enquiry', 'Product Enquiry', 'Dealer Enquiry', 'Manual',
  'Excel Import', 'Referral', 'Social Media', 'Cold Call', 'Exhibition'
];

const STATUSES = [
  'New', 'Contacted', 'In Progress', 'Qualified', 'Unqualified',
  'Interested', 'Follow-Up', 'Quotation Sent', 'Converted', 'Won', 'Closed', 'Lost', 'Junk'
];

const PRIORITIES = [
  { value: 'Low', color: 'default' },
  { value: 'Medium', color: 'info' },
  { value: 'High', color: 'warning' },
  { value: 'Urgent', color: 'error' }
];

const FOLLOWUP_TYPES = ['Call', 'Meeting', 'Visit', 'Reminder'];

const READ_ONLY_FIELDS = [
  'assignedEmployeeName', 'createdByName', 'updatedAt', 'createdBy',
  'updatedBy', 'leadCode', 'scheduleFollowUp', 'followUpType', 'followUpDate', 'followUpNotes'
];

export default function LeadFormPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);

  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const { items: employees = [] } = useSelector(s => s.employees || {});

  const [formData, setFormData] = useState(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEdit);
  const [errors, setErrors] = useState({});

  // Dynamic States & Cities
  const [masterStates, setMasterStates] = useState([]);
  const [masterCities, setMasterCities] = useState([]);

  // Catalog Products Autocomplete
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);

  useEffect(() => {
    if (companyId) {
      dispatch(fetchEmployees({ companyId, params: { page: 1, pageSize: 200 } }));
      loadStates();
      loadCatalogProducts();
      if (isEdit) {
        loadLeadDetails();
      } else {
        const preCompany = searchParams.get('companyName');
        const preLead = searchParams.get('leadName');
        const preMobile = searchParams.get('mobile');
        const preEmail = searchParams.get('email');
        if (preCompany || preLead || preMobile || preEmail) {
          setFormData(prev => ({
            ...prev,
            companyName: preCompany || prev.companyName,
            leadName: preLead || prev.leadName,
            mobile: preMobile || prev.mobile,
            email: preEmail || prev.email,
            source: 'Existing Customer'
          }));
        }
      }
    }
  }, [companyId, id]);

  const loadStates = async () => {
    try {
      const res = await crmService.getStates(companyId);
      setMasterStates(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load states', err);
    }
  };

  const loadCatalogProducts = async () => {
    setProductsLoading(true);
    try {
      const res = await catalogService.getProducts(companyId, { page: 1, pageSize: 150 });
      const items = res.data?.data?.items || res.data?.items || res.data?.data || [];
      setCatalogProducts(Array.isArray(items) ? items : []);
    } catch (err) {
      console.error('Failed to load catalog products', err);
    } finally {
      setProductsLoading(false);
    }
  };

  const loadLeadDetails = async () => {
    setInitialLoading(true);
    try {
      const res = await crmService.getLeadById(companyId, id);
      const raw = res.data?.data || res.data;
      const lead = raw?.lead || raw;
      if (lead) {
        setFormData({
          ...INITIAL_STATE,
          ...lead,
          leadName: lead.leadName || '',
          companyName: lead.companyName || '',
          mobile: lead.mobile || '',
          alternateMobile: lead.alternateMobile || '',
          email: lead.email || '',
          designation: lead.designation || '',
          website: lead.website || '',
          source: lead.source || 'Manual',
          status: lead.status || 'New',
          priority: lead.priority || 'Medium',
          assignedEmployeeId: lead.assignedEmployeeId != null ? String(lead.assignedEmployeeId) : '',
          estimatedDealValue: lead.estimatedDealValue != null ? String(lead.estimatedDealValue) : '',
          budgetAmount: lead.budgetAmount != null ? String(lead.budgetAmount) : '',
          purchaseTimeline: lead.purchaseTimeline || '',
          decisionMakerName: lead.decisionMakerName || '',
          decisionMakerRole: lead.decisionMakerRole || '',
          productInterests: lead.productInterests || '',
          requirement: lead.requirement || '',
          remarks: lead.remarks || '',
          address: lead.address || '',
          city: lead.city || '',
          state: lead.state || ''
        });
      }
    } catch (err) {
      console.error('Failed to load lead details', err);
      toast.error('Failed to load lead data');
      navigate('/ca/crm/leads');
    } finally {
      setInitialLoading(false);
    }
  };

  // State-City cascading
  useEffect(() => {
    if (formData.state && masterStates.length > 0 && companyId) {
      const matched = masterStates.find(s => s.stateName === formData.state);
      if (matched) {
        crmService.getCities(companyId, matched.id)
          .then(res => setMasterCities(res.data?.data || res.data || []))
          .catch(() => setMasterCities([]));
      } else {
        setMasterCities([]);
      }
    } else {
      setMasterCities([]);
    }
  }, [formData.state, masterStates, companyId]);

  const getLocalDateTimeStr = (daysAhead, hour) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, 0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const handleToggleFollowUp = (next) => {
    setFormData(p => ({
      ...p,
      scheduleFollowUp: next,
      followUpDate: next && !p.followUpDate ? getLocalDateTimeStr(1, 11) : p.followUpDate
    }));
    if (!next && errors.followUpDate) setErrors(prev => ({ ...prev, followUpDate: '' }));
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.leadName.trim()) {
      errs.leadName = 'Lead name is required';
    }
    if (!formData.mobile.trim()) {
      errs.mobile = 'Mobile number is required';
    } else if (!/^\d{10}$/.test(formData.mobile.trim())) {
      errs.mobile = 'Enter a valid 10-digit mobile number';
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!isEdit && formData.scheduleFollowUp && !formData.followUpDate) {
      errs.followUpDate = 'Please select a scheduled date and time';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (isDraft = false, addAnother = false) => {
    if (!validate()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        id: isEdit ? parseInt(id, 10) : 0,
        companyId,
        leadCode: formData.leadCode || undefined,
        leadName: formData.leadName?.trim() || '',
        designation: formData.designation?.trim() || '',
        companyName: formData.companyName?.trim() || '',
        contactPerson: formData.contactPerson?.trim() || formData.leadName?.trim() || '',
        mobile: formData.mobile?.trim() || '',
        alternateMobile: formData.alternateMobile?.trim() || '',
        email: formData.email?.trim() || '',
        industry: formData.industry || '',
        website: formData.website?.trim() || '',
        address: formData.address?.trim() || '',
        city: formData.city?.trim() || '',
        state: formData.state?.trim() || '',
        requirement: formData.requirement?.trim() || '',
        source: formData.source || 'Manual',
        status: isDraft ? 'New' : (formData.status || 'New'),
        priority: isDraft ? 'Low' : (formData.priority || 'Medium'),
        assignedEmployeeId: formData.assignedEmployeeId ? parseInt(formData.assignedEmployeeId, 10) : null,
        budgetAmount: formData.budgetAmount ? parseFloat(formData.budgetAmount) : null,
        purchaseTimeline: formData.purchaseTimeline?.trim() || '',
        decisionMakerName: formData.decisionMakerName?.trim() || '',
        decisionMakerRole: formData.decisionMakerRole?.trim() || '',
        productInterests: formData.productInterests?.trim() || '',
        remarks: formData.remarks?.trim() || ''
      };

      const res = await crmService.saveLead(companyId, isEdit ? parseInt(id, 10) : 0, payload);
      const rawData = res.data?.data;
      const savedLeadId = (typeof rawData === 'number' || typeof rawData === 'string')
        ? rawData
        : (rawData?.id || res.data?.id || id);

      if (savedLeadId) {
        try {
          let syncItems = [];
          if (formData.productInterests && formData.productInterests.trim().startsWith('[')) {
            const parsed = JSON.parse(formData.productInterests);
            if (Array.isArray(parsed)) {
              syncItems = parsed.map(x => ({
                productId: x.productId || null,
                itemName: x.productName || '',
                sku: x.sku || '',
                expectedQuantity: Number(x.quantity || 1),
                unit: 'Nos',
                targetPrice: Number(x.sellingPrice || 0),
                notes: 'Selected on Lead form'
              }));
            }
          }
          await crmService.syncLeadProducts(companyId, parseInt(savedLeadId, 10), syncItems);
        } catch (lpErr) {
          console.warn('Lead products sync warning:', lpErr);
        }
      }

      // Optional initial follow-up creation
      if (!isEdit && formData.scheduleFollowUp && formData.followUpDate && savedLeadId) {
        try {
          await crmService.saveFollowUp(companyId, parseInt(savedLeadId, 10), {
            followUpType: formData.followUpType || 'Call',
            followUpDate: new Date().toISOString(),
            nextFollowUpDate: new Date(formData.followUpDate).toISOString(),
            remarks: formData.followUpNotes?.trim() || 'Initial lead follow-up scheduled.',
            outcomeStatus: 'Pending',
            priority: 'Medium'
          });
        } catch (fErr) {
          console.error('Initial follow-up failed to save', fErr);
          toast.error('Lead saved, but failed to schedule the initial follow-up');
        }
      }

      toast.success(isEdit ? 'Lead updated successfully! 🎯' : 'Lead created successfully! 🚀');

      if (addAnother) {
        setFormData(INITIAL_STATE);
        setErrors({});
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate('/ca/crm/leads');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save lead');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <Box sx={{ p: 5, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body2" sx={{ mt: 2 }} color="textSecondary">
          Loading lead details...
        </Typography>
      </Box>
    );
  }

  const cardStyle = {
    p: { xs: 2.5, md: 3.5 },
    borderRadius: '16px',
    mb: 3,
    border: `1px solid ${theme.palette.divider}`,
    boxShadow: '0 4px 20px rgba(0,0,0,0.02)',
    width: '100%',
    boxSizing: 'border-box'
  };

  const sectionHeaderSx = {
    display: 'flex',
    alignItems: 'center',
    gap: 1.5,
    mb: 3,
    pb: 1.5,
    borderBottom: `1px solid ${alpha(theme.palette.divider, 0.6)}`
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, width: '100%', boxSizing: 'border-box' }}>
      {/* ── Page Header & Top Action Controls ─────────────────────────── */}
      <PageHeader
        title={isEdit ? `Edit Lead: ${formData.leadName || 'Lead'}` : 'Add New Sales Lead'}
        description={isEdit ? `Update contact info, stage, assignment, and commercial deal value for #${formData.leadCode || id}` : 'Capture primary contact info, commercial opportunity value, source attribution, and sales rep allocation'}
        actions={
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/ca/crm/leads')}
              size="small"
              sx={{ borderRadius: 999 }}
            >
              Back to Leads
            </Button>
            {!isEdit && (
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<SaveAlt />}
                onClick={() => handleSave(true, false)}
                disabled={loading}
                size="small"
                sx={{ borderRadius: 999 }}
              >
                Save as Draft
              </Button>
            )}
            {!isEdit && (
              <Button
                variant="outlined"
                color="primary"
                startIcon={<Add />}
                onClick={() => handleSave(false, true)}
                disabled={loading}
                size="small"
                sx={{ borderRadius: 999 }}
              >
                Save & Add Another
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Save />}
              onClick={() => handleSave(false, false)}
              disabled={loading}
              size="small"
              sx={{ borderRadius: 999, fontWeight: 700, px: 3 }}
            >
              {loading ? 'Saving...' : isEdit ? 'Update Lead' : 'Save Lead'}
            </Button>
          </Box>
        }
      />

      {/* ── CARD 1: PRIMARY CONTACT & COMPANY DETAILS (FULL WIDTH) ────── */}
      <Card sx={cardStyle}>
        <Box sx={sectionHeaderSx}>
          <Box sx={{ p: 1, borderRadius: 1, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', display: 'flex' }}>
            <Person />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              1. Primary Contact & Company Details
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Essential personal contact info, company name, phone numbers, and web footprint
            </Typography>
          </Box>
        </Box>

        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2.5
        }}>
          <TextField
            fullWidth
            size="small"
            label="Lead Full Name *"
            name="leadName"
            value={formData.leadName}
            onChange={handleChange}
            error={Boolean(errors.leadName)}
            helperText={errors.leadName}
            placeholder="e.g. Rahul Sharma"
          />

          <TextField
            fullWidth
            size="small"
            label="Company / Dealership Name"
            name="companyName"
            value={formData.companyName}
            onChange={handleChange}
            placeholder="e.g. Apex Automotive Pvt Ltd"
          />

          <TextField
            fullWidth
            size="small"
            label="Mobile Number *"
            name="mobile"
            value={formData.mobile}
            onChange={handleChange}
            error={Boolean(errors.mobile)}
            helperText={errors.mobile || '10-digit primary phone number'}
            placeholder="9876543210"
            InputProps={{
              startAdornment: <InputAdornment position="start">+91</InputAdornment>
            }}
          />

          <TextField
            fullWidth
            size="small"
            label="Alternate Mobile"
            name="alternateMobile"
            value={formData.alternateMobile}
            onChange={handleChange}
            placeholder="Optional secondary phone"
          />

          <TextField
            fullWidth
            size="small"
            label="Email Address"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            error={Boolean(errors.email)}
            helperText={errors.email}
            placeholder="rahul@apexauto.com"
          />

          <TextField
            fullWidth
            size="small"
            label="Designation / Role"
            name="designation"
            value={formData.designation}
            onChange={handleChange}
            placeholder="e.g. Procurement Head / MD"
          />

          <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2', md: 'span 2' } }}>
            <TextField
              fullWidth
              size="small"
              label="Company Website"
              name="website"
              value={formData.website}
              onChange={handleChange}
              placeholder="https://www.apexauto.com"
            />
          </Box>
        </Box>
      </Card>

      {/* ── CARD 2: CLASSIFICATION, ASSIGNMENT & COMMERCIALS (FULL WIDTH) ── */}
      <Card sx={cardStyle}>
        <Box sx={sectionHeaderSx}>
          <Box sx={{ p: 1, borderRadius: 1, bgcolor: alpha(theme.palette.secondary?.main || '#0ea5e9', 0.1), color: theme.palette.secondary?.main || '#0ea5e9', display: 'flex' }}>
            <Business />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              2. Classification, Assignment & Commercials
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Pipeline status, acquisition channel, sales ownership, and estimated opportunity value
            </Typography>
          </Box>
        </Box>

        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2.5,
          mb: 2.5
        }}>
          <FormControl fullWidth size="small">
            <InputLabel>Lead Status</InputLabel>
            <Select
              value={formData.status}
              name="status"
              label="Lead Status"
              onChange={handleChange}
            >
              {STATUSES.map(s => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Lead Source</InputLabel>
            <Select
              value={formData.source}
              name="source"
              label="Lead Source"
              onChange={handleChange}
            >
              {SOURCES.map(src => (
                <MenuItem key={src} value={src}>
                  {src}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Assigned Sales Rep</InputLabel>
            <Select
              value={formData.assignedEmployeeId || ''}
              name="assignedEmployeeId"
              label="Assigned Sales Rep"
              onChange={handleChange}
            >
              <MenuItem value="">
                <em>-- Unassigned Pool --</em>
              </MenuItem>
              {employees.map(emp => (
                <MenuItem key={emp.id} value={String(emp.id)}>
                  {emp.firstName ? `${emp.firstName} ${emp.lastName || ''}`.trim() : (emp.fullName || emp.name || 'Sales Rep')} {emp.designation ? `(${emp.designation})` : ''}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            size="small"
            label="Estimated Deal Value (₹)"
            name="estimatedDealValue"
            type="number"
            value={formData.estimatedDealValue}
            onChange={handleChange}
            placeholder="e.g. 250000"
            InputProps={{
              startAdornment: <InputAdornment position="start">₹</InputAdornment>
            }}
            helperText={formData.estimatedDealValue ? `Approx: ₹${Number(formData.estimatedDealValue).toLocaleString('en-IN')}` : ''}
          />
        </Box>

        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2.5,
          mb: 2.5
        }}>
          <TextField
            fullWidth
            size="small"
            label="Budget Amount (₹)"
            name="budgetAmount"
            type="number"
            value={formData.budgetAmount}
            onChange={handleChange}
            placeholder="e.g. 500000"
            InputProps={{
              startAdornment: <InputAdornment position="start">₹</InputAdornment>
            }}
          />

          <FormControl fullWidth size="small">
            <InputLabel>Purchase Timeline</InputLabel>
            <Select
              value={formData.purchaseTimeline || ''}
              name="purchaseTimeline"
              label="Purchase Timeline"
              onChange={handleChange}
            >
              <MenuItem value=""><em>-- Select Timeline --</em></MenuItem>
              {['Immediate', 'Within 15 Days', 'Within 30 Days', 'This Quarter', 'Next Quarter', '6+ Months'].map(t => (
                <MenuItem key={t} value={t}>{t}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            size="small"
            label="Decision Maker Name"
            name="decisionMakerName"
            value={formData.decisionMakerName}
            onChange={handleChange}
            placeholder="e.g. Rajiv Sharma"
          />

          <TextField
            fullWidth
            size="small"
            label="Decision Maker Role"
            name="decisionMakerRole"
            value={formData.decisionMakerRole}
            onChange={handleChange}
            placeholder="e.g. VP Procurement"
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', pt: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
            Lead Priority Level:
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {PRIORITIES.map(p => (
              <Chip
                key={p.value}
                label={p.value}
                color={formData.priority === p.value ? p.color : 'default'}
                variant={formData.priority === p.value ? 'filled' : 'outlined'}
                onClick={() => setFormData(prev => ({ ...prev, priority: p.value }))}
                sx={{ fontWeight: 700, cursor: 'pointer', px: 1 }}
              />
            ))}
          </Box>
        </Box>
      </Card>

      {/* ── CARD 3: REQUIREMENTS & PRODUCT INTEREST (FULL WIDTH) ────── */}
      <Card sx={cardStyle}>
        <Box sx={sectionHeaderSx}>
          <Box sx={{ p: 1, borderRadius: 1, bgcolor: alpha(theme.palette.info.main, 0.1), color: 'info.main', display: 'flex' }}>
            <Description />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              3. Requirements & Product Interest
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Search and link catalog items, or record bespoke customer demand and technical preferences
            </Typography>
          </Box>
        </Box>

        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2.5
        }}>
          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Catalog Product Search & Linkage
            </Typography>
            <Autocomplete
              multiple
              freeSolo
              size="small"
              options={catalogProducts}
              loading={productsLoading}
              getOptionLabel={(option) => {
                if (!option) return '';
                if (typeof option === 'string') return option;
                return `${option.productName || ''}${option.sku ? ` [${option.sku}]` : ''}`;
              }}
              isOptionEqualToValue={(option, val) => {
                if (typeof option === 'string' && typeof val === 'string') return option === val;
                return option?.id && val?.id ? option.id === val.id : option?.productName === val?.productName;
              }}
              value={(() => {
                try {
                  if (formData.productInterests && formData.productInterests.trim().startsWith('[')) {
                    const parsed = JSON.parse(formData.productInterests);
                    if (Array.isArray(parsed)) return parsed;
                  }
                } catch { /* ignore */ }
                return formData.requirement
                  ? formData.requirement.split(',').map(s => s.trim()).filter(Boolean)
                  : [];
              })()}
              onChange={(_, vals) => {
                const structured = (vals || []).map(v => {
                  if (typeof v === 'string') {
                    return { productId: null, productName: v.trim(), sku: '', sellingPrice: 0, quantity: 1 };
                  }
                  return {
                    productId: v.id || v.productId || null,
                    productName: v.productName || '',
                    sku: v.sku || '',
                    sellingPrice: Number(v.sellingPrice || v.price || 0),
                    quantity: Number(v.quantity || 1)
                  };
                }).filter(x => x.productName);
                const reqText = structured.map(x => x.productName).join(', ');
                const totalEst = structured.reduce((sum, x) => sum + (Number(x.sellingPrice || 0) * Number(x.quantity || 1)), 0);
                setFormData(prev => ({
                  ...prev,
                  productInterests: structured.length > 0 ? JSON.stringify(structured) : '',
                  requirement: reqText,
                  estimatedDealValue: totalEst > 0 ? String(totalEst) : prev.estimatedDealValue
                }));
              }}
              renderOption={(props, option) => {
                const { key, ...restProps } = props;
                if (typeof option === 'string') {
                  return <Box component="li" key={key} {...restProps}>{option}</Box>;
                }
                return (
                  <Box component="li" key={key || option.id} {...restProps} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', py: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar variant="rounded" sx={{ width: 32, height: 32, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main' }}>
                        <Inventory2 sx={{ fontSize: 18 }} />
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={700}>{option.productName}</Typography>
                        <Typography variant="caption" color="text.secondary">SKU: {option.sku || 'N/A'}</Typography>
                      </Box>
                    </Box>
                    <Typography variant="body2" fontWeight={800} color="primary.main">
                      ₹{Number(option.sellingPrice || 0).toLocaleString('en-IN')}
                    </Typography>
                  </Box>
                );
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Interested Products / Requirement (Multiple)"
                  placeholder="Select one or more catalog products..."
                  helperText="You can select multiple products; total value & requirement auto-update"
                />
              )}
            />
          </Box>

          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Commercial & Technical Notes
            </Typography>
            <TextField
              fullWidth
              size="small"
              multiline
              rows={3}
              label="Detailed Notes & Commercial Description"
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              placeholder="Record customer preferences, monthly order volumes, dispatch timelines, fleet size, or specific criteria..."
            />
          </Box>
        </Box>
      </Card>

      {/* ── CARD 4: ADDRESS & GEOGRAPHICAL LOCATION (FULL WIDTH) ────── */}
      <Card sx={cardStyle}>
        <Box sx={sectionHeaderSx}>
          <Box sx={{ p: 1, borderRadius: 1, bgcolor: alpha(theme.palette.success.main, 0.1), color: 'success.main', display: 'flex' }}>
            <LocationOn />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              4. Address & Geographical Location
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Territory assignment, state, city, and full facility / showroom physical address
            </Typography>
          </Box>
        </Box>

        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: '2fr 1fr 1fr' },
          gap: 2.5
        }}>
          <TextField
            fullWidth
            size="small"
            label="Full Street Address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="e.g. Plot No 42, MIDC Industrial Area, Phase II"
          />

          <Autocomplete
            freeSolo
            autoHighlight
            size="small"
            options={masterStates.map(st => st.stateName).filter(Boolean)}
            value={formData.state || null}
            inputValue={formData.state || ''}
            onInputChange={(_, newInputValue) => {
              setFormData(prev => ({
                ...prev,
                state: newInputValue,
                city: newInputValue !== prev.state ? '' : prev.city
              }));
            }}
            onChange={(_, newValue) => {
              const val = newValue || '';
              setFormData(prev => ({
                ...prev,
                state: val,
                city: val !== prev.state ? '' : prev.city
              }));
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="State"
                placeholder="Search or select state"
              />
            )}
          />

          <Autocomplete
            freeSolo
            autoHighlight
            size="small"
            options={masterCities.map(c => c.cityName).filter(Boolean)}
            value={formData.city || null}
            inputValue={formData.city || ''}
            noOptionsText={formData.state ? 'No matching city — type to enter' : 'Select a state first'}
            onInputChange={(_, newInputValue) => {
              setFormData(prev => ({ ...prev, city: newInputValue }));
            }}
            onChange={(_, newValue) => {
              setFormData(prev => ({ ...prev, city: newValue || '' }));
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="City"
                placeholder={masterCities.length > 0 ? 'Search or select city' : 'Select state or type city'}
              />
            )}
          />
        </Box>
      </Card>

      {/* ── CARD 5: INITIAL FOLLOW-UP CADENCE (OPTIONAL) ───────────── */}
      {!isEdit && (
        <Card sx={{
          ...cardStyle,
          border: `1px solid ${formData.scheduleFollowUp ? alpha(theme.palette.warning.main, 0.55) : theme.palette.divider}`,
          bgcolor: formData.scheduleFollowUp ? alpha(theme.palette.warning.main, 0.02) : 'background.paper',
          transition: 'all 0.2s ease'
        }}>
          <Box
            onClick={() => handleToggleFollowUp(!formData.scheduleFollowUp)}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 2,
              cursor: 'pointer',
              mb: formData.scheduleFollowUp ? 2.5 : 0
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ p: 1, borderRadius: 1, bgcolor: alpha(theme.palette.warning.main, 0.14), color: 'warning.main', display: 'flex' }}>
                <Event />
              </Box>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    5. Schedule Initial Follow-Up
                  </Typography>
                  <Chip
                    label={formData.scheduleFollowUp ? 'Scheduled' : 'Optional'}
                    size="small"
                    color={formData.scheduleFollowUp ? 'warning' : 'default'}
                    variant={formData.scheduleFollowUp ? 'filled' : 'outlined'}
                    sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                  />
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Automatically create a calendar activity and reminder for the assigned sales rep upon lead creation
                </Typography>
              </Box>
            </Box>
            <Switch
              checked={formData.scheduleFollowUp}
              onClick={e => e.stopPropagation()}
              onChange={e => handleToggleFollowUp(e.target.checked)}
              color="warning"
            />
          </Box>

          {formData.scheduleFollowUp && (
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2.5,
              pt: 2.5,
              borderTop: `1px dashed ${alpha(theme.palette.divider, 0.9)}`
            }}>
              <FormControl fullWidth size="small">
                <InputLabel>Follow-Up Type</InputLabel>
                <Select
                  value={formData.followUpType}
                  name="followUpType"
                  label="Follow-Up Type"
                  onChange={handleChange}
                >
                  {FOLLOWUP_TYPES.map(ft => (
                    <MenuItem key={ft} value={ft}>{ft}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box>
                <TextField
                  fullWidth
                  required
                  size="small"
                  type="datetime-local"
                  label="Scheduled Date & Time"
                  name="followUpDate"
                  value={formData.followUpDate}
                  onChange={handleChange}
                  error={Boolean(errors.followUpDate)}
                  helperText={errors.followUpDate}
                  InputLabelProps={{ shrink: true }}
                />
                <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.75 }}>
                  {[
                    { label: 'Tomorrow 11 AM', days: 1, hour: 11 },
                    { label: 'In 2 Days', days: 2, hour: 11 },
                    { label: 'Next Week', days: 7, hour: 10 }
                  ].map(preset => (
                    <Chip
                      key={preset.label}
                      label={preset.label}
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        setFormData(p => ({ ...p, followUpDate: getLocalDateTimeStr(preset.days, preset.hour) }));
                        if (errors.followUpDate) setErrors(prev => ({ ...prev, followUpDate: '' }));
                      }}
                      sx={{
                        height: 22,
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        '&:hover': { bgcolor: alpha(theme.palette.warning.main, 0.1), borderColor: 'warning.main' }
                      }}
                    />
                  ))}
                </Stack>
              </Box>

              <Box sx={{ gridColumn: '1 / -1' }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  size="small"
                  label="Follow-Up Agenda & Goals"
                  name="followUpNotes"
                  value={formData.followUpNotes}
                  onChange={handleChange}
                  placeholder="e.g. Intro discovery call to understand monthly requirements and price expectations..."
                />
              </Box>
            </Box>
          )}
        </Card>
      )}

      {/* ── BOTTOM STICKY ACTION BAR ─────────────────────────────────── */}
      <Card sx={{
        p: 2.5,
        borderRadius: '16px',
        bgcolor: '#fff',
        border: `1px solid ${theme.palette.divider}`,
        boxShadow: '0 -4px 24px rgba(0,0,0,0.04)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 2,
        position: 'sticky',
        bottom: 16,
        zIndex: 10
      }}>
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/crm/leads')}
          disabled={loading}
          sx={{ borderRadius: 999 }}
        >
          Cancel & Return to List
        </Button>

        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          {!isEdit && (
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<SaveAlt />}
              onClick={() => handleSave(true, false)}
              disabled={loading}
              sx={{ borderRadius: 999 }}
            >
              Save as Draft
            </Button>
          )}
          {!isEdit && (
            <Button
              variant="outlined"
              color="primary"
              startIcon={<Add />}
              onClick={() => handleSave(false, true)}
              disabled={loading}
              sx={{ borderRadius: 999 }}
            >
              Save & Add Another
            </Button>
          )}
          <Button
            variant="contained"
            size="medium"
            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <CheckCircle />}
            onClick={() => handleSave(false, false)}
            disabled={loading}
            sx={{ borderRadius: 999, fontWeight: 800, px: 3.5 }}
          >
            {loading ? 'Saving...' : isEdit ? 'Update Lead' : 'Save Lead'}
          </Button>
        </Box>
      </Card>
    </Box>
  );
}

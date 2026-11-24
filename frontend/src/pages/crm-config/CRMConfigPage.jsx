import { useEffect, useState } from 'react';
import {
  Box, Typography, Grid, TextField, MenuItem,
  Switch, Button, CircularProgress, Alert,
  Accordion, AccordionSummary, AccordionDetails,
  alpha, useTheme, Chip,
} from '@mui/material';
import {
  Save, ExpandMore, Leaderboard, Campaign, Assessment, SettingsInputComponent,
} from '@mui/icons-material';
import { companyService, crmConfigService } from '../../services/apiServices';

const FeatureToggle = ({ id, label, description, checked, onChange }) => (
  <Box sx={{
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    py: 1.5,
    borderBottom: '1px solid',
    borderColor: 'divider',
    '&:last-child': { borderBottom: 'none' },
  }}>
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
      {description && (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{description}</Typography>
      )}
    </Box>
    <Switch id={id} checked={checked} onChange={onChange} size="small" color="primary" />
  </Box>
);

const AccordionSection = ({ icon, title, description, children, defaultExpanded = false }) => {
  const theme = useTheme();
  return (
    <Accordion defaultExpanded={defaultExpanded}>
      <AccordionSummary
        expandIcon={<ExpandMore sx={{ color: 'text.secondary' }} />}
        sx={{ px: 2.5 }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{
            width: 34, height: 34, borderRadius: '8px',
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'primary.main', flexShrink: 0,
          }}>
            {icon}
          </Box>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{title}</Typography>
            {description && (
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>{description}</Typography>
            )}
          </Box>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 3, pt: 0, pb: 1 }}>
        {children}
      </AccordionDetails>
    </Accordion>
  );
};

export default function CRMConfigPage({ companyId: propCompanyId }) {
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(propCompanyId || '');
  const [config, setConfig] = useState({
    // Lead Management
    leadImport: true,
    leadExport: true,
    leadAssignment: true,
    leadReminder: true,
    leadScoring: false,
    bulkLeadUpload: false,
    // Communication
    emailIntegration: false,
    smsAlerts: false,
    whatsappNotifications: false,
    // Reporting & Activity
    activityLog: true,
    leadAnalytics: false,
    customReports: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!propCompanyId) {
      companyService.getAll({ pageSize: 999 }).then(({ data }) => setCompanies(data.data?.items || []));
    }
  }, [propCompanyId]);

  useEffect(() => {
    if (propCompanyId) loadConfig(propCompanyId);
  }, [propCompanyId]);

  const loadConfig = async (companyId) => {
    setSelectedCompany(companyId);
    setLoading(true);
    try {
      const { data } = await crmConfigService.get(companyId);
      if (data.data) setConfig(prev => ({ ...prev, ...data.data }));
    } catch {} finally { setLoading(false); }
  };

  const toggle = (key) => setConfig((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleSave = async () => {
    setSaving(true); setSuccess(''); setError('');
    try {
      await crmConfigService.save(selectedCompany, config);
      setSuccess('CRM configuration saved!');
    } catch { setError('Failed to save configuration.'); }
    finally { setSaving(false); }
  };

  const enabledCount = Object.values(config).filter(Boolean).length;

  return (
    <Box>
      {!propCompanyId && (
        <Box sx={{ mb: 3.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>CRM Configuration</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Enable or disable CRM features per company</Typography>
        </Box>
      )}

      {!propCompanyId && (
        <Box sx={{ mb: 3 }}>
          <TextField
            id="crm-company"
            select
            label="Select Company"
            value={selectedCompany}
            onChange={(e) => loadConfig(e.target.value)}
            sx={{ minWidth: 280 }}
          >
            {companies.map((c) => <MenuItem key={c.id} value={c.id}>{c.companyName}</MenuItem>)}
          </TextField>
        </Box>
      )}

      {!selectedCompany ? (
        <Box sx={{ py: 4, textAlign: 'center' }}>
          <Leaderboard sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">Select a company to configure CRM features</Typography>
        </Box>
      ) : loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
          {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

          {/* Summary chip */}
          <Box sx={{ mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              label={`${enabledCount} feature${enabledCount !== 1 ? 's' : ''} enabled`}
              size="small"
              color="primary"
              variant="outlined"
            />
          </Box>

          {/* Accordion Sections */}
          <Box sx={{ borderRadius: 1.5, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
            <AccordionSection
              icon={<Leaderboard sx={{ fontSize: 18 }} />}
              title="Lead Management"
              description="Control lead handling and pipeline features"
              defaultExpanded
            >
              <FeatureToggle id="crm-lead-import" label="Lead Import" description="Import leads via CSV or Excel" checked={config.leadImport} onChange={() => toggle('leadImport')} />
              <FeatureToggle id="crm-lead-export" label="Lead Export" description="Export leads to CSV or Excel" checked={config.leadExport} onChange={() => toggle('leadExport')} />
              <FeatureToggle id="crm-lead-assignment" label="Lead Assignment" description="Assign leads to specific sales representatives" checked={config.leadAssignment} onChange={() => toggle('leadAssignment')} />
              <FeatureToggle id="crm-lead-reminder" label="Lead Reminders" description="Schedule follow-up reminders for leads" checked={config.leadReminder} onChange={() => toggle('leadReminder')} />
              <FeatureToggle id="crm-lead-scoring" label="Lead Scoring" description="Automatically score leads based on behaviour" checked={config.leadScoring} onChange={() => toggle('leadScoring')} />
              <FeatureToggle id="crm-bulk-upload" label="Bulk Lead Upload" description="Upload large batches of leads at once" checked={config.bulkLeadUpload} onChange={() => toggle('bulkLeadUpload')} />
            </AccordionSection>

            <AccordionSection
              icon={<Campaign sx={{ fontSize: 18 }} />}
              title="Communication"
              description="Notification and outreach channels"
            >
              <FeatureToggle id="crm-email" label="Email Integration" description="Send and track emails from within CRM" checked={config.emailIntegration} onChange={() => toggle('emailIntegration')} />
              <FeatureToggle id="crm-sms" label="SMS Alerts" description="Send SMS notifications to leads and customers" checked={config.smsAlerts} onChange={() => toggle('smsAlerts')} />
              <FeatureToggle id="crm-whatsapp" label="WhatsApp Notifications" description="Send WhatsApp messages via API integration" checked={config.whatsappNotifications} onChange={() => toggle('whatsappNotifications')} />
            </AccordionSection>

            <AccordionSection
              icon={<Assessment sx={{ fontSize: 18 }} />}
              title="Reporting & Activity"
              description="Audit trails, analytics, and reports"
            >
              <FeatureToggle id="crm-activity-log" label="Activity Log" description="Track all CRM actions and user activity" checked={config.activityLog} onChange={() => toggle('activityLog')} />
              <FeatureToggle id="crm-analytics" label="Lead Analytics" description="Visual charts for lead pipeline and conversion" checked={config.leadAnalytics} onChange={() => toggle('leadAnalytics')} />
              <FeatureToggle id="crm-reports" label="Custom Reports" description="Build and export custom CRM reports" checked={config.customReports} onChange={() => toggle('customReports')} />
            </AccordionSection>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            <Button
              id="crm-save"
              variant="contained"
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
              onClick={handleSave}
              disabled={saving}
              size="large"
            >
              Save CRM Config
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}

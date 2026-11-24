import { useEffect, useState } from 'react';
import {
  Box, Typography, Card, CardContent, TextField, MenuItem, Tabs, Tab,
  Avatar, alpha, useTheme, Divider, Chip,
} from '@mui/material';
import { Business } from '@mui/icons-material';
import { companyService, moduleService } from '../../services/apiServices';
import ModulesPage from '../modules/ModulesPage';
import CRMConfigPage from '../crm-config/CRMConfigPage';
import CommerceConfigPage from '../commerce-config/CommerceConfigPage';
import BrandingPage from '../branding/BrandingPage';
import WebsiteModulePage from './WebsiteModulePage';

const TABS = [
  { label: 'General', id: 'tab-general' },
  { label: 'Modules', id: 'tab-modules' },
  { label: 'CRM', id: 'tab-crm' },
  { label: 'Commerce', id: 'tab-commerce' },
  { label: 'Branding', id: 'tab-branding' },
  { label: 'Website', id: 'tab-website' },
];

const TabPanel = ({ children, value, index }) => (
  <div role="tabpanel" hidden={value !== index} id={`settings-tabpanel-${index}`}>
    {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
  </div>
);

const GeneralTab = ({ company }) => {
  const theme = useTheme();
  if (!company) return null;

  const fields = [
    { label: 'Company Name', value: company.companyName },
    { label: 'Company Code', value: company.companyCode },
    { label: 'Contact Person', value: company.contactPerson },
    { label: 'Email', value: company.email },
    { label: 'Mobile', value: company.mobile },
    { label: 'Website', value: company.websiteUrl || '—' },
    { label: 'Address', value: company.address || '—' },
    { label: 'Status', value: company.status },
  ];

  return (
    <Box>
      {/* Company Header */}
      <Card sx={{ mb: 3, background: `linear-gradient(135deg, ${alpha(company.themeColor || theme.palette.primary.main, 0.06)} 0%, transparent 100%)` }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
            <Avatar sx={{
              width: 64, height: 64,
              bgcolor: company.themeColor || 'primary.main',
              fontSize: '1.5rem', fontWeight: 800,
              boxShadow: `0 4px 16px ${alpha(company.themeColor || theme.palette.primary.main, 0.4)}`,
              border: `3px solid ${company.themeColor || theme.palette.primary.main}`,
            }}>
              {company.companyName?.[0]}
            </Avatar>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.2 }}>{company.companyName}</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary', fontWeight: 600, bgcolor: 'action.hover', px: 0.75, py: 0.25, borderRadius: 0.75 }}>
                  {company.companyCode}
                </Typography>
                <Chip
                  label={company.status?.charAt(0).toUpperCase() + company.status?.slice(1)}
                  size="small"
                  color={company.status === 'active' ? 'success' : company.status === 'suspended' ? 'error' : 'warning'}
                />
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Details Grid */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2.5 }}>Company Details</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
            {fields.filter(f => f.label !== 'Status').map((f) => (
              <Box key={f.label}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.05em' }}>
                  {f.label}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500, mt: 0.25, color: 'text.primary' }}>
                  {f.value || '—'}
                </Typography>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default function CompanySettingsPage() {
  const theme = useTheme();
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [selectedCompanyObj, setSelectedCompanyObj] = useState(null);
  const [tab, setTab] = useState('tab-general');
  const [moduleConfig, setModuleConfig] = useState(null);

  useEffect(() => {
    companyService.getAll({ pageSize: 999 }).then(({ data }) => {
      setCompanies(data.data?.items || []);
    });
  }, []);

  useEffect(() => {
    if (selectedCompany) {
      moduleService.get(selectedCompany)
        .then(({ data }) => setModuleConfig(data.data))
        .catch(() => setModuleConfig(null));
    } else {
      setModuleConfig(null);
    }
  }, [selectedCompany]);

  const handleCompanyChange = (id) => {
    setSelectedCompany(id);
    const obj = companies.find(c => c.id === id || String(c.id) === String(id));
    setSelectedCompanyObj(obj || null);
    setTab('tab-general');
  };

  const visibleTabs = TABS.filter(t => {
    if (!moduleConfig) return true; // Show all until loaded, or maybe wait? Showing all is fine, but they won't work if they need data. We can keep it simple.
    if (t.id === 'tab-commerce' || t.id === 'tab-website') {
      return moduleConfig.commerceEnabled;
    }
    if (t.id === 'tab-crm') {
      return moduleConfig.crmEnabled;
    }
    return true;
  });

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.2 }}>Company Settings</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Manage modules, CRM, Commerce, and branding for each tenant company
        </Typography>
      </Box>

      {/* Company Selector */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
              <Business sx={{ color: 'primary.main', fontSize: 20 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Select Company
              </Typography>
            </Box>
            <TextField
              id="settings-company"
              select
              size="small"
              value={selectedCompany}
              onChange={(e) => handleCompanyChange(e.target.value)}
              sx={{ minWidth: 280, flex: 1, maxWidth: 420 }}
              placeholder="Choose a company..."
            >
              {companies.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ width: 24, height: 24, bgcolor: c.themeColor || 'primary.main', fontSize: '0.7rem', fontWeight: 700 }}>
                      {c.companyName?.[0]}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1 }}>{c.companyName}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>{c.companyCode}</Typography>
                    </Box>
                  </Box>
                </MenuItem>
              ))}
            </TextField>

            {selectedCompanyObj && (
              <Chip
                label={selectedCompanyObj.status?.charAt(0).toUpperCase() + selectedCompanyObj.status?.slice(1)}
                size="small"
                color={selectedCompanyObj.status === 'active' ? 'success' : selectedCompanyObj.status === 'suspended' ? 'error' : 'warning'}
              />
            )}
          </Box>
        </CardContent>
      </Card>

      {!selectedCompany ? (
        <Card>
          <CardContent sx={{ p: { xs: 4, md: 8 }, textAlign: 'center' }}>
            <Business sx={{ fontSize: 56, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.secondary' }}>
              Select a company to manage its settings
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.disabled', mt: 0.5 }}>
              Choose from the dropdown above to configure modules, CRM, Commerce, and branding
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Card>
          {/* Tabs */}
          <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              variant="scrollable"
              scrollButtons="auto"
              aria-label="Company Settings Tabs"
              sx={{ px: 2 }}
            >
              {visibleTabs.map((t) => (
                <Tab
                  key={t.id}
                  value={t.id}
                  label={t.label}
                  aria-controls={`settings-tabpanel-${t.id}`}
                />
              ))}
            </Tabs>
          </Box>

          {/* Tab Content */}
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <TabPanel value={tab} index="tab-general">
              <GeneralTab company={selectedCompanyObj} />
            </TabPanel>
            <TabPanel value={tab} index="tab-modules">
              <ModulesPage companyId={selectedCompany} />
            </TabPanel>
            <TabPanel value={tab} index="tab-crm">
              <CRMConfigPage companyId={selectedCompany} />
            </TabPanel>
            <TabPanel value={tab} index="tab-commerce">
              <CommerceConfigPage companyId={selectedCompany} />
            </TabPanel>
            <TabPanel value={tab} index="tab-branding">
              <BrandingPage companyId={selectedCompany} />
            </TabPanel>
            <TabPanel value={tab} index="tab-website">
              <WebsiteModulePage companyId={selectedCompany} />
            </TabPanel>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}

import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, Paper, Divider, useTheme } from '@mui/material';
import { 
  Web, Palette, Payment, Email, Share, Search, WhatsApp, 
  Hub, Person, Storefront, LibraryBooks, Settings, LocalShipping 
} from '@mui/icons-material';

import GeneralConfigTab from './GeneralConfigTab';
import BrandingTab from './BrandingTab';
import PaymentGatewaysTab from './PaymentGatewaysTab';
import ShippingGatewaysTab from './ShippingGatewaysTab';
import EmailConfigTab from './EmailConfigTab';
import SocialMediaTab from './SocialMediaTab';
import CRMIntegrationTab from './CRMIntegrationTab';
import CustomerSettingsTab from './CustomerSettingsTab';
import DealerSettingsTab from './DealerSettingsTab';
import CatalogSettingsTab from './CatalogSettingsTab';

function TabPanel(props) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} id={`website-tabpanel-${index}`} aria-labelledby={`website-tab-${index}`} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

function a11yProps(index) {
  return { id: `website-tab-${index}`, 'aria-controls': `website-tabpanel-${index}` };
}

export default function WebsiteSettingsPage() {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  return (
    <Box sx={{ maxWidth: 1200, margin: '0 auto', pb: 5 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Web sx={{ color: theme.palette.primary.main, fontSize: 32 }} />
          Website Configuration
        </Typography>
        <Typography variant="body1" sx={{ color: 'text.secondary' }}>
          Manage your customer-facing website settings, branding, payments, emails, and social links.
        </Typography>
      </Box>

      <Paper elevation={0} sx={{ borderRadius: 1, border: `1px solid ${theme.palette.divider}`, overflow: 'hidden' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper', px: 2, pt: 2 }}>
          <Tabs 
            value={tabValue} 
            onChange={handleTabChange} 
            variant="scrollable"
            scrollButtons="auto"
            sx={{ 
              '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.85rem', minHeight: 64, px: 2 },
              '& .Mui-selected': { color: theme.palette.primary.main }
            }}
          >
            <Tab icon={<Web fontSize="small" />} iconPosition="start" label="General & SEO" {...a11yProps(0)} />
            <Tab icon={<Palette fontSize="small" />} iconPosition="start" label="Branding" {...a11yProps(1)} />
            <Tab icon={<Hub fontSize="small" />} iconPosition="start" label="CRM Integration" {...a11yProps(2)} />
            <Tab icon={<Payment fontSize="small" />} iconPosition="start" label="Payments" {...a11yProps(3)} />
            <Tab icon={<LocalShipping fontSize="small" />} iconPosition="start" label="Shipping" {...a11yProps(4)} />
            <Tab icon={<Person fontSize="small" />} iconPosition="start" label="Customer Settings" {...a11yProps(5)} />
            <Tab icon={<Storefront fontSize="small" />} iconPosition="start" label="Dealer Settings" {...a11yProps(6)} />
            <Tab icon={<LibraryBooks fontSize="small" />} iconPosition="start" label="Catalog Settings" {...a11yProps(7)} />
            <Tab icon={<Email fontSize="small" />} iconPosition="start" label="Email Settings" {...a11yProps(8)} />
            <Tab icon={<Share fontSize="small" />} iconPosition="start" label="Social Media" {...a11yProps(9)} />
          </Tabs>
        </Box>

        <Box sx={{ p: 3, bgcolor: theme.palette.mode === 'dark' ? 'background.default' : '#fcfcfc', minHeight: 500 }}>
          <TabPanel value={tabValue} index={0}>
            <GeneralConfigTab />
          </TabPanel>
          <TabPanel value={tabValue} index={1}>
            <BrandingTab />
          </TabPanel>
          <TabPanel value={tabValue} index={2}>
            <CRMIntegrationTab />
          </TabPanel>
          <TabPanel value={tabValue} index={3}>
            <PaymentGatewaysTab />
          </TabPanel>
          <TabPanel value={tabValue} index={4}>
            <ShippingGatewaysTab />
          </TabPanel>
          <TabPanel value={tabValue} index={5}>
            <CustomerSettingsTab />
          </TabPanel>
          <TabPanel value={tabValue} index={6}>
            <DealerSettingsTab />
          </TabPanel>
          <TabPanel value={tabValue} index={7}>
            <CatalogSettingsTab />
          </TabPanel>
          <TabPanel value={tabValue} index={8}>
            <EmailConfigTab />
          </TabPanel>
          <TabPanel value={tabValue} index={9}>
            <SocialMediaTab />
          </TabPanel>
        </Box>
      </Paper>
    </Box>
  );
}

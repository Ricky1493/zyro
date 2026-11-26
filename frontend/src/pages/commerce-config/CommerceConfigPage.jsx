import { useEffect, useState } from 'react';
import {
  Box, Typography, Grid, TextField, MenuItem,
  Switch, Button, CircularProgress, Alert, Divider,
  Accordion, AccordionSummary, AccordionDetails, alpha, useTheme,
} from '@mui/material';
import {
  Save, ExpandMore, Inventory, LocalShipping, Store,
  PeopleAlt, DirectionsCar, Language, Payment, ManageSearch,
} from '@mui/icons-material';
import { companyService, commerceConfigService } from '../../services/apiServices';

const FeatureToggle = ({ id, label, description, checked, onChange, disabled, disabledMessage }) => (
  <Box sx={{
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    py: 1.5,
    borderBottom: '1px solid',
    borderColor: 'divider',
    opacity: disabled ? 0.6 : 1,
    '&:last-child': { borderBottom: 'none' },
  }}>
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
      {description && (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{description}</Typography>
      )}
      {disabled && disabledMessage && (
        <Typography variant="caption" sx={{ color: 'error.main', display: 'block', mt: 0.5 }}>{disabledMessage}</Typography>
      )}
    </Box>
    <Switch id={id} checked={checked} onChange={onChange} disabled={disabled} size="small" color="secondary" />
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
            bgcolor: alpha(theme.palette.secondary.main, 0.1),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'secondary.main', flexShrink: 0,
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

export default function CommerceConfigPage({ companyId: propCompanyId }) {
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(propCompanyId || '');
  const [cfg, setCfg] = useState({
    invManagement: true,
    invLowStockAlerts: false,
    invNegativeStock: false,
    invMultiWarehouse: false,
    invStockReservation: false,
    invBatchTracking: false,
    invSerialTracking: false,
    
    ordPartialDispatch: false,
    ordMultipleDispatches: false,
    ordMultipleTracking: false,
    ordReturnManagement: false,
    ordEnableOrders: false,
    ordOrderApproval: false,
    ordOrderCancellation: false,
    ordOrderEdit: false,
    ordAutoOrderNumber: false,
    ordCustomerOrders: false,
    ordDealerOrders: false,
    ordSalesExecOrders: false,

    dlrDealerManagement: false,
    dlrDealerLogin: false,
    dlrDealerPricing: false,
    dlrBulkOrders: false,
    dlrCreditLimit: false,
    dlrOutstandingTracking: false,
    dlrRegistrationApproval: false,
    dlrTerritories: false,
    dlrMultipleAddresses: false,
    dlrOrderHistory: false,

    fsVisitManagement: false,
    fsGpsCheckin: false,
    fsOrderOnBehalf: false,
    fsBeatPlan: false,
    fsCustomerVisits: false,
    fsDealerVisits: false,
    fsLeadVisits: false,
    fsPhotoCapture: false,
    fsVisitNotes: false,

    custCustomerLogin: true,
    custGuestCheckout: true,
    custWishlist: true,
    custLoyaltyPoints: false,
    custCustomerManagement: false,
    custCustomerRegistration: false,
    custMultipleAddresses: false,
    custBillingAddress: false,
    custShippingAddress: false,
    custOrderHistory: false,

    payPaymentGateway: false,
    payCod: true,
    payPartialPayment: false,
    payGatewayMandatory: false,
    payDealerCredit: false,
    payOfflineBank: false,
    payManualEntry: false,

    webBlogs: false,
    webTestimonials: false,
    webSeo: false,
    webHomepageBanners: false,
    webAboutUs: false,
    webContactUs: false,
    webFaq: false,
    webProductEnquiry: false,
    webAnalytics: false,

    crmWebEnquiryToLead: false,
    crmProductEnquiryToLead: false,
    crmDealerEnquiryToLead: false,
    crmAutoLeadAssignment: false,
    crmAutoFollowup: false,

    prodImages: false,
    prodDocuments: false,
    prodVideos: false,
    prodVariants: false,
    prodSeo: false,
    prodReviews: false,

    websiteOrderingMode: 3,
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

  const [modules, setModules] = useState(null);

  const loadConfig = async (companyId) => {
    setSelectedCompany(companyId);
    setLoading(true);
    try {
      const [configRes, moduleRes] = await Promise.all([
        commerceConfigService.get(companyId),
        moduleService.get(companyId)
      ]);
      if (configRes.data.data) setCfg(prev => ({ ...prev, ...configRes.data.data }));
      if (moduleRes.data.data) setModules(moduleRes.data.data);
    } catch (e) {
      console.error("Failed to load config/modules", e);
    } finally { 
      setLoading(false); 
    }
  };

  const toggle = (key) => setCfg((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleSave = async () => {
    setSaving(true); setSuccess(''); setError('');
    try {
      await commerceConfigService.save(selectedCompany, cfg);
      setSuccess('Commerce configuration saved!');
    } catch (err) { 
      console.error(err); 
      setError(err.response?.data?.message || err.message || 'Failed to save.'); 
    }
    finally { setSaving(false); }
  };

  return (
    <Box>
      {!propCompanyId && (
        <Box sx={{ mb: 3.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>Commerce Configuration</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Enable or disable Commerce features per company</Typography>
        </Box>
      )}

      {!propCompanyId && (
        <Box sx={{ mb: 3 }}>
          <TextField
            id="cc-company"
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
          <ManageSearch sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">Select a company to configure Commerce features</Typography>
        </Box>
      ) : loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
          {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

          {/* Accordion Sections */}
          <Box sx={{ borderRadius: 1.5, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
            <AccordionSection
              icon={<ManageSearch sx={{ fontSize: 18 }} />}
              title="Website Ordering Mode"
              description="Configure how customers interact with your products online"
              defaultExpanded
            >
              <Box sx={{ py: 1 }}>
                {modules?.saEnquiryEnabled === false && (
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    Enquiry features are currently disabled by the Super Administrator.
                  </Alert>
                )}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box
                    onClick={() => { if (modules?.saEnquiryEnabled !== false) setCfg(prev => ({ ...prev, websiteOrderingMode: 1 })) }}
                    sx={{
                      p: 2, borderRadius: 1, border: '2px solid', 
                      cursor: modules?.saEnquiryEnabled === false ? 'not-allowed' : 'pointer',
                      opacity: modules?.saEnquiryEnabled === false ? 0.5 : 1,
                      borderColor: cfg.websiteOrderingMode === 1 ? 'secondary.main' : 'divider',
                      bgcolor: cfg.websiteOrderingMode === 1 ? alpha('#9c27b0', 0.05) : 'transparent',
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Enquiry Only</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Customer submits enquiry only. Creates CRM Lead. (e.g. Gabriel)</Typography>
                  </Box>
                  <Box
                    onClick={() => setCfg(prev => ({ ...prev, websiteOrderingMode: 2 }))}
                    sx={{
                      p: 2, borderRadius: 1, border: '2px solid', cursor: 'pointer',
                      borderColor: cfg.websiteOrderingMode === 2 ? 'secondary.main' : 'divider',
                      bgcolor: cfg.websiteOrderingMode === 2 ? alpha('#9c27b0', 0.05) : 'transparent',
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Order Only</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Customer places order directly. (e.g. Standard E-Commerce)</Typography>
                  </Box>
                  <Box
                    onClick={() => { if (modules?.saEnquiryEnabled !== false) setCfg(prev => ({ ...prev, websiteOrderingMode: 3 })) }}
                    sx={{
                      p: 2, borderRadius: 1, border: '2px solid', 
                      cursor: modules?.saEnquiryEnabled === false ? 'not-allowed' : 'pointer',
                      opacity: modules?.saEnquiryEnabled === false ? 0.5 : 1,
                      borderColor: cfg.websiteOrderingMode === 3 ? 'secondary.main' : 'divider',
                      bgcolor: cfg.websiteOrderingMode === 3 ? alpha('#9c27b0', 0.05) : 'transparent',
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Both</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>Customer can place order or send enquiry. (e.g. Gupta Motors)</Typography>
                  </Box>
                </Box>
              </Box>
            </AccordionSection>
            <AccordionSection
              icon={<Inventory sx={{ fontSize: 18 }} />}
              title="Inventory"
              description="Stock tracking and availability"
              defaultExpanded
            >
              <FeatureToggle id="cc-inv-management" label="Inventory Management" description="Track stock levels per product" checked={cfg.invManagement} onChange={() => toggle('invManagement')} />
              <FeatureToggle id="cc-inv-alerts" label="Low Stock Alerts" description="Notify when stock falls below threshold" checked={cfg.invLowStockAlerts} onChange={() => toggle('invLowStockAlerts')} />
              <FeatureToggle id="cc-inv-negative" label="Negative Stock Allowed" description="Allow orders even when stock is below zero." checked={cfg.invNegativeStock} onChange={() => toggle('invNegativeStock')} />
              <FeatureToggle id="cc-inv-multi" label="Multi Warehouse" description="Support multiple warehouses and stock locations." checked={cfg.invMultiWarehouse} onChange={() => toggle('invMultiWarehouse')} />
              <FeatureToggle id="cc-inv-reservation" label="Stock Reservation" description="Reserve stock during order processing." checked={cfg.invStockReservation} onChange={() => toggle('invStockReservation')} />
              <FeatureToggle id="cc-inv-batch" label="Batch / Lot Tracking" description="Track inventory by batch number." checked={cfg.invBatchTracking} onChange={() => toggle('invBatchTracking')} />
              <FeatureToggle id="cc-inv-serial" label="Serial Number Tracking" description="Track inventory by serial number." checked={cfg.invSerialTracking} onChange={() => toggle('invSerialTracking')} />
            </AccordionSection>

            <AccordionSection
              icon={<LocalShipping sx={{ fontSize: 18 }} />}
              title="Orders"
              description="Order processing and dispatch"
            >
              <FeatureToggle id="cc-ord-enable" label="Enable Orders" description="Enable order processing module." checked={cfg.ordEnableOrders} onChange={() => toggle('ordEnableOrders')} />
              <FeatureToggle id="cc-ord-approval" label="Order Approval" description="Orders require approval before processing." checked={cfg.ordOrderApproval} onChange={() => toggle('ordOrderApproval')} />
              <FeatureToggle id="cc-ord-cancel" label="Order Cancellation" description="Allow cancellation of orders." checked={cfg.ordOrderCancellation} onChange={() => toggle('ordOrderCancellation')} />
              <FeatureToggle id="cc-ord-edit" label="Order Edit After Creation" description="Allow editing after order creation." checked={cfg.ordOrderEdit} onChange={() => toggle('ordOrderEdit')} />
              <FeatureToggle id="cc-ord-auto" label="Auto Order Number" description="Generate automatic order numbers." checked={cfg.ordAutoOrderNumber} onChange={() => toggle('ordAutoOrderNumber')} />
              <FeatureToggle id="cc-ord-cust" label="Customer Orders" description="Allow customers to place orders." checked={cfg.ordCustomerOrders} onChange={() => toggle('ordCustomerOrders')} />
              <FeatureToggle id="cc-ord-dlr" label="Dealer Orders" description="Allow dealers to place orders." checked={cfg.ordDealerOrders} onChange={() => toggle('ordDealerOrders')} />
              <FeatureToggle id="cc-ord-sales" label="Sales Executive Orders" description="Allow employees to create orders on behalf of customers or dealers." checked={cfg.ordSalesExecOrders} onChange={() => toggle('ordSalesExecOrders')} />
              <FeatureToggle id="cc-ord-partial" label="Partial Dispatch" description="Allow fulfilling part of an order" checked={cfg.ordPartialDispatch} onChange={() => toggle('ordPartialDispatch')} />
              <FeatureToggle id="cc-ord-multi" label="Multiple Dispatches" description="Split orders across multiple shipments" checked={cfg.ordMultipleDispatches} onChange={() => toggle('ordMultipleDispatches')} />
              <FeatureToggle id="cc-ord-tracking" label="Multiple Tracking Numbers" description="Attach multiple tracking numbers" checked={cfg.ordMultipleTracking} onChange={() => toggle('ordMultipleTracking')} />
              <FeatureToggle id="cc-ord-returns" label="Return Management" description="Enable product returns and refunds" checked={cfg.ordReturnManagement} onChange={() => toggle('ordReturnManagement')} />
            </AccordionSection>

            <AccordionSection
              icon={<PeopleAlt sx={{ fontSize: 18 }} />}
              title="Customers"
              description="Customer portal and account features"
            >
              {modules?.saCustomerLoginEnabled === false && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  Customer Login is currently disabled by the Super Administrator.
                </Alert>
              )}
              <FeatureToggle id="cc-cust-management" label="Customer Management" description="Enable customer master management." checked={cfg.custCustomerManagement} onChange={() => toggle('custCustomerManagement')} />
              <FeatureToggle id="cc-cust-login" label="Customer Login" description="Allow customers to register and log in" checked={cfg.custCustomerLogin} onChange={() => toggle('custCustomerLogin')} disabled={modules?.saCustomerLoginEnabled === false} />
              <FeatureToggle id="cc-cust-reg" label="Customer Registration" description="Allow customer self-registration." checked={cfg.custCustomerRegistration} onChange={() => toggle('custCustomerRegistration')} />
              <FeatureToggle id="cc-cust-guest" label="Guest Checkout" description="Purchase without registration" checked={cfg.custGuestCheckout} onChange={() => toggle('custGuestCheckout')} />
              <FeatureToggle id="cc-cust-wishlist" label="Wishlist" description="Save products for later" checked={cfg.custWishlist} onChange={() => toggle('custWishlist')} />
              <FeatureToggle id="cc-cust-loyalty" label="Loyalty Points" description="Reward repeat customers" checked={cfg.custLoyaltyPoints} onChange={() => toggle('custLoyaltyPoints')} />
              <FeatureToggle id="cc-cust-multi-addr" label="Multiple Addresses" description="Allow customers to maintain multiple addresses." checked={cfg.custMultipleAddresses} onChange={() => toggle('custMultipleAddresses')} />
              <FeatureToggle id="cc-cust-bill-addr" label="Billing Address" description="Support billing address selection." checked={cfg.custBillingAddress} onChange={() => toggle('custBillingAddress')} />
              <FeatureToggle id="cc-cust-ship-addr" label="Shipping Address" description="Support shipping address selection." checked={cfg.custShippingAddress} onChange={() => toggle('custShippingAddress')} />
              <FeatureToggle id="cc-cust-history" label="Customer Order History" description="Maintain customer purchase history." checked={cfg.custOrderHistory} onChange={() => toggle('custOrderHistory')} />
            </AccordionSection>

            <AccordionSection
              icon={<DirectionsCar sx={{ fontSize: 18 }} />}
              title="Dealers"
              description="Dealer portal and B2B features"
            >
              {modules?.saDealerLoginEnabled === false && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  Dealer Login is currently disabled by the Super Administrator.
                </Alert>
              )}
              <FeatureToggle id="cc-dlr-management" label="Dealer Management" description="Manage dealer accounts and territories" checked={cfg.dlrDealerManagement} onChange={() => toggle('dlrDealerManagement')} />
              <FeatureToggle id="cc-dlr-reg" label="Dealer Registration Approval" description="Dealer accounts require approval." checked={cfg.dlrRegistrationApproval} onChange={() => toggle('dlrRegistrationApproval')} />
              <FeatureToggle id="cc-dlr-login" label="Dealer Login" description="Dealers log in via the same website" checked={cfg.dlrDealerLogin} onChange={() => toggle('dlrDealerLogin')} disabled={modules?.saDealerLoginEnabled === false} />
              <FeatureToggle id="cc-dlr-pricing" label="Dealer Pricing" description="Show special pricing to dealers" checked={cfg.dlrDealerPricing} onChange={() => toggle('dlrDealerPricing')} />
              <FeatureToggle id="cc-dlr-bulk" label="Bulk Orders" description="Allow large quantity orders with volume pricing" checked={cfg.dlrBulkOrders} onChange={() => toggle('dlrBulkOrders')} />
              <FeatureToggle id="cc-dlr-credit" label="Credit Limit" description="Enable dealer credit limit management." checked={cfg.dlrCreditLimit} onChange={() => toggle('dlrCreditLimit')} />
              <FeatureToggle id="cc-dlr-out" label="Outstanding Tracking" description="Track dealer outstanding balances." checked={cfg.dlrOutstandingTracking} onChange={() => toggle('dlrOutstandingTracking')} />
              <FeatureToggle id="cc-dlr-territories" label="Dealer Territories" description="Assign territories to dealers." checked={cfg.dlrTerritories} onChange={() => toggle('dlrTerritories')} />
              <FeatureToggle id="cc-dlr-addr" label="Multiple Addresses" description="Allow branch and warehouse addresses." checked={cfg.dlrMultipleAddresses} onChange={() => toggle('dlrMultipleAddresses')} />
              <FeatureToggle id="cc-dlr-hist" label="Dealer Order History" description="Maintain dealer order history." checked={cfg.dlrOrderHistory} onChange={() => toggle('dlrOrderHistory')} />
            </AccordionSection>

            <AccordionSection
              icon={<Store sx={{ fontSize: 18 }} />}
              title="Field Sales"
              description="Mobile sales rep features"
            >
              <FeatureToggle id="cc-fs-beat" label="Beat Plan" description="Plan daily routes and visits." checked={cfg.fsBeatPlan} onChange={() => toggle('fsBeatPlan')} />
              <FeatureToggle id="cc-fs-visit" label="Visit Management" description="Track customer visits by sales reps" checked={cfg.fsVisitManagement} onChange={() => toggle('fsVisitManagement')} />
              <FeatureToggle id="cc-fs-cust-vis" label="Customer Visits" description="Allow customer visit tracking." checked={cfg.fsCustomerVisits} onChange={() => toggle('fsCustomerVisits')} />
              <FeatureToggle id="cc-fs-dlr-vis" label="Dealer Visits" description="Allow dealer visit tracking." checked={cfg.fsDealerVisits} onChange={() => toggle('fsDealerVisits')} />
              <FeatureToggle id="cc-fs-lead-vis" label="Lead Visits" description="Allow lead visit tracking." checked={cfg.fsLeadVisits} onChange={() => toggle('fsLeadVisits')} />
              <FeatureToggle id="cc-fs-gps" label="GPS Check-In" description="Geo-verify field visits" checked={cfg.fsGpsCheckin} onChange={() => toggle('fsGpsCheckin')} />
              <FeatureToggle id="cc-fs-photo" label="Photo Capture" description="Capture visit photos." checked={cfg.fsPhotoCapture} onChange={() => toggle('fsPhotoCapture')} />
              <FeatureToggle id="cc-fs-notes" label="Visit Notes" description="Record visit remarks and outcomes." checked={cfg.fsVisitNotes} onChange={() => toggle('fsVisitNotes')} />
              <FeatureToggle id="cc-fs-order" label="Order On Behalf" description="Sales reps place orders for customers" checked={cfg.fsOrderOnBehalf} onChange={() => toggle('fsOrderOnBehalf')} />
            </AccordionSection>

            <AccordionSection
              icon={<Language sx={{ fontSize: 18 }} />}
              title="Website Content"
              description="Public website features"
            >
              <FeatureToggle id="cc-web-banners" label="Homepage Banners" description="Manage homepage sliders and banners." checked={cfg.webHomepageBanners} onChange={() => toggle('webHomepageBanners')} />
              <FeatureToggle id="cc-web-about" label="About Us" description="Manage about us content." checked={cfg.webAboutUs} onChange={() => toggle('webAboutUs')} />
              <FeatureToggle id="cc-web-contact" label="Contact Us" description="Manage contact information." checked={cfg.webContactUs} onChange={() => toggle('webContactUs')} />
              <FeatureToggle id="cc-web-faq" label="FAQ" description="Manage frequently asked questions." checked={cfg.webFaq} onChange={() => toggle('webFaq')} />
              <FeatureToggle id="cc-web-blogs" label="Blogs" description="Publish articles and news" checked={cfg.webBlogs} onChange={() => toggle('webBlogs')} />
              <FeatureToggle id="cc-web-testimonials" label="Testimonials" description="Customer reviews section" checked={cfg.webTestimonials} onChange={() => toggle('webTestimonials')} />
              <FeatureToggle id="cc-web-prod-enq" label="Product Enquiry" description="Allow enquiry from product pages." checked={cfg.webProductEnquiry} onChange={() => toggle('webProductEnquiry')} />
              <FeatureToggle id="cc-web-analytics" label="Website Analytics" description="Track website activity." checked={cfg.webAnalytics} onChange={() => toggle('webAnalytics')} />
              <FeatureToggle id="cc-web-seo" label="SEO Tools" description="Meta tags, sitemaps, and SEO settings" checked={cfg.webSeo} onChange={() => toggle('webSeo')} />
            </AccordionSection>

            <AccordionSection
              icon={<Payment sx={{ fontSize: 18 }} />}
              title="Payments"
              description="Payment methods and gateway"
            >
              <FeatureToggle id="cc-pay-gateway-mand" label="Payment Gateway Mandatory" description="Require online payment before order confirmation." checked={cfg.payGatewayMandatory} onChange={() => toggle('payGatewayMandatory')} />
              <FeatureToggle id="cc-pay-gateway" label="Payment Gateway" description="Accept online payments (Razorpay, Stripe)" checked={cfg.payPaymentGateway} onChange={() => toggle('payPaymentGateway')} />
              <FeatureToggle id="cc-pay-cod" label="Cash on Delivery" description="Allow COD orders" checked={cfg.payCod} onChange={() => toggle('payCod')} />
              <FeatureToggle id="cc-pay-dealer" label="Dealer Credit Orders" description="Allow dealers to place orders without immediate payment." checked={cfg.payDealerCredit} onChange={() => toggle('payDealerCredit')} />
              <FeatureToggle id="cc-pay-bank" label="Offline Bank Transfer" description="Allow bank transfer payment mode." checked={cfg.payOfflineBank} onChange={() => toggle('payOfflineBank')} />
              <FeatureToggle id="cc-pay-partial" label="Partial Payment (only enquiry)" description="Accept advance with balance on delivery" checked={cfg.payPartialPayment} onChange={() => toggle('payPartialPayment')} />
              <FeatureToggle id="cc-pay-manual" label="Manual Payment Entry" description="Admin can record offline payments." checked={cfg.payManualEntry} onChange={() => toggle('payManualEntry')} />
            </AccordionSection>

            <AccordionSection
              icon={<PeopleAlt sx={{ fontSize: 18 }} />}
              title="CRM Integration"
              description="Connecting website inputs to CRM leads"
            >
              <FeatureToggle id="cc-crm-web" label="Website Enquiry To Lead" description="Automatically convert website contact form to lead." checked={cfg.crmWebEnquiryToLead} onChange={() => toggle('crmWebEnquiryToLead')} />
              <FeatureToggle id="cc-crm-prod" label="Product Enquiry To Lead" description="Product enquiries create CRM leads." checked={cfg.crmProductEnquiryToLead} onChange={() => toggle('crmProductEnquiryToLead')} />
              <FeatureToggle id="cc-crm-dlr" label="Dealer Enquiry To Lead" description="Dealer registrations flow as leads." checked={cfg.crmDealerEnquiryToLead} onChange={() => toggle('crmDealerEnquiryToLead')} />
              <FeatureToggle id="cc-crm-auto-assign" label="Auto Lead Assignment" description="Assign leads to sales reps automatically." checked={cfg.crmAutoLeadAssignment} onChange={() => toggle('crmAutoLeadAssignment')} />
              <FeatureToggle id="cc-crm-auto-follow" label="Auto Follow-Up Creation" description="Generate follow-up tasks for new leads." checked={cfg.crmAutoFollowup} onChange={() => toggle('crmAutoFollowup')} />
            </AccordionSection>

            <AccordionSection
              icon={<Inventory sx={{ fontSize: 18 }} />}
              title="Product Management"
              description="Product features and catalog controls"
            >
              <FeatureToggle id="cc-prod-img" label="Product Images" description="Allow product images." checked={cfg.prodImages} onChange={() => toggle('prodImages')} />
              <FeatureToggle id="cc-prod-doc" label="Product Documents" description="Allow product documents." checked={cfg.prodDocuments} onChange={() => toggle('prodDocuments')} />
              <FeatureToggle id="cc-prod-vid" label="Product Videos" description="Allow product videos." checked={cfg.prodVideos} onChange={() => toggle('prodVideos')} />
              <FeatureToggle id="cc-prod-var" label="Product Variants" description="Allow product variants." checked={cfg.prodVariants} onChange={() => toggle('prodVariants')} />
              <FeatureToggle id="cc-prod-seo" label="Product SEO" description="Allow product SEO settings." checked={cfg.prodSeo} onChange={() => toggle('prodSeo')} />
              <FeatureToggle id="cc-prod-rev" label="Product Reviews" description="Allow product reviews." checked={cfg.prodReviews} onChange={() => toggle('prodReviews')} />
            </AccordionSection>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            <Button
              id="cc-save"
              variant="contained"
              color="secondary"
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
              onClick={handleSave}
              disabled={saving}
              size="large"
            >
              Save Commerce Config
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}

import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Dialog, DialogContent, Box, Typography, TextField, Button,
  CircularProgress, Alert, Tabs, Tab, Divider, Paper, RadioGroup,
  FormControlLabel, Radio, Chip
} from '@mui/material';
import { Lock, Person, Email, Phone, Check, Business, Storefront } from '@mui/icons-material';
import { useCustomerAuth } from '../../contexts/CustomerAuthContext';

export default function CustomerAuthModal() {
  const { authModalOpen, authModalTab, closeAuthModal, openAuthModal, login, signup } = useCustomerAuth();
  const { config, branding } = useSelector(s => s.company || {});

  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';

  const [tab, setTab] = useState(authModalTab || 0);
  const [accountType, setAccountType] = useState('Customer'); // 'Customer' | 'Dealer'

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [approvalNotice, setApprovalNotice] = useState('');

  // Signup state
  const [signupData, setSignupData] = useState({
    customerName: '',
    mobile: '',
    email: '',
    password: '',
    companyName: ''
  });
  const [signupLoading, setSignupLoading] = useState(false);

  React.useEffect(() => {
    setTab(authModalTab);
    setApprovalNotice('');
  }, [authModalTab]);

  const canCustomerLogin = config?.custCustomerLogin !== false;
  const canDealerLogin = config?.dlrDealerLogin !== false;
  const canCustomerRegister = config?.custCustomerRegistration !== false;
  const canDealerRegister = config?.dlrDealerRegistration !== false;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setApprovalNotice('');
    const res = await login(loginIdentifier, loginPassword);
    setLoginLoading(false);
    if (!res?.success && res?.message?.includes('approval')) {
      setApprovalNotice(res.message);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setSignupLoading(true);
    setApprovalNotice('');
    const payload = {
      ...signupData,
      userType: accountType,
      companyCode: config?.companyCode || 'demo6'
    };
    const res = await signup(payload);
    setSignupLoading(false);
    if (res?.requiresApproval) {
      setApprovalNotice(res.message || 'Dealer account registered! Pending company administrator approval.');
      setTab(0);
    } else if (res?.success) {
      setTab(0);
    }
  };

  return (
    <Dialog open={authModalOpen} onClose={closeAuthModal} maxWidth="xs" fullWidth>
      <Box sx={{ p: 1, borderBottom: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
        <Tabs
          value={tab}
          onChange={(e, val) => { setTab(val); setApprovalNotice(''); }}
          variant="fullWidth"
          sx={{
            minHeight: 44,
            '& .MuiTab-root': { fontWeight: 700, textTransform: 'none', fontSize: '0.92rem' },
            '& .Mui-selected': { color: primaryColor }
          }}
        >
          <Tab label="Sign In" disabled={!canCustomerLogin && !canDealerLogin} />
          {(canCustomerRegister || canDealerRegister) && <Tab label="Create Account" />}
        </Tabs>
      </Box>

      <DialogContent sx={{ p: 3.5 }}>
        {approvalNotice && (
          <Alert severity="info" sx={{ mb: 2.5, borderRadius: 2 }}>
            {approvalNotice}
          </Alert>
        )}

        {tab === 0 ? (
          /* Sign In Form */
          <form onSubmit={handleLoginSubmit}>
            <Typography variant="h5" fontWeight={800} color="#0f172a" sx={{ mb: 0.5 }}>
              Sign In
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Enter your mobile number or email to access your orders and account.
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.2 }}>
              <TextField
                required
                fullWidth
                size="small"
                label="Email or Mobile Phone Number"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                autoFocus
              />
              <TextField
                required
                fullWidth
                size="small"
                type="password"
                label="Password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />

              <Button
                type="submit"
                variant="contained"
                disabled={loginLoading || (!canCustomerLogin && !canDealerLogin)}
                sx={{
                  bgcolor: primaryColor,
                  color: '#ffffff',
                  fontWeight: 700,
                  py: 1.2,
                  borderRadius: 2,
                  boxShadow: 'none',
                  '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)', boxShadow: 'none' }
                }}
              >
                {loginLoading ? <CircularProgress size={20} color="inherit" /> : 'Sign In'}
              </Button>
            </Box>

            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3, textAlign: 'center', lineHeight: 1.5 }}>
              By continuing, you agree to {branding?.websiteName || 'Gabriel India'}'s <strong>Conditions of Use</strong> and <strong>Privacy Notice</strong>.
            </Typography>

            {(canCustomerRegister || canDealerRegister) && (
              <>
                <Divider sx={{ my: 3 }}>
                  <Typography variant="caption" color="text.disabled">New to Store?</Typography>
                </Divider>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => setTab(1)}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    fontWeight: 600,
                    color: '#0f172a',
                    borderColor: '#cbd5e1',
                    '&:hover': { bgcolor: '#f1f5f9', borderColor: '#94a3b8' }
                  }}
                >
                  Create an account
                </Button>
              </>
            )}
          </form>
        ) : (
          /* Create Account Form */
          <form onSubmit={handleSignupSubmit}>
            <Typography variant="h5" fontWeight={800} color="#0f172a" sx={{ mb: 0.5 }}>
              Create Account
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Register for faster checkout, order tracking, and invoice management.
            </Typography>

            {/* Account Type Selection (Customer vs Dealer) */}
            <Box sx={{ bgcolor: '#f8fafc', p: 1.5, borderRadius: 2, border: '1px solid #e2e8f0', mb: 2 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.8 }}>
                I am registering as:
              </Typography>
              <RadioGroup
                row
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
              >
                {canCustomerRegister && (
                  <FormControlLabel
                    value="Customer"
                    control={<Radio size="small" />}
                    label={<Typography variant="body2" fontWeight={600}>Retail Customer</Typography>}
                  />
                )}
                {canDealerRegister && (
                  <FormControlLabel
                    value="Dealer"
                    control={<Radio size="small" />}
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Typography variant="body2" fontWeight={600}>Dealer / Garage</Typography>
                        {config?.dlrRegistrationApproval && (
                          <Chip label="Requires Approval" size="small" sx={{ fontSize: '0.62rem', height: 18 }} />
                        )}
                      </Box>
                    }
                  />
                )}
              </RadioGroup>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                required
                fullWidth
                size="small"
                label={accountType === 'Dealer' ? "Contact Person Name" : "Your Name"}
                value={signupData.customerName}
                onChange={(e) => setSignupData({ ...signupData, customerName: e.target.value })}
                placeholder="First and last name"
                autoFocus
              />
              <TextField
                required
                fullWidth
                size="small"
                label="Mobile Number"
                value={signupData.mobile}
                onChange={(e) => setSignupData({ ...signupData, mobile: e.target.value })}
                placeholder="10-digit mobile number"
              />
              <TextField
                required
                fullWidth
                size="small"
                type="email"
                label="Email"
                value={signupData.email}
                onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
              />
              <TextField
                required={accountType === 'Dealer'}
                fullWidth
                size="small"
                label={accountType === 'Dealer' ? "Dealership / Business Name" : "Shop / Garage Name (Optional)"}
                value={signupData.companyName}
                onChange={(e) => setSignupData({ ...signupData, companyName: e.target.value })}
              />
              <TextField
                required
                fullWidth
                size="small"
                type="password"
                label="Password"
                placeholder="At least 6 characters"
                value={signupData.password}
                onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
              />

              <Button
                type="submit"
                variant="contained"
                disabled={signupLoading}
                sx={{
                  bgcolor: primaryColor,
                  color: '#ffffff',
                  fontWeight: 700,
                  py: 1.2,
                  mt: 1,
                  borderRadius: 2,
                  boxShadow: 'none',
                  '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)', boxShadow: 'none' }
                }}
              >
                {signupLoading ? <CircularProgress size={20} color="inherit" /> : `Create ${accountType === 'Dealer' ? 'Dealer' : 'Customer'} Account`}
              </Button>
            </Box>

            <Divider sx={{ my: 3 }}>
              <Typography variant="caption" color="text.disabled">Already have an account?</Typography>
            </Divider>

            <Button
              fullWidth
              variant="outlined"
              onClick={() => setTab(0)}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                color: '#0f172a',
                borderColor: '#cbd5e1',
                '&:hover': { bgcolor: '#f1f5f9', borderColor: '#94a3b8' }
              }}
            >
              Sign In with existing account
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

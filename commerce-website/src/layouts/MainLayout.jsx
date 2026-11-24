import React, { useState } from 'react';
import { Box } from '@mui/material';
import { useSelector } from 'react-redux';
import { CartProvider } from '../contexts/CartContext';
import { CustomerAuthProvider } from '../contexts/CustomerAuthContext';
import { WishlistProvider } from '../contexts/WishlistContext';
import StoreHeader from '../components/StoreHeader';
import StoreCategoryNav from '../components/StoreCategoryNav';
import StoreFooter from '../components/StoreFooter';
import CustomerAuthModal from '../components/CustomerAuthModal';
import QuickEnquiryModal from '../components/QuickEnquiryModal';

function MainLayoutContent({ children }) {
  const { config, branding } = useSelector((state) => state.company || {});
  const [globalEnquiryOpen, setGlobalEnquiryOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: '#eaeded' }}>
      {/* ── Storefront Global Header ── */}
      <StoreHeader branding={branding} />

      {/* ── Storefront Category Mega-Nav ── */}
      <StoreCategoryNav companyId={config?.companyId || 1} onOpenEnquiry={() => setGlobalEnquiryOpen(true)} />

      {/* ── Main View Content ── */}
      <Box component="main" sx={{ flexGrow: 1 }}>
        {React.isValidElement(children) 
          ? React.cloneElement(children, { onOpenEnquiry: () => setGlobalEnquiryOpen(true) })
          : children
        }
      </Box>

      {/* ── Storefront Global Footer ── */}
      <StoreFooter onOpenEnquiry={() => setGlobalEnquiryOpen(true)} />

      {/* ── Global Quick Enquiry Modal (B2B Bulk Quotation) ── */}
      <QuickEnquiryModal
        open={globalEnquiryOpen}
        onClose={() => setGlobalEnquiryOpen(false)}
        companyId={config?.companyId || 1}
      />

      {/* ── Global Customer Sign In & Registration Modal ── */}
      <CustomerAuthModal />
    </Box>
  );
}

export default function MainLayout({ children }) {
  return (
    <CustomerAuthProvider>
      <CartProvider>
        <WishlistProvider>
          <MainLayoutContent>{children}</MainLayoutContent>
        </WishlistProvider>
      </CartProvider>
    </CustomerAuthProvider>
  );
}

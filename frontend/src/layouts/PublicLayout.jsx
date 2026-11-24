import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import { CartProvider } from '../contexts/CartContext';
import { CustomerAuthProvider } from '../contexts/CustomerAuthContext';
import { WishlistProvider } from '../contexts/WishlistContext';
import StoreHeader from '../components/public/StoreHeader';
import StoreCategoryNav from '../components/public/StoreCategoryNav';
import StoreFooter from '../components/public/StoreFooter';
import QuickEnquiryModal from '../components/public/QuickEnquiryModal';
import CustomerAuthModal from '../components/public/CustomerAuthModal';

function PublicLayoutContent() {
  const [globalEnquiryOpen, setGlobalEnquiryOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: '#eaeded' }}>
      {/* ── Storefront Header ── */}
      <StoreHeader />

      {/* ── Storefront Category Sub-Navbar ── */}
      <StoreCategoryNav companyId={1} onOpenEnquiry={() => setGlobalEnquiryOpen(true)} />

      {/* ── Main View Outlet ── */}
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet context={{ onOpenEnquiry: () => setGlobalEnquiryOpen(true) }} />
      </Box>

      {/* ── Storefront Footer ── */}
      <StoreFooter onOpenEnquiry={() => setGlobalEnquiryOpen(true)} />

      {/* ── Global Quick Enquiry Modal (B2B Bulk Quotation) ── */}
      <QuickEnquiryModal
        open={globalEnquiryOpen}
        onClose={() => setGlobalEnquiryOpen(false)}
        companyId={1}
      />

      {/* ── Global Customer Sign In & Registration Modal ── */}
      <CustomerAuthModal />
    </Box>
  );
}

export default function PublicLayout() {
  return (
    <CustomerAuthProvider>
      <CartProvider>
        <WishlistProvider>
          <PublicLayoutContent />
        </WishlistProvider>
      </CartProvider>
    </CustomerAuthProvider>
  );
}

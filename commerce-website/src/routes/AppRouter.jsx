import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import MainLayout from '../layouts/MainLayout';

// Lazy load Amazon-style Storefront pages
const StorefrontHomePage = lazy(() => import('../pages/StorefrontHomePage'));
const StorefrontCatalogPage = lazy(() => import('../pages/StorefrontCatalogPage'));
const StorefrontProductDetailPage = lazy(() => import('../pages/StorefrontProductDetailPage'));
const StorefrontCartPage = lazy(() => import('../pages/StorefrontCartPage'));
const StorefrontCheckoutPage = lazy(() => import('../pages/StorefrontCheckoutPage'));
const CustomerOrdersPage = lazy(() => import('../pages/CustomerOrdersPage'));
const CustomerOrderDetailPage = lazy(() => import('../pages/CustomerOrderDetailPage'));
const CustomerAddressesPage = lazy(() => import('../pages/CustomerAddressesPage'));
const WishlistPage = lazy(() => import('../pages/WishlistPage'));

// Additional dynamic CMS pages
const BlogsPage = lazy(() => import('../pages/BlogsPage'));
const AboutUsPage = lazy(() => import('../pages/AboutUsPage'));
const ContactUsPage = lazy(() => import('../pages/ContactUsPage'));
const PaymentStatusPage = lazy(() => import('../pages/PaymentStatusPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const CMSPage = lazy(() => import('../pages/CMSPage'));

const Loader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
    <CircularProgress sx={{ color: '#febd69' }} />
  </Box>
);

export default function AppRouter() {
  return (
    <Suspense fallback={<Loader />}>
      <MainLayout>
        <Routes>
          {/* Main Storefront Home */}
          <Route path="/" element={<StorefrontHomePage />} />
          <Route path="/home" element={<StorefrontHomePage />} />

          {/* Catalog & Products */}
          <Route path="/products" element={<StorefrontCatalogPage />} />
          <Route path="/shop" element={<StorefrontCatalogPage />} />
          <Route path="/products/:slug" element={<StorefrontProductDetailPage />} />
          <Route path="/product/:slug" element={<StorefrontProductDetailPage />} />

          {/* Cart & Checkout */}
          <Route path="/cart" element={<StorefrontCartPage />} />
          <Route path="/checkout" element={<StorefrontCheckoutPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />

          {/* Customer Orders & Addresses Portal */}
          <Route path="/my-orders" element={<CustomerOrdersPage />} />
          <Route path="/my-orders/:orderId" element={<CustomerOrderDetailPage />} />
          <Route path="/my-orders/:id" element={<CustomerOrderDetailPage />} />
          <Route path="/orders" element={<CustomerOrdersPage />} />
          <Route path="/orders/:orderId" element={<CustomerOrderDetailPage />} />
          <Route path="/orders/:id" element={<CustomerOrderDetailPage />} />
          <Route path="/my-addresses" element={<CustomerAddressesPage />} />
          <Route path="/addresses" element={<CustomerAddressesPage />} />
          <Route path="/account/addresses" element={<CustomerAddressesPage />} />

          {/* Payments & Policies */}
          <Route path="/payment-status" element={<PaymentStatusPage />} />
          <Route path="/payment-callback" element={<PaymentStatusPage />} />
          <Route path="/contact-us" element={<ContactUsPage />} />
          <Route path="/about-us" element={<AboutUsPage />} />
          <Route path="/blogs" element={<BlogsPage />} />

          {/* Dynamic CMS Pages & Fallback */}
          <Route path="/:slug" element={<CMSPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MainLayout>
    </Suspense>
  );
}

import React, { createContext, useContext, useState, useEffect } from 'react';
import { publicCommerceService } from '../services/apiServices';
import toast from 'react-hot-toast';

const CustomerAuthContext = createContext();

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    try {
      const saved = localStorage.getItem('customerUser');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('customerToken') || '');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState(0); // 0 = Login, 1 = Register

  const login = async (identifier, password) => {
    try {
      const trimmed = (identifier || '').trim();
      const res = await publicCommerceService.customerLogin({
        email: trimmed,
        emailOrMobile: trimmed,
        password: password
      });
      if (res.data?.success && res.data.data) {
        const data = res.data.data;
        const jwtToken = data.accessToken || data.token;
        const custData = data.customer || {
          id: data.id,
          customerName: data.customerName || data.name || 'Customer',
          email: data.email,
          mobile: data.mobile || '',
          userType: data.userType || 'Customer'
        };
        setToken(jwtToken);
        setCustomer(custData);
        localStorage.setItem('customerToken', jwtToken);
        localStorage.setItem('commerceToken', jwtToken);
        localStorage.setItem('customerUser', JSON.stringify(custData));
        setAuthModalOpen(false);
        toast.success(`Welcome back, ${custData.customerName || 'Customer'}!`);
        return { success: true, customer: custData, token: jwtToken };
      }
      const msg = res.data?.message || 'Login failed. Please check your credentials.';
      toast.error(msg);
      return { success: false, message: msg };
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email/mobile or password.';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const signup = async (formData) => {
    try {
      const res = await publicCommerceService.customerSignup(formData);
      if (res.data?.success) {
        if (res.data.requiresApproval) {
          toast.success(res.data.message || 'Dealer account registered! Pending admin approval.', { duration: 6000 });
          return { success: true, requiresApproval: true, message: res.data.message };
        }
        toast.success('Account created successfully! Please sign in.');
        setAuthModalTab(0);
        return { success: true };
      }
      const msg = res.data?.message || 'Failed to register account.';
      toast.error(msg);
      return { success: false, message: msg };
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check inputs.';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    setToken('');
    setCustomer(null);
    localStorage.removeItem('customerToken');
    localStorage.removeItem('commerceToken');
    localStorage.removeItem('customerUser');
    toast.success('Logged out successfully.');
  };

  const openAuthModal = (tabIndex = 0) => {
    setAuthModalTab(tabIndex);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        token,
        isAuthenticated: !!token && !!customer,
        login,
        signup,
        logout,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const context = useContext(CustomerAuthContext);
  if (!context) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return context;
}

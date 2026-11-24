import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { Toaster } from 'react-hot-toast';
import { setCompanyData, setLoading, setError } from './redux/companySlice';
import { restoreUser } from './redux/authSlice';
import AppRouter from './routes/AppRouter';
import StorefrontLoadingScreen from './components/StorefrontLoadingScreen';
import { publicService, getFullAssetUrl } from './services/api';

const DEFAULT_FALLBACK_COMPANY_DATA = {
  branding: {
    id: 1,
    companyId: 1,
    websiteName: "Gabriel India",
    primaryColor: "#1976d2",
    secondaryColor: "#dc004e",
    themeColor: "#14212d",
    logoUrl: "",
    faviconUrl: ""
  },
  config: {
    websiteOrderingMode: 3,
    custCustomerLogin: true,
    dlrDealerLogin: true,
    minOrderValue: 0,
    shippingFee: 0,
    freeShippingThreshold: 999
  },
  socialLinks: [],
  homepageSections: [
    {
      sectionType: 'Hero',
      sortOrder: 10,
      content: ''
    },
    {
      sectionType: 'PromoBlocks',
      sortOrder: 20,
      content: JSON.stringify([
        {
          id: 1,
          title: 'Shock Absorbers | Up to 30% Off',
          subtitle: 'Precision OEM Gabriel dampers engineered for maximum ride comfort and stability.',
          items: [
            { label: '2-Wheeler Shocks', imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=300&fit=crop&q=80' },
            { label: '3-Wheeler Dampers', imageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=300&fit=crop&q=80' }
          ],
          linkText: 'Explore shock absorbers',
          linkUrl: '/shop?q=shock',
          sortOrder: 1,
          isActive: true
        },
        {
          id: 2,
          title: 'Ceramic Brake Pads | Starting ₹549',
          subtitle: 'Zero dust, ultra-quiet ceramic friction technology for superior stopping power.',
          items: [
            { label: 'Front Disc Pads', imageUrl: 'https://images.unsplash.com/photo-1558980664-3a031cf67ea8?w=300&fit=crop&q=80' },
            { label: 'Rear Disc Kits', imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=300&fit=crop&q=80' }
          ],
          linkText: 'Explore brake pads',
          linkUrl: '/shop?q=brake',
          sortOrder: 2,
          isActive: true
        },
        {
          id: 3,
          title: 'B2B Bulk Quotations & Fleet',
          subtitle: 'Direct factory pricing for distributors, commercial fleet operators, and certified automotive garages.',
          imageUrl: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=500&fit=crop&q=80',
          buttonText: 'Request Custom Quote',
          buttonUrl: '/shop',
          sortOrder: 3,
          isActive: true
        },
        {
          id: 4,
          title: 'EV Magnus Spares | In Stock',
          subtitle: 'Ampere EV Magnus OEM Rear Shock & Leg Assembly engineered for EV battery safety.',
          imageUrl: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=500&fit=crop&q=80',
          linkText: 'Shop EV spares',
          linkUrl: '/shop?q=magnus',
          sortOrder: 4,
          isActive: true
        }
      ])
    },
    {
      sectionType: 'TrustPillars',
      sortOrder: 30,
      content: JSON.stringify([
        { id: 1, title: 'Free Express Delivery', description: 'On all orders above ₹999 across 27,000+ pincodes', icon: 'shipping', sortOrder: 1, isActive: true },
        { id: 2, title: '100% Genuine OEM Parts', description: 'Direct from Gabriel India manufacturing plant', icon: 'verified', sortOrder: 2, isActive: true },
        { id: 3, title: 'Razorpay 256-bit Secure', description: 'UPI, Credit/Debit cards, NetBanking and COD', icon: 'security', sortOrder: 3, isActive: true },
        { id: 4, title: 'B2B Wholesale Inquiries', description: 'Direct sales rep support and volume tier discounts', icon: 'business', sortOrder: 4, isActive: true }
      ])
    },
    {
      sectionType: 'ProductCollections',
      sortOrder: 40,
      content: ''
    },
    {
      sectionType: 'NewArrivals',
      sortOrder: 50,
      content: ''
    }
  ],
  banners: [
    {
      title: 'Gabriel Shock Absorbers — OEM Precision Suspension',
      subtitle: 'Ride with 100% Genuine Auto Parts | Up to 35% Off on Brake Pads & Shocks',
      imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=1600&auto=format&fit=crop&q=80',
      buttonText: 'Shop Gabriel Parts',
      buttonUrl: '/shop',
      sortOrder: 1,
      isActive: true,
      showOnHomepage: true
    },
    {
      title: 'B2B & Fleet Wholesale Inquiries Open',
      subtitle: 'Direct Factory Pricing for Dealers, Workshops & Commercial Fleets | Instant Quotations',
      imageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=1600&auto=format&fit=crop&q=80',
      buttonText: 'Request B2B Quote',
      buttonUrl: '/shop',
      sortOrder: 2,
      isActive: true,
      showOnHomepage: true
    }
  ],
  productCollections: [
    {
      id: 1,
      title: 'Featured Products',
      sortOrder: 1,
      isActive: true,
      showOnHomepage: true,
      products: [
        {
          id: 1,
          productName: 'Gabriel Rear Shock Absorber - Ampere EV Magnus (SA RR)',
          sku: 'AM-30004267-1',
          slug: 'gabriel-rear-shock-absorber-ampere-ev-magnus',
          mrp: 1199,
          sellingPrice: 934,
          primaryImageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=600&auto=format&fit=crop&q=80'
        },
        {
          id: 46,
          productName: 'Gabriel High-Performance Monoshock Absorber - Yamaha FZ/FZS',
          sku: 'GAB-MS-006',
          slug: 'gabriel-high-performance-monoshock-yamaha-fz',
          mrp: 4200,
          sellingPrice: 3299,
          primaryImageUrl: 'https://images.unsplash.com/photo-1558980664-3a031cf67ea8?w=600&auto=format&fit=crop&q=80'
        }
      ]
    },
    {
      id: 2,
      title: 'Top Selling',
      sortOrder: 2,
      isActive: true,
      showOnHomepage: true,
      products: [
        {
          id: 2,
          productName: 'Gabriel Front Leg Assembly RH - Ampere EV Magnus',
          sku: 'AM-51000258',
          slug: 'gabriel-front-leg-assembly-rh-ampere-ev-magnus',
          mrp: 2299,
          sellingPrice: 1870,
          primaryImageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=600&auto=format&fit=crop&q=80'
        }
      ]
    }
  ],
  isCommerceEnabled: true,
  isStaticWebsiteEnabled: false
};

function App() {
  const dispatch = useDispatch();
  const { config, branding, loading, pageReady, error } = useSelector((state) => state.company);
  const [showSplash, setShowSplash] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);

  useEffect(() => {
    // If admin disabled preloader completely, dismiss immediately
    if (branding && branding.showLoader === false) {
      setShowSplash(false);
      return;
    }

    // Dismiss only when BOTH general app config (loading === false) AND page sections (pageReady === true) are done
    const isHomePage = window.location.pathname === '/' || window.location.pathname === '/home';
    const isReady = !loading && (isHomePage ? pageReady : true);

    if (isReady && showSplash) {
      setSplashExiting(true);
      const exitTimer = setTimeout(() => {
        setShowSplash(false);
      }, 450);
      return () => clearTimeout(exitTimer);
    }
  }, [loading, pageReady, showSplash, branding?.showLoader]);

  // Safety fallback: Dismiss after 4s even if a network request is exceptionally delayed
  useEffect(() => {
    if (showSplash) {
      const fallbackTimer = setTimeout(() => {
        setSplashExiting(true);
        setTimeout(() => setShowSplash(false), 450);
      }, 4000);
      return () => clearTimeout(fallbackTimer);
    }
  }, [showSplash]);

  useEffect(() => {
    const init = async () => {
      dispatch(setLoading(true));
      try {
        const params = new URLSearchParams(window.location.search);
        const host = window.location.hostname;
        const companyCode = params.get('companyCode') || (host === 'localhost' || host === '127.0.0.1' ? 'ZYRODEMO' : null);
        
        try {
          const { data } = await publicService.getCompanyConfig(host, companyCode);
          if (data && data.success && data.data) {
            if (data.data.isCommerceEnabled === false && data.data.isStaticWebsiteEnabled === false) {
              window.location.href = '/ca/login';
              return;
            }
            dispatch(setCompanyData(data.data));
            return;
          }
        } catch (apiErr) {
          console.warn("API config load failed, using fallback Gabriel brand settings:", apiErr.message);
        }

        // Apply fallback Gabriel data so storefront always loads smoothly
        dispatch(setCompanyData(DEFAULT_FALLBACK_COMPANY_DATA));

        // Restore auth session
        const token = localStorage.getItem('commerceToken');
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            if (payload.exp * 1000 > Date.now()) {
              dispatch(restoreUser({
                id: payload.nameid || payload.sub,
                name: payload.unique_name || payload.name,
                email: payload.email,
                userType: payload.role || 'Customer',
                accessToken: token
              }));
            } else {
              localStorage.removeItem('commerceToken');
            }
          } catch (e) {
            console.error('Invalid token', e);
            localStorage.removeItem('commerceToken');
          }
        }
      } catch (err) {
        console.error("Initialization error:", err);
        // Fallback gracefully
        dispatch(setCompanyData(DEFAULT_FALLBACK_COMPANY_DATA));
      } finally {
        dispatch(setLoading(false));
      }
    };
    init();
  }, [dispatch]);

  // Dynamically apply Branding CSS variables, document title and favicon
  useEffect(() => {
    if (branding) {
      const root = document.documentElement;
      const primary = branding.primaryColor || '#1976d2';
      const secondary = branding.secondaryColor || '#dc004e';
      const themeColor = branding.themeColor || '#1976d2';

      root.style.setProperty('--brand-primary', primary);
      root.style.setProperty('--brand-secondary', secondary);
      root.style.setProperty('--brand-theme', themeColor);
      root.style.setProperty('--brand-header-bg', themeColor);

      if (branding.websiteName) {
        document.title = branding.websiteName;
      }
      if (branding.faviconUrl) {
        let link = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.getElementsByTagName('head')[0].appendChild(link);
        }
        link.href = getFullAssetUrl(branding.faviconUrl);
      }
    }
  }, [branding]);

  const theme = createTheme({
    palette: {
      primary: { main: branding?.primaryColor || '#1976d2' },
      secondary: { main: branding?.secondaryColor || '#dc004e' },
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: { textTransform: 'none', borderRadius: 8 },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: { borderRadius: 12 },
        },
      },
    },
  });

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Toaster position="top-right" />
      <AppRouter />
      {showSplash && branding?.showLoader !== false && (
        <StorefrontLoadingScreen
          brandName={branding?.websiteName || branding?.companyName || "Gabriel India"}
          logoUrl={branding?.logoUrl}
          loaderSubtitle={branding?.loaderSubtitle}
          loaderBadge={branding?.loaderBadge}
          primaryColor={branding?.primaryColor || "#0284c7"}
          isExiting={splashExiting}
        />
      )}
    </ThemeProvider>
  );
}

export default App;

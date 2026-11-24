import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box, Typography, Button, Drawer, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, Divider, IconButton, Chip, Paper,
  Container, Grid, Avatar
} from '@mui/material';
import {
  Menu as MenuIcon, Close, Build, LocalShipping, ChevronRight,
  VerifiedUser, Assignment, KeyboardArrowDown, KeyboardArrowUp,
  ArrowForward, Inventory, TwoWheeler, ElectricRickshaw, DirectionsCar,
  Category as CategoryIcon
} from '@mui/icons-material';
import { publicCommerceService } from '../services/apiServices';
import TrackOrderModal from './TrackOrderModal';
import { getBrandTheme } from '../utils/brandTheme';

// Helper to format category names nicely while preserving DB identity
const formatCategoryName = (name) => {
  if (!name) return '';
  const lower = name.toLowerCase().trim();
  if (lower === '2wheeler') return '2-Wheeler';
  if (lower === '3wheeler') return '3-Wheeler Auto';
  return name;
};

// Choose an appropriate icon for root category if applicable
const getCategoryIcon = (name) => {
  const lower = (name || '').toLowerCase();
  if (lower.includes('2w') || lower.includes('bike') || lower.includes('scooter') || lower.includes('cycle')) {
    return <TwoWheeler sx={{ fontSize: 19, color: '#38bdf8' }} />;
  }
  if (lower.includes('3w') || lower.includes('auto') || lower.includes('rickshaw')) {
    return <ElectricRickshaw sx={{ fontSize: 20, color: '#34d399' }} />;
  }
  if (lower.includes('car') || lower.includes('4w') || lower.includes('auto')) {
    return <DirectionsCar sx={{ fontSize: 19, color: '#fbbf24' }} />;
  }
  return <CategoryIcon sx={{ fontSize: 19, color: '#94a3b8' }} />;
};

export default function StoreCategoryNav({ companyId: propCompanyId, onOpenEnquiry }) {
  const navigate = useNavigate();
  const location = useLocation();

  const { config, branding } = useSelector((state) => state.company || {});
  const activeCompanyId = propCompanyId || config?.companyId || config?.id || 1;
  const companyName = branding?.websiteName || branding?.companyName || 'Gabriel India';

  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';
  const brand = getBrandTheme(primaryColor, secondaryColor);

  // State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState(null); // 'all' | rootNode.id | null
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  
  // DB data states
  const [levels, setLevels] = useState([]);
  const [allNodes, setAllNodes] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [headerPages, setHeaderPages] = useState([]);
  const [loading, setLoading] = useState(true);

  const closeTimer = useRef(null);

  // Fetch dynamic header pages assigned in CMS
  useEffect(() => {
    let isMounted = true;
    publicCommerceService.getCmsFooter(activeCompanyId)
      .then(res => {
        if (isMounted && res.data?.success && res.data.data?.pages) {
          const hPages = res.data.data.pages
            .filter(p => p.showInHeader && p.isActive)
            .sort((a, b) => (a.headerOrder || 0) - (b.headerOrder || 0));
          setHeaderPages(hPages);
        }
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, [activeCompanyId]);

  // Fetch dynamic hierarchy & products from DB for the active company
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      publicCommerceService.getCatalogFilters(activeCompanyId),
      publicCommerceService.searchProducts(activeCompanyId, { pageSize: 100 })
    ])
      .then(([filterRes, prodRes]) => {
        if (!isMounted) return;
        const filterData = filterRes.data?.data || filterRes.data || {};
        const rawLevels = filterData.levels || [];
        const rawNodes = filterData.nodes || [];

        const prodData = prodRes.data?.data || prodRes.data || {};
        const rawProducts = prodData.items || [];

        setLevels(rawLevels);
        setAllNodes(rawNodes.filter(n => n.nodeName && n.nodeName.toLowerCase() !== 'asdsa')); // exclude stray test nodes
        setAllProducts(rawProducts);
      })
      .catch((err) => {
        console.error('Failed to load DB catalog filters:', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [activeCompanyId]);

  // Close mega menu on page change
  useEffect(() => {
    setActiveMegaMenu(null);
  }, [location.pathname, location.search]);

  // Root categories present in DB for this company
  const rootCategories = useMemo(() => {
    if (!allNodes || allNodes.length === 0) return [];
    return allNodes.filter(n => !n.parentId);
  }, [allNodes]);

  // Calculate descendant node IDs for any given node ID
  const getDescendantNodeIds = (nodeId) => {
    const ids = new Set([nodeId]);
    const queue = [nodeId];
    while (queue.length > 0) {
      const curr = queue.shift();
      const children = allNodes.filter(n => n.parentId === curr);
      for (const ch of children) {
        if (!ids.has(ch.id)) {
          ids.add(ch.id);
          queue.push(ch.id);
        }
      }
    }
    return ids;
  };

  // Map products belonging to a root node
  const getProductsForCategory = (rootNode) => {
    if (!rootNode) return [];
    const descendantIds = getDescendantNodeIds(rootNode.id);
    const catNameLower = rootNode.nodeName.toLowerCase();

    return allProducts.filter(p => {
      if (p.nodeIds) {
        const pIds = p.nodeIds.split(',').map(x => parseInt(x.trim())).filter(Boolean);
        if (pIds.some(id => descendantIds.has(id))) return true;
      }
      if (p.categories) {
        return p.categories.toLowerCase().includes(catNameLower);
      }
      return false;
    });
  };

  // Hover handlers with debounce
  const handleMouseEnter = (menuKey) => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setActiveMegaMenu(menuKey);
  };

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => {
      setActiveMegaMenu(null);
    }, 200);
  };

  const handleNavigate = (path) => {
    setActiveMegaMenu(null);
    navigate(path);
  };

  // Selected root node for mega menu
  const activeRootNode = typeof activeMegaMenu === 'number' 
    ? rootCategories.find(r => r.id === activeMegaMenu) 
    : null;

  // Active category's hierarchy data from DB
  const categoryData = useMemo(() => {
    if (!activeRootNode) return null;

    const descendantIds = getDescendantNodeIds(activeRootNode.id);

    // Direct Subcategories (Level 2)
    const subCategories = allNodes.filter(n => n.parentId === activeRootNode.id);

    // Sub-subcategories (Level 3)
    const sub2Categories = allNodes.filter(n => subCategories.some(sc => sc.id === n.parentId));

    // Level definitions
    const makeLevel = levels.find(l => (l.levelName || '').toLowerCase() === 'make');
    const modelLevel = levels.find(l => (l.levelName || '').toLowerCase() === 'model');

    // Makes from DB
    const makes = allNodes.filter(n => (n.levelId === makeLevel?.id || (n.nodeName && ['ampere'].includes(n.nodeName.toLowerCase()))) && descendantIds.has(n.id));
    const uniqueMakes = Array.from(new Map(makes.map(m => [m.nodeName.toLowerCase(), m])).values());

    // Models from DB
    const models = allNodes.filter(n => (n.levelId === modelLevel?.id || (n.nodeName && ['ev magnus'].includes(n.nodeName.toLowerCase()))) && descendantIds.has(n.id));
    const uniqueModels = Array.from(new Map(models.map(m => [m.nodeName.toLowerCase(), m])).values());

    // Products in DB for this category
    const products = getProductsForCategory(activeRootNode);

    return {
      subCategories,
      sub2Categories,
      makes: uniqueMakes,
      models: uniqueModels,
      products
    };
  }, [activeRootNode, allNodes, levels, allProducts]);

  return (
    <>
      {/* ── Main Category Strip ── */}
      <Box
        onMouseLeave={handleMouseLeave}
        sx={{
          bgcolor: brand.navBg,
          color: '#ffffff',
          position: 'relative',
          zIndex: 1100,
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.12)'
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: { xs: 1.5, md: 3 },
            py: 0.6,
            overflowX: 'auto',
            whiteSpace: 'nowrap',
            '&::-webkit-scrollbar': { display: 'none' }
          }}
        >
          {/* Categories Only from DB + Track Order */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1.2 } }}>
            {/* 1. All Categories Button */}
            <Button
              onClick={() => setDrawerOpen(true)}
              onMouseEnter={() => handleMouseEnter('all')}
              startIcon={<MenuIcon sx={{ fontSize: 20, color: '#ffffff' }} />}
              endIcon={activeMegaMenu === 'all' ? <KeyboardArrowUp sx={{ fontSize: 16 }} /> : <KeyboardArrowDown sx={{ fontSize: 16 }} />}
              sx={{
                color: '#ffffff',
                fontWeight: 700,
                textTransform: 'none',
                fontSize: '0.86rem',
                p: '5px 12px',
                border: activeMegaMenu === 'all' ? `1px solid rgba(255,255,255,0.4)` : '1px solid transparent',
                borderRadius: 1,
                bgcolor: activeMegaMenu === 'all' ? 'rgba(255, 255, 255, 0.16)' : 'transparent',
                '&:hover': {
                  border: '1px solid rgba(255,255,255,0.3)',
                  bgcolor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              All Categories
            </Button>

            <Divider orientation="vertical" flexItem sx={{ borderColor: 'rgba(255,255,255,0.15)', height: 20, my: 'auto' }} />

            {/* 2. Dynamically Render ONLY Categories Present in DB */}
            {rootCategories.map((cat) => {
              const isActive = activeMegaMenu === cat.id;
              const formattedName = formatCategoryName(cat.nodeName);
              const icon = getCategoryIcon(cat.nodeName);

              return (
                <Button
                  key={cat.id}
                  onClick={() => handleNavigate(`/shop?nodeId=${cat.id}&nodeName=${encodeURIComponent(cat.nodeName)}`)}
                  onMouseEnter={() => handleMouseEnter(cat.id)}
                  startIcon={icon}
                  endIcon={isActive ? <KeyboardArrowUp sx={{ fontSize: 16 }} /> : <KeyboardArrowDown sx={{ fontSize: 16 }} />}
                  sx={{
                    color: '#ffffff',
                    fontWeight: isActive ? 800 : 600,
                    textTransform: 'none',
                    fontSize: '0.86rem',
                    p: '5px 12px',
                    border: isActive ? `1px solid ${primaryColor}` : '1px solid transparent',
                    borderRadius: 1,
                    bgcolor: isActive ? primaryColor : 'transparent',
                    boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.25)' : 'none',
                    '&:hover': {
                      border: `1px solid ${primaryColor}`,
                      bgcolor: isActive ? primaryColor : 'rgba(255, 255, 255, 0.12)',
                      color: '#ffffff'
                    }
                  }}
                >
                  {formattedName}
                </Button>
              );
            })}

            <Divider orientation="vertical" flexItem sx={{ borderColor: 'rgba(255,255,255,0.15)', height: 20, my: 'auto' }} />

            {/* 3. Track Order Button */}
            <Button
              onClick={() => setTrackModalOpen(true)}
              startIcon={<LocalShipping sx={{ fontSize: 19, color: '#38bdf8' }} />}
              sx={{
                color: '#ffffff',
                fontWeight: 700,
                textTransform: 'none',
                fontSize: '0.86rem',
                p: '5px 14px',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                borderRadius: 1,
                bgcolor: 'rgba(255, 255, 255, 0.08)',
                '&:hover': {
                  border: '1px solid #ffffff',
                  bgcolor: primaryColor,
                  color: '#ffffff'
                }
              }}
            >
              Track Order
            </Button>

            {/* 4. Dynamic Pages Assigned to Header Menu */}
            {headerPages.map(hp => (
              <Button
                key={hp.id}
                onClick={() => handleNavigate(`/${hp.slug}`)}
                sx={{
                  color: '#e2e8f0',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '0.86rem',
                  p: '5px 12px',
                  borderRadius: 1,
                  border: '1px solid transparent',
                  '&:hover': {
                    color: '#ffffff',
                    border: '1px solid rgba(255,255,255,0.4)',
                    bgcolor: 'rgba(255,255,255,0.08)'
                  }
                }}
              >
                {hp.title}
              </Button>
            ))}
          </Box>

          {/* Right Callout Banner */}
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center', gap: 1.5 }}>
            <Button
              onClick={() => onOpenEnquiry && onOpenEnquiry()}
              startIcon={<Assignment sx={{ fontSize: 17, color: '#38bdf8' }} />}
              sx={{
                color: '#cbd5e1',
                textTransform: 'none',
                fontSize: '0.8rem',
                fontWeight: 600,
                p: '3px 8px',
                borderRadius: 1,
                '&:hover': { color: '#ffffff', bgcolor: 'rgba(255,255,255,0.06)' }
              }}
            >
              B2B Bulk Quote
            </Button>

            <Chip
              icon={<VerifiedUser sx={{ fontSize: 15, color: '#10b981 !important' }} />}
              label={`100% Genuine ${companyName} Spares`}
              size="small"
              sx={{
                bgcolor: 'rgba(16, 185, 129, 0.12)',
                color: '#34d399',
                fontSize: '0.75rem',
                fontWeight: 700,
                border: '1px solid rgba(16, 185, 129, 0.3)'
              }}
            />
          </Box>
        </Box>

        {/* ── Dynamic DB-Driven Mega Menu Popover ── */}
        {activeMegaMenu && (
          <Paper
            elevation={12}
            onMouseEnter={() => handleMouseEnter(activeMegaMenu)}
            onMouseLeave={handleMouseLeave}
            sx={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              bgcolor: '#ffffff',
              color: '#1e293b',
              borderTop: `3px solid ${primaryColor}`,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              zIndex: 1200,
              animation: 'fadeIn 0.2s ease-in-out',
              '@keyframes fadeIn': {
                '0%': { opacity: 0, transform: 'translateY(-6px)' },
                '100%': { opacity: 1, transform: 'translateY(0)' }
              }
            }}
          >
            <Container maxWidth="xl" sx={{ py: 3.5, px: { xs: 2, md: 4 } }}>
              {/* ────────────────── INDIVIDUAL CATEGORY MEGA MENU (FROM DB) ────────────────── */}
              {activeRootNode && categoryData && (
                <Grid container spacing={3.5}>
                  {/* Scenario A: Category has Subcategories in DB (e.g. 2wheeler) */}
                  {categoryData.subCategories.length > 0 ? (
                    <>
                      {/* Column 1: Subcategories present in DB */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                          <Build sx={{ color: primaryColor, fontSize: 20 }} />
                          <Typography variant="subtitle2" fontWeight={800} color="#0f172a" textTransform="uppercase" letterSpacing={0.5}>
                            {formatCategoryName(activeRootNode.nodeName)} Components
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {categoryData.subCategories.map((sub) => (
                            <Box
                              key={sub.id}
                              onClick={() => handleNavigate(`/shop?nodeId=${sub.id}&nodeName=${encodeURIComponent(sub.nodeName)}`)}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                p: '7px 10px',
                                borderRadius: 1.5,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                '&:hover': { bgcolor: '#f0f9ff', color: primaryColor, transform: 'translateX(3px)' }
                              }}
                            >
                              <Typography variant="body2" fontWeight={600} fontSize="0.88rem">
                                {sub.nodeName}
                              </Typography>
                              <ChevronRight sx={{ fontSize: 16, color: '#94a3b8' }} />
                            </Box>
                          ))}

                          {/* Level 3 Assemblies if present in DB */}
                          {categoryData.sub2Categories.map((sub2) => (
                            <Box
                              key={sub2.id}
                              onClick={() => handleNavigate(`/shop?nodeId=${sub2.id}&nodeName=${encodeURIComponent(sub2.nodeName)}`)}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                p: '6px 10px',
                                pl: 2,
                                borderRadius: 1.5,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                '&:hover': { bgcolor: '#f0f9ff', color: primaryColor, transform: 'translateX(3px)' }
                              }}
                            >
                              <Typography variant="body2" color="text.secondary" fontSize="0.84rem">
                                ↳ {sub2.nodeName}
                              </Typography>
                              <ChevronRight sx={{ fontSize: 15, color: '#94a3b8' }} />
                            </Box>
                          ))}

                          <Box
                            onClick={() => handleNavigate(`/shop?nodeId=${activeRootNode.id}&nodeName=${encodeURIComponent(activeRootNode.nodeName)}`)}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.5,
                              mt: 1.5,
                              color: primaryColor,
                              fontWeight: 700,
                              fontSize: '0.85rem',
                              cursor: 'pointer',
                              '&:hover': { textDecoration: 'underline' }
                            }}
                          >
                            <span>View All {formatCategoryName(activeRootNode.nodeName)} Spares</span>
                            <ArrowForward sx={{ fontSize: 15 }} />
                          </Box>
                        </Box>
                      </Grid>

                      {/* Column 2: Vehicle Makes & Models from DB */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                          <TwoWheeler sx={{ color: primaryColor, fontSize: 20 }} />
                          <Typography variant="subtitle2" fontWeight={800} color="#0f172a" textTransform="uppercase" letterSpacing={0.5}>
                            Makes & Models in DB
                          </Typography>
                        </Box>

                        {categoryData.makes.length > 0 ? (
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                            {categoryData.makes.map((make) => (
                              <Box
                                key={make.id}
                                onClick={() => handleNavigate(`/shop?nodeId=${make.id}&nodeName=${encodeURIComponent(make.nodeName)}`)}
                                sx={{
                                  p: '8px 12px',
                                  borderRadius: 1.5,
                                  cursor: 'pointer',
                                  bgcolor: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  transition: 'all 0.15s ease',
                                  '&:hover': { bgcolor: '#f0f9ff', borderColor: '#bae6fd', transform: 'translateX(3px)' }
                                }}
                              >
                                <Typography variant="body2" fontWeight={700} color="#0f172a">
                                  {make.nodeName}
                                </Typography>
                                {categoryData.models.length > 0 && (
                                  <Typography variant="caption" color="text.secondary">
                                    Models: {categoryData.models.map(m => m.nodeName).join(', ')}
                                  </Typography>
                                )}
                              </Box>
                            ))}
                          </Box>
                        ) : (
                          <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px dashed #cbd5e1' }}>
                            <Typography variant="body2" color="text.secondary" fontSize="0.85rem">
                              All genuine spares for {formatCategoryName(activeRootNode.nodeName)} manufactured to precision OEM tolerances.
                            </Typography>
                          </Box>
                        )}
                      </Grid>

                      {/* Column 3: Actual Products in DB for this Category */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                          <Inventory sx={{ color: primaryColor, fontSize: 20 }} />
                          <Typography variant="subtitle2" fontWeight={800} color="#0f172a" textTransform="uppercase" letterSpacing={0.5}>
                            Catalog Spares ({categoryData.products.length})
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {categoryData.products.slice(0, 5).map((prod) => (
                            <Box
                              key={prod.id}
                              onClick={() => handleNavigate(prod.slug ? `/product/${prod.slug}` : `/shop?search=${encodeURIComponent(prod.productName)}`)}
                              sx={{
                                p: '6px 8px',
                                borderRadius: 1.5,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.5,
                                transition: 'all 0.15s ease',
                                '&:hover': { bgcolor: '#f8fafc', '& .p-title': { color: primaryColor } }
                              }}
                            >
                              <Box
                                component="img"
                                src={prod.primaryImageUrl || 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600&auto=format&fit=crop&q=80'}
                                alt={prod.productName}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600&auto=format&fit=crop&q=80';
                                }}
                                sx={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 1, bgcolor: '#f1f5f9', p: 0.3 }}
                              />
                              <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Typography className="p-title" variant="body2" fontWeight={600} fontSize="0.82rem" noWrap>
                                  {prod.productName}
                                </Typography>
                                <Typography variant="caption" fontWeight={700} color="#b12704">
                                  ₹{Number(prod.sellingPrice || prod.mrp || 0).toLocaleString('en-IN')}
                                </Typography>
                              </Box>
                            </Box>
                          ))}
                        </Box>
                      </Grid>

                      {/* Column 4: Brand OEM Guarantee Card */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Box
                          sx={{
                            p: 2.5,
                            bgcolor: '#0f172a',
                            color: '#ffffff',
                            borderRadius: 3,
                            border: '1px solid #334155',
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between'
                          }}
                        >
                          <Box>
                            <Chip
                              icon={<VerifiedUser sx={{ fontSize: 14, color: `${primaryColor} !important` }} />}
                              label={`Genuine ${companyName}`}
                              size="small"
                              sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#ffffff', fontWeight: 700, fontSize: '0.72rem', mb: 1.5 }}
                            />
                            <Typography variant="h6" fontWeight={800} fontSize="1.05rem" sx={{ mb: 1, color: '#ffffff' }}>
                              {companyName} Spares
                            </Typography>
                            <Typography variant="body2" sx={{ color: '#94a3b8', fontSize: '0.82rem', mb: 2 }}>
                              Every component is engineered with OEM precision tolerances for maximum riding stability, safety, and durability.
                            </Typography>
                          </Box>

                          <Button
                            fullWidth
                            variant="contained"
                            onClick={() => handleNavigate(`/shop?nodeId=${activeRootNode.id}&nodeName=${encodeURIComponent(activeRootNode.nodeName)}`)}
                            sx={{ bgcolor: primaryColor, color: '#ffffff', fontWeight: 700, fontSize: '0.82rem', textTransform: 'none', borderRadius: 2, py: 1, '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)' } }}
                          >
                            Explore {formatCategoryName(activeRootNode.nodeName)} Catalog
                          </Button>
                        </Box>
                      </Grid>
                    </>
                  ) : (
                    /* Scenario B: Category has NO Subcategories in DB (e.g. 3Wheeler) -> Show DB Products directly */
                    <>
                      {/* Column 1: Category Info */}
                      <Grid item xs={12} md={4}>
                        <Box sx={{ p: 2.5, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                              <Avatar sx={{ bgcolor: '#10b981', color: '#ffffff', width: 42, height: 42 }}>
                                {getCategoryIcon(activeRootNode.nodeName)}
                              </Avatar>
                              <Box>
                                <Typography variant="h6" fontWeight={800} color="#0f172a">
                                  {formatCategoryName(activeRootNode.nodeName)}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Direct Genuine Spares & Components
                                </Typography>
                              </Box>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
                              Official {companyName} components designed for heavy-duty commercial applications, rough roads, and high durability.
                            </Typography>
                          </Box>

                          <Button
                            variant="contained"
                            onClick={() => handleNavigate(`/shop?nodeId=${activeRootNode.id}&nodeName=${encodeURIComponent(activeRootNode.nodeName)}`)}
                            sx={{ bgcolor: '#10b981', color: '#ffffff', fontWeight: 700, textTransform: 'none', borderRadius: 2, '&:hover': { bgcolor: '#059669' } }}
                          >
                            Browse All {formatCategoryName(activeRootNode.nodeName)} Spares &rarr;
                          </Button>
                        </Box>
                      </Grid>

                      {/* Column 2 & 3: Products in DB for this Category */}
                      <Grid item xs={12} md={5}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                          <Inventory sx={{ color: '#059669', fontSize: 20 }} />
                          <Typography variant="subtitle2" fontWeight={800} color="#0f172a" textTransform="uppercase" letterSpacing={0.5}>
                            Available in Database ({categoryData.products.length})
                          </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                          {categoryData.products.length > 0 ? (
                            categoryData.products.map((prod) => (
                              <Box
                                key={prod.id}
                                onClick={() => handleNavigate(prod.slug ? `/product/${prod.slug}` : `/shop?search=${encodeURIComponent(prod.productName)}`)}
                                sx={{
                                  p: 2,
                                  border: '1px solid #e2e8f0',
                                  borderRadius: 2,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  bgcolor: '#ffffff',
                                  transition: 'all 0.15s ease',
                                  '&:hover': { borderColor: '#10b981', bgcolor: '#f0fdf4', transform: 'translateY(-2px)' }
                                }}
                              >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  <Box
                                    component="img"
                                    src={prod.primaryImageUrl || 'https://images.unsplash.com/photo-1558980664-3a031cf67ea8?w=600&auto=format&fit=crop&q=80'}
                                    alt={prod.productName}
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.src = 'https://images.unsplash.com/photo-1558980664-3a031cf67ea8?w=600&auto=format&fit=crop&q=80';
                                    }}
                                    sx={{ width: 50, height: 50, objectFit: 'contain', borderRadius: 1.5, bgcolor: '#f8fafc', p: 0.5, border: '1px solid #e2e8f0' }}
                                  />
                                  <Box>
                                    <Typography variant="body2" fontWeight={700} color="#0f172a">
                                      {prod.productName}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      SKU: {prod.sku || 'N/A'}
                                    </Typography>
                                  </Box>
                                </Box>
                                <Box sx={{ textAlign: 'right' }}>
                                  <Typography variant="body2" fontWeight={800} color="#b12704">
                                    ₹{Number(prod.sellingPrice || prod.mrp || 0).toLocaleString('en-IN')}
                                  </Typography>
                                  <Chip label="OEM Genuine" size="small" sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700 }} />
                                </Box>
                              </Box>
                            ))
                          ) : (
                            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2 }}>
                              <Typography variant="body2" color="text.secondary">
                                Products for this category are being updated.
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Grid>

                      {/* Column 4: B2B Fleet Quote */}
                      <Grid item xs={12} md={3}>
                        <Box sx={{ p: 2.5, bgcolor: '#064e3b', color: '#ffffff', borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <Box>
                            <Chip
                              icon={<VerifiedUser sx={{ fontSize: 14, color: '#34d399 !important' }} />}
                              label="Fleet & Workshop Pricing"
                              size="small"
                              sx={{ bgcolor: 'rgba(52, 211, 153, 0.2)', color: '#34d399', fontWeight: 700, fontSize: '0.72rem', mb: 1.5 }}
                            />
                            <Typography variant="h6" fontWeight={800} fontSize="1.05rem" sx={{ mb: 1, color: '#ffffff' }}>
                              B2B Bulk Quotation
                            </Typography>
                            <Typography variant="body2" sx={{ color: '#a7f3d0', fontSize: '0.82rem', mb: 2 }}>
                              Inquire for bulk workshop pricing, fleet spares, and GST tax credit invoices for multi-unit orders.
                            </Typography>
                          </Box>

                          <Button
                            fullWidth
                            variant="contained"
                            onClick={() => { setActiveMegaMenu(null); if (onOpenEnquiry) onOpenEnquiry(); }}
                            sx={{ bgcolor: '#34d399', color: '#064e3b', fontWeight: 700, fontSize: '0.82rem', textTransform: 'none', borderRadius: 2, py: 1, '&:hover': { bgcolor: '#10b981' } }}
                          >
                            Request Bulk Quote
                          </Button>
                        </Box>
                      </Grid>
                    </>
                  )}
                </Grid>
              )}

              {/* ────────────────── ALL CATEGORIES OVERVIEW MEGA MENU ────────────────── */}
              {activeMegaMenu === 'all' && (
                <Grid container spacing={3.5}>
                  {rootCategories.map((cat) => {
                    const descendantIds = getDescendantNodeIds(cat.id);
                    const subCats = allNodes.filter(n => n.parentId === cat.id);
                    const prods = getProductsForCategory(cat);
                    const formatted = formatCategoryName(cat.nodeName);

                    return (
                      <Grid key={cat.id} item xs={12} sm={6} md={4}>
                        <Box
                          onClick={() => handleNavigate(`/shop?nodeId=${cat.id}&nodeName=${encodeURIComponent(cat.nodeName)}`)}
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            bgcolor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            cursor: 'pointer',
                            mb: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            transition: 'all 0.15s ease',
                            '&:hover': { bgcolor: '#f0f9ff', borderColor: '#bae6fd' }
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar sx={{ bgcolor: '#0284c7', color: '#ffffff', width: 36, height: 36 }}>
                              {getCategoryIcon(cat.nodeName)}
                            </Avatar>
                            <Box>
                              <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
                                {formatted}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {subCats.length > 0 ? `${subCats.length} subcategories` : `${prods.length} spares available`}
                              </Typography>
                            </Box>
                          </Box>
                          <ArrowForward sx={{ color: '#0284c7', fontSize: 18 }} />
                        </Box>

                        {/* List subcategories present in DB */}
                        {subCats.length > 0 ? (
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                            {subCats.map((sub) => (
                              <Box
                                key={sub.id}
                                onClick={() => handleNavigate(`/shop?nodeId=${sub.id}&nodeName=${encodeURIComponent(sub.nodeName)}`)}
                                sx={{
                                  p: '6px 10px',
                                  borderRadius: 1,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  '&:hover': { bgcolor: '#f8fafc', color: '#0284c7' }
                                }}
                              >
                                <Typography variant="body2" fontSize="0.88rem" fontWeight={500}>
                                  {sub.nodeName}
                                </Typography>
                                <ChevronRight sx={{ fontSize: 16, color: '#94a3b8' }} />
                              </Box>
                            ))}
                          </Box>
                        ) : (
                          /* If no subcategories, show products in DB */
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                            {prods.slice(0, 3).map((p) => (
                              <Box
                                key={p.id}
                                onClick={() => handleNavigate(p.slug ? `/product/${p.slug}` : `/shop?search=${encodeURIComponent(p.productName)}`)}
                                sx={{
                                  p: '6px 10px',
                                  borderRadius: 1,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  '&:hover': { bgcolor: '#f8fafc', color: '#0284c7' }
                                }}
                              >
                                <Typography variant="body2" fontSize="0.85rem" fontWeight={500} noWrap sx={{ maxWidth: 220 }}>
                                  {p.productName}
                                </Typography>
                                <Typography variant="caption" fontWeight={700} color="#b12704">
                                  ₹{Number(p.sellingPrice || 0).toLocaleString('en-IN')}
                                </Typography>
                              </Box>
                            ))}
                          </Box>
                        )}
                      </Grid>
                    );
                  })}

                  {/* Quick Support & Tracking Card */}
                  <Grid item xs={12} sm={12} md={4}>
                    <Box sx={{ p: 2.5, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 2.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={800} color="#0f172a" textTransform="uppercase" letterSpacing={0.5} sx={{ mb: 2 }}>
                          Quick Support & Orders
                        </Typography>

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                          <Box
                            onClick={() => { setActiveMegaMenu(null); setTrackModalOpen(true); }}
                            sx={{
                              p: 1.5,
                              bgcolor: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderRadius: 2,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.5,
                              transition: 'all 0.15s ease',
                              '&:hover': { borderColor: '#febd69', bgcolor: '#fffbeb' }
                            }}
                          >
                            <LocalShipping sx={{ color: '#febd69', fontSize: 24 }} />
                            <Box>
                              <Typography variant="body2" fontWeight={700} color="#0f172a">Track Your Order</Typography>
                              <Typography variant="caption" color="text.secondary">Enter order ID or courier tracking code</Typography>
                            </Box>
                          </Box>

                          <Box
                            onClick={() => { setActiveMegaMenu(null); if (onOpenEnquiry) onOpenEnquiry(); }}
                            sx={{
                              p: 1.5,
                              bgcolor: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderRadius: 2,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.5,
                              transition: 'all 0.15s ease',
                              '&:hover': { borderColor: '#0284c7', bgcolor: '#f0f9ff' }
                            }}
                          >
                            <Assignment sx={{ color: '#0284c7', fontSize: 24 }} />
                            <Box>
                              <Typography variant="body2" fontWeight={700} color="#0f172a">Request B2B Bulk Quote</Typography>
                              <Typography variant="caption" color="text.secondary">Fleet discounts for 10+ spare units</Typography>
                            </Box>
                          </Box>
                        </Box>
                      </Box>

                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={() => handleNavigate('/shop')}
                        sx={{
                          mt: 2,
                          borderColor: '#cbd5e1',
                          color: '#334155',
                          fontWeight: 700,
                          textTransform: 'none',
                          borderRadius: 2,
                          '&:hover': { borderColor: '#94a3b8', bgcolor: '#ffffff' }
                        }}
                      >
                        Browse Full Product Catalog
                      </Button>
                    </Box>
                  </Grid>
                </Grid>
              )}
            </Container>
          </Paper>
        )}
      </Box>

      {/* ── Sliding Category Drawer (for Mobile / Hamburger click) ── */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{ sx: { width: 340, bgcolor: '#ffffff' } }}
      >
        {/* Drawer Header */}
        <Box sx={{ bgcolor: '#1f2937', color: '#ffffff', p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <VerifiedUser sx={{ color: '#febd69' }} />
            <Typography variant="h6" fontWeight={800} fontSize="1.05rem">
              {companyName} Catalog
            </Typography>
          </Box>
          <IconButton onClick={() => setDrawerOpen(false)} sx={{ color: '#ffffff' }}>
            <Close />
          </IconButton>
        </Box>

        {/* Drawer List */}
        <List sx={{ py: 1 }}>
          <Typography variant="caption" sx={{ px: 2.5, py: 1, display: 'block', fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Categories in Database
          </Typography>

          {rootCategories.map((cat) => (
            <ListItem key={cat.id} disablePadding>
              <ListItemButton onClick={() => { setDrawerOpen(false); handleNavigate(`/shop?nodeId=${cat.id}&nodeName=${encodeURIComponent(cat.nodeName)}`); }}>
                <ListItemIcon sx={{ minWidth: 38 }}>{getCategoryIcon(cat.nodeName)}</ListItemIcon>
                <ListItemText primary={formatCategoryName(cat.nodeName)} primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }} />
                <ChevronRight sx={{ color: '#94a3b8' }} />
              </ListItemButton>
            </ListItem>
          ))}

          <Divider sx={{ my: 1.5 }} />

          <Typography variant="caption" sx={{ px: 2.5, py: 1, display: 'block', fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Components & Subcategories
          </Typography>

          {allNodes.filter(n => n.parentId && !['asdsa'].includes(n.nodeName?.toLowerCase())).slice(0, 8).map((sub) => (
            <ListItem key={sub.id} disablePadding>
              <ListItemButton onClick={() => { setDrawerOpen(false); handleNavigate(`/shop?nodeId=${sub.id}&nodeName=${encodeURIComponent(sub.nodeName)}`); }}>
                <ListItemIcon sx={{ minWidth: 38 }}><Build sx={{ color: '#64748b', fontSize: 18 }} /></ListItemIcon>
                <ListItemText primary={sub.nodeName} primaryTypographyProps={{ fontSize: '0.88rem' }} />
              </ListItemButton>
            </ListItem>
          ))}

          <Divider sx={{ my: 1.5 }} />

          <Typography variant="caption" sx={{ px: 2.5, py: 1, display: 'block', fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Orders & Support
          </Typography>

          <ListItem disablePadding>
            <ListItemButton onClick={() => { setDrawerOpen(false); setTrackModalOpen(true); }}>
              <ListItemIcon sx={{ minWidth: 38 }}><LocalShipping sx={{ color: '#febd69', fontSize: 22 }} /></ListItemIcon>
              <ListItemText primary="Track Order" primaryTypographyProps={{ fontWeight: 700, fontSize: '0.9rem', color: '#b45309' }} />
              <ChevronRight sx={{ color: '#94a3b8' }} />
            </ListItemButton>
          </ListItem>

          <ListItem disablePadding>
            <ListItemButton onClick={() => { setDrawerOpen(false); if (onOpenEnquiry) onOpenEnquiry(); }}>
              <ListItemIcon sx={{ minWidth: 38 }}><Assignment sx={{ color: '#0284c7', fontSize: 22 }} /></ListItemIcon>
              <ListItemText primary="Request B2B Bulk Quote" primaryTypographyProps={{ fontWeight: 600, fontSize: '0.9rem' }} />
              <ChevronRight sx={{ color: '#94a3b8' }} />
            </ListItemButton>
          </ListItem>

          <ListItem disablePadding>
            <ListItemButton onClick={() => { setDrawerOpen(false); handleNavigate('/my-orders'); }}>
              <ListItemIcon sx={{ minWidth: 38 }}><LocalShipping sx={{ color: '#64748b', fontSize: 20 }} /></ListItemIcon>
              <ListItemText primary="Your Orders History" primaryTypographyProps={{ fontSize: '0.88rem' }} />
            </ListItemButton>
          </ListItem>
        </List>
      </Drawer>

      {/* ── Interactive Track Order Dialog ── */}
      <TrackOrderModal
        open={trackModalOpen}
        onClose={() => setTrackModalOpen(false)}
      />
    </>
  );
}

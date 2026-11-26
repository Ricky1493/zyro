import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Card, CardContent, Button, Switch, 
  FormControlLabel, Grid, TextField, Dialog, DialogTitle, 
  DialogContent, DialogActions, IconButton, Tooltip, CircularProgress,
  Accordion, AccordionSummary, AccordionDetails, Avatar, Tab, Tabs,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  List, ListItem, ListItemAvatar, ListItemText, Checkbox, ListItemButton, Divider, Autocomplete, Chip, Badge, Alert,
  Select, MenuItem, InputLabel, FormControl
} from '@mui/material';
import { 
  Edit, Save, ExpandMore, Image as ImageIcon, Delete, Add, Search, Home, 
  List as ListIcon, Search as SearchIcon, ArrowUpward, ArrowDownward,
  LocalShipping, Verified, Security, Assignment, HeadsetMic, WorkspacePremium, Bolt, Build, CloudUpload, ViewCarousel, Star, DashboardCustomize
} from '@mui/icons-material';
import { cmsService } from '../../../services/cmsServices';
import { catalogService } from '../../../services/catalogServices';
import { getFullAssetUrl } from '../../../services/api';
import toast from 'react-hot-toast';

const DEFAULT_SECTIONS = [
  { sectionType: 'Hero', title: 'Hero Banner Carousel', sortOrder: 10, defaultEnabled: true },
  { sectionType: 'PromoBlocks', title: 'Hero Category Promo Block Cards (4 Cards)', sortOrder: 20, defaultEnabled: true },
  { sectionType: 'TrustPillars', title: 'Trust & Feature Strip', sortOrder: 30, defaultEnabled: true },
  { sectionType: 'ProductCollections', title: 'Product Collections (Featured, Top Selling, etc.)', sortOrder: 40, defaultEnabled: true },
  { sectionType: 'NewArrivals', title: 'Top 10 Newly Added Products', sortOrder: 50, defaultEnabled: true },
  { sectionType: 'FeaturedCategories', title: 'Featured Categories Showcase', sortOrder: 60, defaultEnabled: true },
  { sectionType: 'Testimonials', title: 'Customer Testimonials & Reviews', sortOrder: 70, defaultEnabled: false },
  { sectionType: 'FAQ', title: 'Frequently Asked Questions', sortOrder: 80, defaultEnabled: false }
];

const DEFAULT_PROMO_BLOCKS = [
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
];

const DEFAULT_TRUST_PILLARS = [
  {
    id: 1,
    title: 'Free Express Delivery',
    description: 'On all orders above ₹999 across 27,000+ pincodes',
    icon: 'shipping',
    sortOrder: 1,
    isActive: true
  },
  {
    id: 2,
    title: '100% Genuine OEM Parts',
    description: 'Direct from Gabriel India manufacturing plant',
    icon: 'verified',
    sortOrder: 2,
    isActive: true
  },
  {
    id: 3,
    title: 'Razorpay 256-bit Secure',
    description: 'UPI, Credit/Debit cards, NetBanking and COD',
    icon: 'security',
    sortOrder: 3,
    isActive: true
  },
  {
    id: 4,
    title: 'B2B Wholesale Inquiries',
    description: 'Direct sales rep support and volume tier discounts',
    icon: 'business',
    sortOrder: 4,
    isActive: true
  }
];

export default function HomepageManager() {
  const { user } = useSelector(s => s.caAuth);
  const [tabValue, setTabValue] = useState(0);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Banners State
  const [banners, setBanners] = useState([]);
  const [openBannerDialog, setOpenBannerDialog] = useState(false);
  const [bannerFormData, setBannerFormData] = useState({});
  const [uploadingBannerImg, setUploadingBannerImg] = useState(false);

  // Promo Blocks State (Admin Controlled Category Promo Cards)
  const [promoBlocks, setPromoBlocks] = useState(DEFAULT_PROMO_BLOCKS);
  const [openPromoDialog, setOpenPromoDialog] = useState(false);
  const [promoFormData, setPromoFormData] = useState({});
  const [uploadingPromoImg, setUploadingPromoImg] = useState(false);
  const [uploadingSubImgIndex, setUploadingSubImgIndex] = useState(null);
  const [promoSectionId, setPromoSectionId] = useState(0);

  // Trust Pillars State
  const [trustPillars, setTrustPillars] = useState(DEFAULT_TRUST_PILLARS);
  const [openTrustDialog, setOpenTrustDialog] = useState(false);
  const [trustFormData, setTrustFormData] = useState({});
  const [trustSectionId, setTrustSectionId] = useState(0);

  // Collections State
  const [collections, setCollections] = useState([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState(null);
  const [collectionProducts, setCollectionProducts] = useState([]);
  const [searchProduct, setSearchProduct] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [openCollectionDialog, setOpenCollectionDialog] = useState(false);
  const [collectionFormData, setCollectionFormData] = useState({ title: '', sortOrder: 0, isActive: true, showOnHomepage: true, showOnProductList: false, showOnProductDetails: false, targetCategoryIds: '', targetProductIds: '' });
  const [selectedTargetCategories, setSelectedTargetCategories] = useState([]);
  const [selectedTargetProducts, setSelectedTargetProducts] = useState([]);
  const [selectedL1Category, setSelectedL1Category] = useState(null); // for drill-down UI
  
  // Featured Categories state
  const [featuredCategories, setFeaturedCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);

  // Sections Dialog State
  const [openDialog, setOpenDialog] = useState(false);
  const [editSection, setEditSection] = useState(null);
  const [formData, setFormData] = useState({});

  // UI State
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'collection'|'featuredCat'|'collectionProduct'|'banner'|'trustPillar', id, label }
  const [fcDrillL1, setFcDrillL1] = useState(null); // drill-down for featured categories

  useEffect(() => {
    if (user?.companyId) {
      loadSections();
      loadFeaturedData();
      loadCollections();
      loadBanners();
    }
  }, [user]);

  // ----- 1. Sections & Trust Pillars Logic -----
  const loadSections = async () => {
    setLoading(true);
    try {
      const { data } = await cmsService.getHomepageSections(user.companyId);
      if (data.success) {
        const merged = DEFAULT_SECTIONS.map((def) => {
          const existing = data.data.find(x => x.sectionType === def.sectionType);
          if (existing) {
            return {
              ...existing,
              title: existing.title || def.title,
              sortOrder: existing.sortOrder !== undefined ? existing.sortOrder : def.sortOrder,
              isEnabled: existing.isEnabled !== undefined ? existing.isEnabled : def.defaultEnabled
            };
          }
          return {
            id: 0,
            sectionType: def.sectionType,
            isEnabled: def.defaultEnabled,
            sortOrder: def.sortOrder,
            title: def.title,
            subtitle: '',
            content: '',
            backgroundImage: ''
          };
        });

        // Retain any additional custom sections from database
        data.data.forEach(x => {
          if (!merged.some(m => m.sectionType === x.sectionType)) {
            merged.push(x);
          }
        });

        setSections(merged.sort((a,b) => (a.sortOrder || 0) - (b.sortOrder || 0)));

        // Load Trust Pillars if available
        const trustSec = data.data.find(x => x.sectionType === 'TrustPillars' || x.sectionType === 'WhyChooseUs');
        if (trustSec) {
          setTrustSectionId(trustSec.id || 0);
          if (trustSec.content) {
            try {
              const parsed = typeof trustSec.content === 'string' ? JSON.parse(trustSec.content) : trustSec.content;
              if (Array.isArray(parsed) && parsed.length > 0) {
                setTrustPillars(parsed.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
              }
            } catch (e) {
              console.warn('Error parsing trust pillars', e);
            }
          }
        }

        // Load Promo Blocks if available
        const promoSec = data.data.find(x => x.sectionType === 'PromoBlocks');
        if (promoSec) {
          setPromoSectionId(promoSec.id || 0);
          if (promoSec.content) {
            try {
              const parsed = typeof promoSec.content === 'string' ? JSON.parse(promoSec.content) : promoSec.content;
              if (Array.isArray(parsed) && parsed.length > 0) {
                setPromoBlocks(parsed.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
              }
            } catch (e) {
              console.warn('Error parsing promo blocks', e);
            }
          }
        }
      }
    } catch (err) {
      toast.error('Error loading sections');
    } finally {
      setLoading(false);
    }
  };

  const handleMoveSection = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const newSections = [...sections];
    const [movedItem] = newSections.splice(index, 1);
    newSections.splice(targetIndex, 0, movedItem);

    // Re-index all sections cleanly: 10, 20, 30, 40...
    const updatedSections = newSections.map((sec, idx) => ({
      ...sec,
      sortOrder: (idx + 1) * 10
    }));

    setSections(updatedSections);

    try {
      await Promise.all(
        updatedSections.map(sec => 
          sec.id ? cmsService.updateHomepageSection(user.companyId, sec.id, sec) : cmsService.saveHomepageSection(user.companyId, sec)
        )
      );
      toast.success('Section order updated');
      loadSections();
    } catch (err) {
      toast.error('Failed to update section order');
    }
  };

  const handleMoveCollection = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= collections.length) return;

    const newCollections = [...collections];
    const [moved] = newCollections.splice(index, 1);
    newCollections.splice(targetIndex, 0, moved);

    const updated = newCollections.map((col, idx) => ({
      ...col,
      sortOrder: (idx + 1) * 10
    }));

    setCollections(updated);

    try {
      await Promise.all(
        updated.map(col => cmsService.updateProductCollection(user.companyId, col.id, col))
      );
      toast.success('Collection order updated');
      loadCollections();
    } catch (err) {
      toast.error('Failed to update collection order');
    }
  };

  const persistTrustPillars = async (newPillars) => {
    setIsSaving(true);
    try {
      const sorted = [...newPillars].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      const trustSec = sections.find(s => s.sectionType === 'TrustPillars');
      const payload = {
        sectionType: 'TrustPillars',
        isEnabled: trustSec?.isEnabled !== false,
        sortOrder: trustSec?.sortOrder ?? 30,
        title: trustSec?.title || 'Trust & Features',
        subtitle: trustSec?.subtitle || 'Why Buy From Us',
        content: JSON.stringify(sorted)
      };
      if (trustSectionId) {
        await cmsService.updateHomepageSection(user.companyId, trustSectionId, payload);
      } else {
        const res = await cmsService.saveHomepageSection(user.companyId, payload);
        if (res.data?.data) setTrustSectionId(res.data.data);
      }
      setTrustPillars(sorted);
      toast.success('Trust strip updated successfully');
    } catch (err) {
      toast.error('Failed to save trust strip');
    } finally {
      setIsSaving(false);
    }
  };

  const persistPromoBlocks = async (newBlocks) => {
    setIsSaving(true);
    try {
      const sorted = [...newBlocks].map((b, idx) => ({ ...b, sortOrder: idx + 1 }));
      const promoSec = sections.find(s => s.sectionType === 'PromoBlocks');
      const payload = {
        sectionType: 'PromoBlocks',
        isEnabled: promoSec?.isEnabled !== false,
        sortOrder: promoSec?.sortOrder ?? 20,
        title: promoSec?.title || 'Hero Category Promo Cards',
        subtitle: promoSec?.subtitle || 'Featured category promotional cards',
        content: JSON.stringify(sorted)
      };

      if (promoSectionId) {
        await cmsService.updateHomepageSection(user.companyId, promoSectionId, payload);
      } else {
        const res = await cmsService.saveHomepageSection(user.companyId, payload);
        if (res.data?.data) setPromoSectionId(res.data.data);
      }
      setPromoBlocks(sorted);
      toast.success('Promo block cards saved successfully');
      loadSections();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save promo block cards');
    } finally {
      setIsSaving(false);
      setOpenPromoDialog(false);
    }
  };

  const handleMovePromoBlock = async (index, direction) => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= promoBlocks.length) return;
    const updated = [...promoBlocks];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;
    await persistPromoBlocks(updated);
  };

  const handleTogglePromoBlock = async (id) => {
    const updated = promoBlocks.map(b => b.id === id ? { ...b, isActive: !b.isActive } : b);
    await persistPromoBlocks(updated);
  };

  const handleDeletePromoBlock = async (id) => {
    const updated = promoBlocks.filter(b => b.id !== id);
    await persistPromoBlocks(updated);
    setDeleteTarget(null);
  };

  const openAddPromoBlock = () => {
    setPromoFormData({
      id: Date.now(),
      title: '',
      subtitle: '',
      type: 'single',
      imageUrl: '',
      items: [
        { label: '', imageUrl: '' },
        { label: '', imageUrl: '' }
      ],
      linkText: 'Explore collection →',
      linkUrl: '/shop',
      buttonText: '',
      sortOrder: promoBlocks.length + 1,
      isActive: true
    });
    setOpenPromoDialog(true);
  };

  const openEditPromoBlock = (block) => {
    const hasItems = Array.isArray(block.items) && block.items.length > 0;
    setPromoFormData({
      ...block,
      type: hasItems ? 'multi' : 'single',
      items: hasItems ? [...block.items] : [
        { label: '', imageUrl: '' },
        { label: '', imageUrl: '' }
      ]
    });
    setOpenPromoDialog(true);
  };

  const handlePromoImageUpload = async (e, subIndex = null) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingPromoImg(true);
    setUploadingSubImgIndex(subIndex);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folderName', 'Homepage');
      const res = await cmsService.uploadMedia(user.companyId, fd);
      if (res.data.success) {
        const fileUrl = res.data.data.fileUrl;
        if (subIndex !== null) {
          setPromoFormData(prev => {
            const nextItems = [...(prev.items || [])];
            nextItems[subIndex] = { ...(nextItems[subIndex] || {}), imageUrl: fileUrl };
            return { ...prev, items: nextItems };
          });
        } else {
          setPromoFormData(prev => ({ ...prev, imageUrl: fileUrl }));
        }
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error('Error uploading image');
    } finally {
      setUploadingPromoImg(false);
      setUploadingSubImgIndex(null);
    }
  };

  const handleSavePromoBlock = async () => {
    if (!promoFormData.title || !promoFormData.title.trim()) {
      toast.error('Card Title is required');
      return;
    }

    let payloadBlock = { ...promoFormData };
    if (payloadBlock.type === 'single') {
      delete payloadBlock.items;
    } else {
      payloadBlock.imageUrl = '';
    }
    delete payloadBlock.type;

    let updated;
    const exists = promoBlocks.some(b => b.id === payloadBlock.id);
    if (exists) {
      updated = promoBlocks.map(b => b.id === payloadBlock.id ? payloadBlock : b);
    } else {
      updated = [...promoBlocks, payloadBlock];
    }
    await persistPromoBlocks(updated);
  };

  const handleMoveTrustPillar = async (index, direction) => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= trustPillars.length) return;
    const updated = [...trustPillars];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;
    // Resequence sortOrder
    const resequenced = updated.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    await persistTrustPillars(resequenced);
  };

  const handleToggleTrustPillar = async (id) => {
    const updated = trustPillars.map(p => p.id === id ? { ...p, isActive: !p.isActive } : p);
    await persistTrustPillars(updated);
  };

  const handleDeleteTrustPillar = async (id) => {
    const updated = trustPillars.filter(p => p.id !== id);
    await persistTrustPillars(updated);
    setDeleteTarget(null);
  };

  const openAddTrustPillar = () => {
    setTrustFormData({
      id: null,
      title: '',
      description: '',
      icon: 'shipping',
      sortOrder: trustPillars.length + 1,
      isActive: true
    });
    setOpenTrustDialog(true);
  };

  const openEditTrustPillar = (pillar) => {
    setTrustFormData({ ...pillar });
    setOpenTrustDialog(true);
  };

  const handleSaveTrustPillarForm = async () => {
    if (!trustFormData.title || !trustFormData.title.trim()) {
      toast.error('Title is required');
      return;
    }
    let updated;
    if (trustFormData.id) {
      updated = trustPillars.map(p => p.id === trustFormData.id ? { ...trustFormData } : p);
    } else {
      const newId = Date.now();
      const newItem = {
        ...trustFormData,
        id: newId,
        sortOrder: trustFormData.sortOrder || (trustPillars.length + 1),
        isActive: trustFormData.isActive !== false
      };
      updated = [...trustPillars, newItem];
    }
    setOpenTrustDialog(false);
    await persistTrustPillars(updated);
  };

  const renderTrustIcon = (iconName, size = 28) => {
    switch (iconName) {
      case 'shipping': return <LocalShipping sx={{ color: '#0284c7', fontSize: size }} />;
      case 'verified': return <Verified sx={{ color: '#16a34a', fontSize: size }} />;
      case 'security': return <Security sx={{ color: '#7c3aed', fontSize: size }} />;
      case 'business': return <Assignment sx={{ color: '#ea580c', fontSize: size }} />;
      case 'support': return <HeadsetMic sx={{ color: '#0284c7', fontSize: size }} />;
      case 'warranty': return <WorkspacePremium sx={{ color: '#eab308', fontSize: size }} />;
      case 'speed': return <Bolt sx={{ color: '#f59e0b', fontSize: size }} />;
      case 'wrench': return <Build sx={{ color: '#64748b', fontSize: size }} />;
      default: return <Verified sx={{ color: '#16a34a', fontSize: size }} />;
    }
  };

  // ----- 2. Banners Logic -----
  const loadBanners = async () => {
    try {
      const { data } = await cmsService.getBanners(user.companyId);
      if (data.success) {
        setBanners((data.data || []).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
      }
    } catch (err) {
      console.error('Error loading banners', err);
    }
  };

  const handleToggleBanner = async (banner) => {
    try {
      const payload = { ...banner, isActive: !banner.isActive };
      await cmsService.updateBanner(user.companyId, banner.id, payload);
      toast.success(`Banner ${payload.isActive ? 'activated' : 'deactivated'}`);
      loadBanners();
    } catch (err) {
      toast.error('Error updating status');
    }
  };

  const handleDeleteBanner = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteBanner(user.companyId, id);
      toast.success('Banner deleted');
      loadBanners();
    } catch (err) {
      toast.error('Error deleting banner');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
    }
  };

  const openAddBanner = () => {
    setBannerFormData({
      bannerType: 'Hero',
      sortOrder: (banners.length + 1) * 10,
      isActive: true,
      showOnHomepage: true,
      imageUrl: '',
      title: '',
      subtitle: '',
      buttonText: 'Shop Parts',
      buttonUrl: '/shop'
    });
    setOpenBannerDialog(true);
  };

  const openEditBanner = (banner) => {
    setBannerFormData({ ...banner });
    setOpenBannerDialog(true);
  };

  const handleBannerImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingBannerImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folderName', 'Banners');
      const res = await cmsService.uploadMedia(user.companyId, fd);
      if (res.data.success) {
        setBannerFormData(prev => ({ ...prev, imageUrl: res.data.data.fileUrl }));
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error('Error uploading image');
    } finally {
      setUploadingBannerImg(false);
    }
  };

  const handleSaveBanner = async () => {
    if (!bannerFormData.imageUrl || !bannerFormData.imageUrl.trim()) {
      toast.error('Image URL or Upload is required');
      return;
    }
    setIsSaving(true);
    try {
      if (bannerFormData.id) {
        await cmsService.updateBanner(user.companyId, bannerFormData.id, bannerFormData);
      } else {
        await cmsService.saveBanner(user.companyId, bannerFormData);
      }
      toast.success('Banner saved successfully');
      setOpenBannerDialog(false);
      loadBanners();
    } catch (err) {
      toast.error('Error saving banner');
    } finally {
      setIsSaving(false);
    }
  };

  // ----- 3. Featured Categories Logic -----
  const loadFeaturedData = async () => {
    try {
      const [fcRes, catRes] = await Promise.all([
        cmsService.getFeaturedCategories(user.companyId),
        catalogService.getHierarchyNodes(user.companyId)
      ]);
      if (fcRes.data.success) setFeaturedCategories(fcRes.data.data);
      if (catRes.data.success) setAllCategories(catRes.data.data);
    } catch (err) {
      console.error('Error loading featured data', err);
    }
  };

  const addFeaturedCategory = async (catId) => {
    try {
      await cmsService.saveFeaturedCategory(user.companyId, {
        categoryId: catId,
        sortOrder: featuredCategories.length * 10,
        status: true
      });
      toast.success('Category added to featured');
      loadFeaturedData();
    } catch (err) {
      toast.error('Failed to add category');
    }
  };

  const removeFeaturedCategory = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteFeaturedCategory(user.companyId, id);
      toast.success('Category removed');
      loadFeaturedData();
    } catch (err) {
      toast.error('Failed to remove category');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
    }
  };

  // ----- 4. Collections Logic -----
  const loadCollections = async () => {
    try {
      const { data } = await cmsService.getProductCollections(user.companyId);
      if (data.success) {
        setCollections(data.data);
        if (data.data.length > 0 && !selectedCollectionId) {
          handleSelectCollection(data.data[0].id);
        }
      }
    } catch (err) {
      toast.error('Failed to load collections');
    }
  };

  const handleSelectCollection = async (id) => {
    setSelectedCollectionId(id);
    setSearchProduct('');
    setSearchResults([]);
    setSelectedProductIds([]);
    try {
      const { data } = await cmsService.getCollectionProducts(user.companyId, id);
      if (data.success) setCollectionProducts(data.data);
    } catch (err) {
      toast.error('Failed to load products for collection');
    }
  };

  const handleSaveCollection = async () => {
    if (!collectionFormData.title || collectionFormData.title.trim() === '') {
      toast.error('Collection Name is required');
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        ...collectionFormData,
        targetCategoryIds: selectedTargetCategories.map(c => c.id).join(','),
        targetProductIds: selectedTargetProducts.map(p => p.id).join(',')
      };
      if (collectionFormData.id) {
        await cmsService.updateProductCollection(user.companyId, collectionFormData.id, payload);
      } else {
        await cmsService.saveProductCollection(user.companyId, payload);
      }
      toast.success('Collection saved');
      setOpenCollectionDialog(false);
      loadCollections();
    } catch (err) {
      toast.error('Error saving collection');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCollection = async (id) => {
    setIsSaving(true);
    try {
      await cmsService.deleteProductCollection(user.companyId, id);
      toast.success('Collection deleted');
      if (selectedCollectionId === id) setSelectedCollectionId(null);
      loadCollections();
    } catch (err) {
      toast.error('Error deleting collection');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
    }
  };

  const handleAddSingleProduct = async (productId) => {
    if (!selectedCollectionId) return;
    try {
      const startOrder = collectionProducts.length * 10;
      const payload = [{
        productId: productId,
        sortOrder: startOrder
      }];
      await cmsService.saveCollectionProductBulk(user.companyId, selectedCollectionId, payload);
      toast.success('Product added to collection');
      setSearchProduct('');
      setSearchResults([]);
      handleSelectCollection(selectedCollectionId);
    } catch (err) {
      toast.error('Failed to add product');
    }
  };

  const handleProductSearchInput = async (inputValue) => {
    setSearchProduct(inputValue);
    if (!inputValue || inputValue.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const { data } = await catalogService.getAllProducts(user.companyId, { search: inputValue, pageSize: 20 });
      if (data.success) {
        setSearchResults(data.data.items || []);
      } else {
        setSearchResults([]);
      }
    } catch (err) {
      // ignore
    }
  };

  const removeCollectionProduct = async (productId) => {
    if (!selectedCollectionId) return;
    setIsSaving(true);
    try {
      await cmsService.deleteCollectionProduct(user.companyId, selectedCollectionId, productId);
      toast.success('Product removed');
      handleSelectCollection(selectedCollectionId);
    } catch (err) {
      toast.error('Failed to remove product');
    } finally {
      setIsSaving(false);
      setDeleteTarget(null);
    }
  };

  // ----- 5. Sections Toggle & Edit Logic -----
  const handleToggle = async (section) => {
    try {
      const payload = { ...section, isEnabled: !section.isEnabled };
      if (section.id) {
        await cmsService.updateHomepageSection(user.companyId, section.id, payload);
      } else {
        await cmsService.saveHomepageSection(user.companyId, payload);
      }
      toast.success(`${section.sectionType} ${payload.isEnabled ? 'enabled' : 'disabled'}`);
      loadSections();
    } catch (err) {
      toast.error('Error updating status');
    }
  };

  const openEdit = (section) => {
    setEditSection(section);
    setFormData({ ...section });
    setOpenDialog(true);
  };

  const handleSave = async () => {
    if (!formData.sectionType) return;
    if (!formData.title || formData.title.trim() === '') {
      toast.error('Title is required');
      return;
    }
    setIsSaving(true);
    try {
      if (formData.id) {
        await cmsService.updateHomepageSection(user.companyId, formData.id, formData);
      } else {
        await cmsService.saveHomepageSection(user.companyId, formData);
      }
      toast.success('Section saved successfully');
      setOpenDialog(false);
      loadSections();
    } catch (err) {
      toast.error('Error saving section');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <>
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>Homepage Management</Typography>
      
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab icon={<ViewCarousel fontSize="small" />} iconPosition="start" label="Hero Banners" />
          <Tab icon={<DashboardCustomize fontSize="small" />} iconPosition="start" label="Promo Block Cards" />
          <Tab icon={<Verified fontSize="small" />} iconPosition="start" label="Trust & Feature Strip" />
          <Tab icon={<Star fontSize="small" />} iconPosition="start" label="Product Collections" />
          <Tab icon={<ListIcon fontSize="small" />} iconPosition="start" label="Featured Categories" />
          <Tab icon={<Home fontSize="small" />} iconPosition="start" label="Sections & Layout" />
        </Tabs>
      </Box>

      {/* ── TAB 0: HERO BANNERS ── */}
      {tabValue === 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Hero Carousel Banners</Typography>
              <Typography variant="body2" color="text.secondary">
                Manage high-impact hero slides, marketing banners, and CTA links displayed at the top of the homepage.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<Add />} onClick={openAddBanner} sx={{ borderRadius: 1 }}>
              Add Banner
            </Button>
          </Box>

          <Grid container spacing={3}>
            {banners.length === 0 && (
              <Grid item xs={12}>
                <Box sx={{ p: 5, textAlign: 'center', opacity: 0.7, border: '2px dashed #cbd5e1', borderRadius: 1, bgcolor: '#f8fafc' }}>
                  <Typography variant="body1" fontWeight={600} color="text.secondary">No hero banners created yet.</Typography>
                  <Button variant="outlined" startIcon={<Add />} onClick={openAddBanner} sx={{ mt: 2, borderRadius: 1 }}>
                    Create First Banner
                  </Button>
                </Box>
              </Grid>
            )}
            {banners.map((row) => (
              <Grid item xs={12} md={6} lg={4} key={row.id}>
                <Card sx={{ borderRadius: 1, overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', border: '1px solid', borderColor: 'divider' }}>
                  <Box sx={{ height: 160, position: 'relative', bgcolor: '#0f172a' }}>
                    <img
                      src={row.imageUrl ? (row.imageUrl.startsWith('http') ? row.imageUrl : getFullAssetUrl(row.imageUrl)) : ''}
                      alt={row.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                    <Box sx={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 0.5 }}>
                      <Chip size="small" color="primary" label={row.bannerType || 'Hero'} sx={{ fontWeight: 700 }} />
                      <Chip size="small" sx={{ bgcolor: 'rgba(0,0,0,0.6)', color: '#fff', fontWeight: 700 }} label={`Order: ${row.sortOrder}`} />
                    </Box>
                  </Box>
                  <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: 2.5 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.5 }} noWrap>
                      {row.title || 'Untitled Banner'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {row.subtitle || 'No subtitle provided'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 2 }}>
                      Button: <strong>{row.buttonText || 'None'}</strong> → {row.buttonUrl || '/'}
                    </Typography>
                    
                    <Box sx={{ mt: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Chip 
                          label={row.isActive ? 'Active' : 'Inactive'} 
                          size="small" 
                          color={row.isActive ? 'success' : 'default'} 
                          variant="filled" 
                          onClick={() => handleToggleBanner(row)}
                          sx={{ cursor: 'pointer' }}
                        />
                        {row.showOnHomepage && (
                          <Chip label="Homepage" size="small" color="info" variant="outlined" />
                        )}
                      </Box>
                      <Box>
                        <Tooltip title="Edit">
                          <IconButton onClick={() => openEditBanner(row)} color="primary" size="small" sx={{ border: '1px solid', borderColor: 'primary.light', mr: 1 }}>
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton onClick={() => setDeleteTarget({ type: 'banner', id: row.id, label: row.title || 'Banner' })} color="error" size="small">
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* ── TAB 1: HERO CATEGORY PROMO BLOCK CARDS ── */}
      {tabValue === 1 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Hero Category Promo Block Cards</Typography>
              <Typography variant="body2" color="text.secondary">
                Manage the dynamic 4 category promo cards displayed over the hero banner (Shock Absorbers, Ceramic Brake Pads, B2B Bulk, EV Magnus).
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Button
                variant="outlined"
                color="secondary"
                onClick={() => persistPromoBlocks(DEFAULT_PROMO_BLOCKS)}
                disabled={isSaving}
                sx={{ borderRadius: 1 }}
              >
                Reset to Gabriel Defaults
              </Button>
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={openAddPromoBlock}
                sx={{ borderRadius: 1 }}
              >
                Add Promo Card
              </Button>
            </Box>
          </Box>

          <Grid container spacing={2.5}>
            {promoBlocks.map((block, idx) => (
              <Grid item xs={12} sm={6} md={3} key={block.id || idx}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 1.5,
                    border: '1px solid #e2e8f0',
                    bgcolor: block.isActive ? '#ffffff' : '#f8fafc',
                    opacity: block.isActive ? 1 : 0.65,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Chip label={`Position ${block.sortOrder || idx + 1}`} size="small" color="primary" sx={{ fontWeight: 800, fontSize: '0.72rem' }} />
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <IconButton
                        size="small"
                        disabled={idx === 0 || isSaving}
                        onClick={() => handleMovePromoBlock(idx, 'up')}
                        sx={{ p: 0.4 }}
                      >
                        <ArrowUpward fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        disabled={idx === promoBlocks.length - 1 || isSaving}
                        onClick={() => handleMovePromoBlock(idx, 'down')}
                        sx={{ p: 0.4 }}
                      >
                        <ArrowDownward fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>

                  <Typography variant="subtitle1" fontWeight={800} color="#0f172a" sx={{ mb: 0.5, fontSize: '0.95rem' }}>
                    {block.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {block.subtitle || 'No subtitle provided'}
                  </Typography>

                  {/* Image preview */}
                  {Array.isArray(block.items) && block.items.length > 0 ? (
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 2 }}>
                      {block.items.map((sub, sIdx) => (
                        <Box key={sIdx} sx={{ textAlign: 'center' }}>
                          <Box
                            component="img"
                            src={sub.imageUrl?.startsWith('http') ? sub.imageUrl : getFullAssetUrl(sub.imageUrl)}
                            alt={sub.label}
                            sx={{ width: '100%', height: 60, objectFit: 'cover', borderRadius: 1, bgcolor: '#f1f5f9' }}
                            onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/100x60/f1f5f9/475569?text=' + encodeURIComponent(sub.label || 'Part'); }}
                          />
                          <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.7rem', display: 'block', mt: 0.3 }}>
                            {sub.label || `Item ${sIdx + 1}`}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  ) : (
                    <Box sx={{ mb: 2, width: '100%', height: 90, borderRadius: 1.5, overflow: 'hidden', bgcolor: '#f1f5f9' }}>
                      <Box
                        component="img"
                        src={block.imageUrl?.startsWith('http') ? block.imageUrl : getFullAssetUrl(block.imageUrl)}
                        alt={block.title}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/200x90/f1f5f9/475569?text=' + encodeURIComponent(block.title || 'Promo'); }}
                      />
                    </Box>
                  )}

                  <Typography variant="caption" color="primary.main" fontWeight={700} sx={{ mb: 2 }}>
                    {block.buttonText ? `Button: "${block.buttonText}"` : `Link: "${block.linkText || 'Explore'}"`}
                  </Typography>

                  <Box sx={{ mt: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 1, borderTop: '1px solid #f1f5f9' }}>
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          checked={block.isActive !== false}
                          onChange={() => handleTogglePromoBlock(block.id)}
                          color="primary"
                        />
                      }
                      label={<Typography variant="caption" sx={{ fontWeight: 600 }}>Active</Typography>}
                    />
                    <Box>
                      <Tooltip title="Edit Card">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => openEditPromoBlock(block)}
                          sx={{ border: '1px solid #e2e8f0', mr: 0.5 }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Card">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget({ type: 'promoBlock', id: block.id, label: block.title })}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* ── TAB 2: TRUST & FEATURE STRIP ── */}
      {tabValue === 2 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Trust & Feature Strip</Typography>
              <Typography variant="body2" color="text.secondary">
                Configure the trust pillars (Express Delivery, OEM Genuine, Secure Checkout, B2B Inquiries) and their exact display order.
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Button
                variant="outlined"
                color="secondary"
                onClick={() => persistTrustPillars(DEFAULT_TRUST_PILLARS)}
                disabled={isSaving}
                sx={{ borderRadius: 1 }}
              >
                Reset to Gabriel Defaults
              </Button>
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={openAddTrustPillar}
                sx={{ borderRadius: 1 }}
              >
                Add Feature Pillar
              </Button>
            </Box>
          </Box>

          <Grid container spacing={2.5}>
            {trustPillars.map((pillar, idx) => (
              <Grid item xs={12} sm={6} md={3} key={pillar.id || idx}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 1.5,
                    border: '1px solid #e2e8f0',
                    bgcolor: pillar.isActive ? '#ffffff' : '#f8fafc',
                    opacity: pillar.isActive ? 1 : 0.65,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      {renderTrustIcon(pillar.icon, 32)}
                      <Chip label={`Order: ${pillar.sortOrder || idx + 1}`} size="small" sx={{ fontWeight: 700 }} />
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <IconButton
                        size="small"
                        disabled={idx === 0 || isSaving}
                        onClick={() => handleMoveTrustPillar(idx, 'up')}
                        title="Move Left / Earlier"
                      >
                        <ArrowUpward fontSize="small" sx={{ transform: 'rotate(-90deg)' }} />
                      </IconButton>
                      <IconButton
                        size="small"
                        disabled={idx === trustPillars.length - 1 || isSaving}
                        onClick={() => handleMoveTrustPillar(idx, 'down')}
                        title="Move Right / Later"
                      >
                        <ArrowDownward fontSize="small" sx={{ transform: 'rotate(-90deg)' }} />
                      </IconButton>
                    </Box>
                  </Box>

                  <Typography variant="subtitle1" fontWeight={800} color="#0f172a" sx={{ mb: 0.5 }}>
                    {pillar.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, flex: 1 }}>
                    {pillar.description}
                  </Typography>

                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 1, borderTop: '1px solid #f1f5f9' }}>
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          checked={pillar.isActive !== false}
                          onChange={() => handleToggleTrustPillar(pillar.id)}
                          color="primary"
                        />
                      }
                      label={<Typography variant="caption" fontWeight={700}>{pillar.isActive !== false ? 'Active' : 'Hidden'}</Typography>}
                    />
                    <Box>
                      <Tooltip title="Edit">
                        <IconButton size="small" color="primary" onClick={() => openEditTrustPillar(pillar)} sx={{ mr: 0.5 }}>
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => setDeleteTarget({ type: 'trustPillar', id: pillar.id, label: pillar.title })}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* ── TAB 3: PRODUCT COLLECTIONS ── */}
      {tabValue === 3 && (
        <Grid container spacing={3} sx={{ alignItems: 'stretch', minHeight: 'calc(100vh - 220px)' }}>
          <Grid item xs={12} md={3} sx={{ display: 'flex', flexDirection: 'column' }}>
            <Card sx={{ flex: 1, borderRadius: 1, display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ pb: 0, flex: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>Collections</Typography>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => { 
                      setCollectionFormData({ title: '', sortOrder: collections.length * 10, isActive: true, showOnHomepage: true, showOnProductList: false, showOnProductDetails: false, targetCategoryIds: '', targetProductIds: '' }); 
                      setSelectedTargetCategories([]);
                      setSelectedTargetProducts([]);
                      setOpenCollectionDialog(true); 
                    }}
                  >
                    Add
                  </Button>
                </Box>
                
                <List sx={{ flex: 1, overflowY: 'auto' }}>
                  {collections.map((c, idx) => (
                    <ListItemButton
                      key={c.id}
                      selected={selectedCollectionId === c.id}
                      onClick={() => handleSelectCollection(c.id)}
                      sx={{ borderRadius: 1, mb: 1, '&.Mui-selected': { bgcolor: 'primary.light', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.light' } } }}
                    >
                      <Box sx={{ display: 'flex', flexDirection: 'column', mr: 1 }}>
                        <IconButton
                          size="small"
                          disabled={idx === 0}
                          onClick={(e) => { e.stopPropagation(); handleMoveCollection(idx, 'up'); }}
                          sx={{ p: 0.2, color: selectedCollectionId === c.id ? 'inherit' : 'action.active' }}
                        >
                          <ArrowUpward sx={{ fontSize: 16 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          disabled={idx === collections.length - 1}
                          onClick={(e) => { e.stopPropagation(); handleMoveCollection(idx, 'down'); }}
                          sx={{ p: 0.2, color: selectedCollectionId === c.id ? 'inherit' : 'action.active' }}
                        >
                          <ArrowDownward sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Box>
                      <ListItemText
                        primary={c.title}
                        secondary={`Sort: ${c.sortOrder} | ${c.showOnHomepage ? 'Home' : 'Hidden'}`}
                        primaryTypographyProps={{ fontWeight: selectedCollectionId === c.id ? 700 : 500 }}
                        secondaryTypographyProps={{ sx: { color: selectedCollectionId === c.id ? 'primary.contrastText' : 'text.secondary', opacity: 0.8 } }}
                      />
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCollectionFormData({ ...c });
                          const catIds = (c.targetCategoryIds || '').split(',').filter(Boolean).map(Number);
                          const prodIds = (c.targetProductIds || '').split(',').filter(Boolean).map(Number);
                          setSelectedTargetCategories(allCategories.filter(cat => catIds.includes(cat.id)));
                          setSelectedTargetProducts(collectionProducts.filter(p => prodIds.includes(p.id)));
                          setOpenCollectionDialog(true);
                        }}
                        sx={{ color: selectedCollectionId === c.id ? 'inherit' : 'action.active' }}
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget({ type: 'collection', id: c.id, label: c.title });
                        }}
                        sx={{ color: selectedCollectionId === c.id ? 'inherit' : 'error.main' }}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </ListItemButton>
                  ))}
                  {collections.length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                      No collections created.
                    </Typography>
                  )}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={9} sx={{ display: 'flex', flexDirection: 'column' }}>
            {selectedCollectionId ? (
              <Card sx={{ flex: 1, borderRadius: 1, display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                    Manage Products: {collections.find(c => c.id === selectedCollectionId)?.title}
                  </Typography>
                  
                  {/* Category Drill-Down & Search */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Filter by Category:</Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                      <Chip
                        label="All Categories"
                        color={selectedL1Category === null ? 'primary' : 'default'}
                        onClick={() => setSelectedL1Category(null)}
                        clickable
                      />
                      {allCategories.filter(c => !c.parentId).map(l1 => (
                        <Chip
                          key={l1.id}
                          label={l1.categoryName || l1.name}
                          color={selectedL1Category === l1.id ? 'primary' : 'default'}
                          onClick={() => setSelectedL1Category(selectedL1Category === l1.id ? null : l1.id)}
                          clickable
                        />
                      ))}
                    </Box>

                    <Autocomplete
                      freeSolo
                      options={searchResults}
                      getOptionLabel={(option) => typeof option === 'string' ? option : `${option.productName} (₹${option.sellingPrice})`}
                      onInputChange={(e, val) => handleProductSearchInput(val)}
                      onChange={(e, val) => {
                        if (val && typeof val !== 'string') {
                          handleAddSingleProduct(val.id);
                        }
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          fullWidth
                          size="small"
                          label="Search Products by Name, SKU to Add..."
                          placeholder="Type at least 2 characters..."
                          InputProps={{
                            ...params.InputProps,
                            startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />
                          }}
                        />
                      )}
                      renderOption={(props, option) => (
                        <li {...props} key={option.id}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.5 }}>
                            <Avatar src={getFullAssetUrl(option.primaryImageUrl)} variant="rounded" sx={{ width: 36, height: 36 }} />
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>{option.productName}</Typography>
                              <Typography variant="caption" color="text.secondary">SKU: {option.sku} | ₹{option.sellingPrice}</Typography>
                            </Box>
                          </Box>
                        </li>
                      )}
                    />
                  </Box>

                  {/* Assigned Products Table */}
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    Assigned Products ({collectionProducts.length}):
                  </Typography>
                  <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, flex: 1, maxHeight: 420 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Price</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Sort Order</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {collectionProducts.map((p) => (
                          <TableRow key={p.productId || p.id} hover>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Avatar src={getFullAssetUrl(p.primaryImageUrl)} variant="rounded" sx={{ width: 40, height: 40 }} />
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{p.productName}</Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell>{p.sku}</TableCell>
                            <TableCell>₹{p.sellingPrice}</TableCell>
                            <TableCell>{p.sortOrder}</TableCell>
                            <TableCell align="right">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => setDeleteTarget({ type: 'collectionProduct', id: p.productId || p.id, label: p.productName })}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                        {collectionProducts.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={5} sx={{ textAlign: 'center', py: 3, color: 'text.secondary' }}>
                              No products assigned to this collection yet. Search above to add!
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            ) : (
              <Box sx={{ p: 5, textAlign: 'center', opacity: 0.5, border: '2px dashed', borderColor: 'divider', borderRadius: 1, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Typography variant="body1">Select or create a collection on the left to manage its products.</Typography>
              </Box>
            )}
          </Grid>
        </Grid>
      )}

      {/* ── TAB 4: FEATURED CATEGORIES ── */}
      {tabValue === 4 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={5}>
            <Card sx={{ borderRadius: 1 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Categories Hierarchy</Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                  <Chip
                    label="All Roots"
                    color={fcDrillL1 === null ? 'primary' : 'default'}
                    onClick={() => setFcDrillL1(null)}
                    clickable
                  />
                  {allCategories.filter(c => !c.parentId).map(root => (
                    <Chip
                      key={root.id}
                      label={root.categoryName || root.name}
                      color={fcDrillL1 === root.id ? 'primary' : 'default'}
                      onClick={() => setFcDrillL1(fcDrillL1 === root.id ? null : root.id)}
                      clickable
                    />
                  ))}
                </Box>
                <List sx={{ maxHeight: 400, overflowY: 'auto' }}>
                  {allCategories
                    .filter(c => fcDrillL1 ? c.parentId === fcDrillL1 || c.id === fcDrillL1 : true)
                    .map(cat => {
                      const isFeatured = featuredCategories.some(fc => fc.categoryId === cat.id);
                      return (
                        <ListItem
                          key={cat.id}
                          secondaryAction={
                            <Button
                              size="small"
                              variant={isFeatured ? 'outlined' : 'contained'}
                              color={isFeatured ? 'secondary' : 'primary'}
                              disabled={isFeatured}
                              onClick={() => addFeaturedCategory(cat.id)}
                            >
                              {isFeatured ? 'Featured' : 'Add'}
                            </Button>
                          }
                        >
                          <ListItemText
                            primary={cat.categoryName || cat.name}
                            secondary={cat.parentId ? `Sub-category (Parent: ${cat.parentId})` : 'Root Category'}
                          />
                        </ListItem>
                      );
                    })}
                </List>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={7}>
            <Card sx={{ borderRadius: 1 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Featured Categories on Homepage</Typography>
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Category Name</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Sort Order</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {featuredCategories.map((fc) => (
                        <TableRow key={fc.id || fc.categoryId} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{fc.categoryName}</TableCell>
                          <TableCell>{fc.sortOrder}</TableCell>
                          <TableCell align="right">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => setDeleteTarget({ type: 'featuredCat', id: fc.id || fc.categoryId, label: fc.categoryName })}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                      {featuredCategories.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={3} sx={{ textAlign: 'center', py: 3, color: 'text.secondary' }}>
                            No categories marked as featured. Add from the left list.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* ── TAB 5: SECTIONS & LAYOUT ── */}
      {tabValue === 5 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="info" sx={{ mb: 1, borderRadius: 1 }}>
            Manage the sequence of all sections on your storefront homepage. Use <strong>Move Up (▲)</strong> and <strong>Move Down (▼)</strong> to effortlessly switch the order of any section, or toggle visibility on/off.
          </Alert>
          {sections.map((section, idx) => (
            <Card key={section.sectionType} sx={{ borderLeft: `5px solid ${section.isEnabled ? '#10b981' : '#cbd5e1'}`, borderRadius: 1, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  {/* Move Up / Move Down buttons */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <IconButton
                      size="small"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, 'up')}
                      sx={{ p: 0.4 }}
                    >
                      <ArrowUpward fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      disabled={idx === sections.length - 1}
                      onClick={() => handleMoveSection(idx, 'down')}
                      sx={{ p: 0.4 }}
                    >
                      <ArrowDownward fontSize="small" />
                    </IconButton>
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 200 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>{section.title || section.sectionType}</Typography>
                      <Chip label={`Key: ${section.sectionType}`} size="small" variant="outlined" sx={{ fontSize: '0.7rem', height: 20 }} />
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      Display Position (Sort Order): <strong>{section.sortOrder}</strong> {section.subtitle ? `| ${section.subtitle}` : ''}
                    </Typography>
                  </Box>

                  <Chip
                    label={section.isEnabled ? 'Visible on Homepage' : 'Hidden'}
                    size="small"
                    color={section.isEnabled ? 'success' : 'default'}
                    variant={section.isEnabled ? 'filled' : 'outlined'}
                  />

                  <Switch
                    checked={section.isEnabled}
                    onChange={() => handleToggle(section)}
                    color="primary"
                    size="small"
                  />

                  <Tooltip title="Edit Title & Sort Order">
                    <IconButton onClick={() => openEdit(section)} size="small" color="primary" sx={{ border: '1px solid', borderColor: 'primary.light' }}>
                      <Edit fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {/* ── DIALOG: ADD/EDIT HERO BANNER ── */}
      <Dialog open={openBannerDialog} onClose={() => setOpenBannerDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {bannerFormData.id ? '✏️ Edit Hero Banner' : '➕ Add Hero Banner'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 3 }}>
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Banner Type</InputLabel>
                <Select
                  value={bannerFormData.bannerType || 'Hero'}
                  label="Banner Type"
                  onChange={e => setBannerFormData({ ...bannerFormData, bannerType: e.target.value })}
                >
                  <MenuItem value="Hero">Hero Carousel Banner</MenuItem>
                  <MenuItem value="Homepage Banner">Homepage Banner</MenuItem>
                  <MenuItem value="Offer Banner">Offer Banner</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                size="small"
                label="Sort Order"
                type="number"
                value={bannerFormData.sortOrder || 0}
                onChange={e => setBannerFormData({ ...bannerFormData, sortOrder: parseInt(e.target.value) || 0 })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Banner Headline / Title"
                placeholder="e.g. Gabriel Shock Absorbers — OEM Precision Suspension"
                value={bannerFormData.title || ''}
                onChange={e => setBannerFormData({ ...bannerFormData, title: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Subtitle / Description"
                placeholder="e.g. Ride with 100% Genuine Auto Parts | Up to 35% Off"
                value={bannerFormData.subtitle || ''}
                onChange={e => setBannerFormData({ ...bannerFormData, subtitle: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                <Button
                  variant="outlined"
                  component="label"
                  startIcon={uploadingBannerImg ? <CircularProgress size={18} /> : <CloudUpload />}
                  disabled={uploadingBannerImg}
                >
                  {uploadingBannerImg ? 'Uploading...' : 'Upload'}
                  <input type="file" hidden accept="image/*" onChange={handleBannerImageUpload} />
                </Button>
                {bannerFormData.imageUrl && (
                  <Avatar
                    src={bannerFormData.imageUrl.startsWith('http') ? bannerFormData.imageUrl : getFullAssetUrl(bannerFormData.imageUrl)}
                    variant="rounded"
                    sx={{ width: 48, height: 36 }}
                  />
                )}
                <TextField
                  fullWidth
                  size="small"
                  label="Image URL"
                  placeholder="https://... or /uploads/..."
                  value={bannerFormData.imageUrl || ''}
                  onChange={e => setBannerFormData({ ...bannerFormData, imageUrl: e.target.value })}
                  required
                />
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                size="small"
                label="CTA Button Text"
                placeholder="e.g. Shop Gabriel Parts"
                value={bannerFormData.buttonText || ''}
                onChange={e => setBannerFormData({ ...bannerFormData, buttonText: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                size="small"
                label="CTA Button URL"
                placeholder="e.g. /shop or /shop?category=suspension"
                value={bannerFormData.buttonUrl || ''}
                onChange={e => setBannerFormData({ ...bannerFormData, buttonUrl: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControlLabel
                control={<Switch checked={bannerFormData.isActive !== false} onChange={e => setBannerFormData({ ...bannerFormData, isActive: e.target.checked })} color="primary" />}
                label="Active (Visible)"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControlLabel
                control={<Switch checked={bannerFormData.showOnHomepage !== false} onChange={e => setBannerFormData({ ...bannerFormData, showOnHomepage: e.target.checked })} color="secondary" />}
                label="Show on Homepage"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenBannerDialog(false)} variant="outlined">Cancel</Button>
          <Button variant="contained" onClick={handleSaveBanner} disabled={isSaving} startIcon={isSaving ? <CircularProgress size={16} /> : <Save />}>
            {isSaving ? 'Saving...' : 'Save Banner'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── DIALOG: ADD/EDIT TRUST PILLAR ── */}
      <Dialog open={openTrustDialog} onClose={() => setOpenTrustDialog(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {trustFormData.id ? '✏️ Edit Trust Pillar' : '➕ Add Trust Pillar'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 3 }}>
          <Grid container spacing={2.5}>
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Icon Symbol</InputLabel>
                <Select
                  value={trustFormData.icon || 'shipping'}
                  label="Icon Symbol"
                  onChange={e => setTrustFormData({ ...trustFormData, icon: e.target.value })}
                >
                  <MenuItem value="shipping">🚚 Express Shipping / Delivery Truck</MenuItem>
                  <MenuItem value="verified">🛡️ 100% Genuine OEM / Verified Shield</MenuItem>
                  <MenuItem value="security">🔒 Razorpay 256-bit Secure / Lock</MenuItem>
                  <MenuItem value="business">📋 B2B Wholesale / Bulk Inquiries</MenuItem>
                  <MenuItem value="support">🎧 24/7 Dedicated Support / Headset</MenuItem>
                  <MenuItem value="warranty">🏆 OEM Warranty Policy / Medal</MenuItem>
                  <MenuItem value="speed">⚡ Fast Dispatch / Lightning Bolt</MenuItem>
                  <MenuItem value="wrench">🔧 Precision Fitment / Tools</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Pillar Title"
                placeholder="e.g. Free Express Delivery"
                value={trustFormData.title || ''}
                onChange={e => setTrustFormData({ ...trustFormData, title: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                size="small"
                label="Description / Subtitle"
                placeholder="e.g. On all orders above ₹999 across 27,000+ pincodes"
                value={trustFormData.description || ''}
                onChange={e => setTrustFormData({ ...trustFormData, description: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Sort Order"
                type="number"
                value={trustFormData.sortOrder || 1}
                onChange={e => setTrustFormData({ ...trustFormData, sortOrder: parseInt(e.target.value) || 1 })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={<Switch checked={trustFormData.isActive !== false} onChange={e => setTrustFormData({ ...trustFormData, isActive: e.target.checked })} color="primary" />}
                label="Active"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenTrustDialog(false)} variant="outlined">Cancel</Button>
          <Button variant="contained" onClick={handleSaveTrustPillarForm} disabled={isSaving} startIcon={isSaving ? <CircularProgress size={16} /> : <Save />}>
            {isSaving ? 'Saving...' : 'Save Pillar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── DIALOG: EDIT SECTION ── */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Edit {editSection?.sectionType}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Title"
                value={formData.title || ''}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Subtitle"
                value={formData.subtitle || ''}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Sort Order"
                type="number"
                value={formData.sortOrder || 0}
                onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Content (JSON / HTML / Text)"
                value={formData.content || ''}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Background Image URL"
                value={formData.backgroundImage || ''}
                onChange={(e) => setFormData({ ...formData, backgroundImage: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenDialog(false)} variant="outlined">Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={isSaving} startIcon={isSaving ? <CircularProgress size={16} /> : <Save />}>
            {isSaving ? 'Saving...' : 'Save Section'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── DIALOG: ADD/EDIT COLLECTION ── */}
      <Dialog open={openCollectionDialog} onClose={() => setOpenCollectionDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>{collectionFormData.id ? 'Edit Collection' : 'Create Collection'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Collection Title"
                placeholder="e.g. Featured Products, Top Selling"
                value={collectionFormData.title || ''}
                onChange={(e) => setCollectionFormData({ ...collectionFormData, title: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Sort Order"
                type="number"
                value={collectionFormData.sortOrder || 0}
                onChange={(e) => setCollectionFormData({ ...collectionFormData, sortOrder: parseInt(e.target.value) || 0 })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={<Switch checked={!!collectionFormData.isActive} onChange={(e) => setCollectionFormData({ ...collectionFormData, isActive: e.target.checked })} color="primary" />}
                label="Active"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={<Switch checked={!!collectionFormData.showOnHomepage} onChange={(e) => setCollectionFormData({ ...collectionFormData, showOnHomepage: e.target.checked })} color="secondary" />}
                label="Show on Homepage"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenCollectionDialog(false)} variant="outlined">Cancel</Button>
          <Button variant="contained" onClick={handleSaveCollection} disabled={isSaving} startIcon={isSaving ? <CircularProgress size={16} /> : <Save />}>
            {isSaving ? 'Saving...' : 'Save Collection'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── DIALOG: ADD/EDIT PROMO BLOCK CARD ── */}
      <Dialog open={openPromoDialog} onClose={() => setOpenPromoDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <Box sx={{ px: 3, pt: 3, pb: 2, background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {promoFormData.id && promoBlocks.some(b => b.id === promoFormData.id) ? '✏️ Edit Promo Block Card' : '➕ Add Promo Block Card'}
          </Typography>
        </Box>
        <DialogContent dividers sx={{ p: 3 }}>
          <Grid container spacing={2.5}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Card Title *"
                value={promoFormData.title || ''}
                onChange={(e) => setPromoFormData({ ...promoFormData, title: e.target.value })}
                placeholder="e.g. Shock Absorbers | Up to 30% Off"
                required
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Subtitle / Description"
                multiline
                rows={2}
                value={promoFormData.subtitle || ''}
                onChange={(e) => setPromoFormData({ ...promoFormData, subtitle: e.target.value })}
                placeholder="e.g. Precision OEM Gabriel dampers engineered for maximum ride comfort..."
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Card Layout Format</InputLabel>
                <Select
                  value={promoFormData.type || 'single'}
                  label="Card Layout Format"
                  onChange={(e) => setPromoFormData({ ...promoFormData, type: e.target.value })}
                >
                  <MenuItem value="single">Single Main Image</MenuItem>
                  <MenuItem value="multi">2 Sub-Category Thumbnails</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={promoFormData.isActive !== false}
                    onChange={(e) => setPromoFormData({ ...promoFormData, isActive: e.target.checked })}
                    color="primary"
                  />
                }
                label="Card Enabled"
              />
            </Grid>

            {promoFormData.type === 'single' ? (
              <Grid item xs={12}>
                <Typography variant="caption" fontWeight={700} sx={{ display: 'block', mb: 1 }}>
                  Main Promo Image
                </Typography>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <Button
                    variant="outlined"
                    component="label"
                    startIcon={uploadingPromoImg ? <CircularProgress size={18} /> : <CloudUpload />}
                    disabled={uploadingPromoImg}
                    sx={{ textTransform: 'none', borderRadius: 1 }}
                  >
                    {uploadingPromoImg ? 'Uploading...' : 'Upload Image'}
                    <input type="file" hidden accept="image/*" onChange={(e) => handlePromoImageUpload(e)} />
                  </Button>
                  {promoFormData.imageUrl && (
                    <Avatar
                      src={promoFormData.imageUrl.startsWith('http') ? promoFormData.imageUrl : getFullAssetUrl(promoFormData.imageUrl)}
                      variant="rounded"
                      sx={{ width: 60, height: 45 }}
                    />
                  )}
                  <TextField
                    fullWidth
                    size="small"
                    label="Or Image URL"
                    value={promoFormData.imageUrl || ''}
                    onChange={(e) => setPromoFormData({ ...promoFormData, imageUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </Box>
              </Grid>
            ) : (
              <>
                <Grid item xs={12}>
                  <Divider sx={{ my: 1 }}><Chip label="2 Sub-Category Thumbnails" size="small" /></Divider>
                </Grid>
                {/* Sub-item 1 */}
                <Grid item xs={12} sm={6}>
                  <Paper sx={{ p: 1.5, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 1 }}>
                    <Typography variant="caption" fontWeight={800} color="#0f172a">Thumbnail 1</Typography>
                    <TextField
                      fullWidth
                      size="small"
                      label="Item Label"
                      value={promoFormData.items?.[0]?.label || ''}
                      onChange={(e) => {
                        const next = [...(promoFormData.items || [])];
                        next[0] = { ...(next[0] || {}), label: e.target.value };
                        setPromoFormData({ ...promoFormData, items: next });
                      }}
                      placeholder="e.g. 2-Wheeler Shocks"
                      sx={{ mt: 1, mb: 1.5 }}
                    />
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Button
                        variant="outlined"
                        component="label"
                        size="small"
                        startIcon={uploadingPromoImg && uploadingSubImgIndex === 0 ? <CircularProgress size={14} /> : <CloudUpload fontSize="small" />}
                        disabled={uploadingPromoImg}
                        sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                      >
                        Upload
                        <input type="file" hidden accept="image/*" onChange={(e) => handlePromoImageUpload(e, 0)} />
                      </Button>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="Image URL"
                        value={promoFormData.items?.[0]?.imageUrl || ''}
                        onChange={(e) => {
                          const next = [...(promoFormData.items || [])];
                          next[0] = { ...(next[0] || {}), imageUrl: e.target.value };
                          setPromoFormData({ ...promoFormData, items: next });
                        }}
                      />
                    </Box>
                  </Paper>
                </Grid>

                {/* Sub-item 2 */}
                <Grid item xs={12} sm={6}>
                  <Paper sx={{ p: 1.5, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 1 }}>
                    <Typography variant="caption" fontWeight={800} color="#0f172a">Thumbnail 2</Typography>
                    <TextField
                      fullWidth
                      size="small"
                      label="Item Label"
                      value={promoFormData.items?.[1]?.label || ''}
                      onChange={(e) => {
                        const next = [...(promoFormData.items || [])];
                        next[1] = { ...(next[1] || {}), label: e.target.value };
                        setPromoFormData({ ...promoFormData, items: next });
                      }}
                      placeholder="e.g. 3-Wheeler Dampers"
                      sx={{ mt: 1, mb: 1.5 }}
                    />
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Button
                        variant="outlined"
                        component="label"
                        size="small"
                        startIcon={uploadingPromoImg && uploadingSubImgIndex === 1 ? <CircularProgress size={14} /> : <CloudUpload fontSize="small" />}
                        disabled={uploadingPromoImg}
                        sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                      >
                        Upload
                        <input type="file" hidden accept="image/*" onChange={(e) => handlePromoImageUpload(e, 1)} />
                      </Button>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="Image URL"
                        value={promoFormData.items?.[1]?.imageUrl || ''}
                        onChange={(e) => {
                          const next = [...(promoFormData.items || [])];
                          next[1] = { ...(next[1] || {}), imageUrl: e.target.value };
                          setPromoFormData({ ...promoFormData, items: next });
                        }}
                      />
                    </Box>
                  </Paper>
                </Grid>
              </>
            )}

            <Grid item xs={12}>
              <Divider sx={{ my: 0.5 }}><Chip label="Bottom Action (Link or Button)" size="small" /></Divider>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Bottom Link Text"
                value={promoFormData.linkText || ''}
                onChange={(e) => setPromoFormData({ ...promoFormData, linkText: e.target.value })}
                placeholder="e.g. Explore shock absorbers"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Link URL"
                value={promoFormData.linkUrl || ''}
                onChange={(e) => setPromoFormData({ ...promoFormData, linkUrl: e.target.value })}
                placeholder="e.g. /shop?q=shock"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="CTA Button Text (Optional)"
                value={promoFormData.buttonText || ''}
                onChange={(e) => setPromoFormData({ ...promoFormData, buttonText: e.target.value })}
                placeholder="e.g. Request Custom Quote"
                helperText="If provided, renders a full-width action button instead of text link"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Button Target URL"
                value={promoFormData.buttonUrl || ''}
                onChange={(e) => setPromoFormData({ ...promoFormData, buttonUrl: e.target.value })}
                placeholder="e.g. /shop"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpenPromoDialog(false)} variant="outlined">Cancel</Button>
          <Button variant="contained" onClick={handleSavePromoBlock} disabled={isSaving} startIcon={isSaving ? <CircularProgress size={16} /> : <Save />}>
            {isSaving ? 'Saving...' : 'Save Promo Card'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── DIALOG: CONFIRM DELETE ── */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Box sx={{ width: 56, height: 56, borderRadius: '4px', bgcolor: 'error.50', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
            <Delete sx={{ color: 'error.main', fontSize: 28 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Confirm Delete</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Are you sure you want to delete <strong>{deleteTarget?.label}</strong>? This action cannot be undone.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button variant="outlined" onClick={() => setDeleteTarget(null)} sx={{ borderRadius: 1, minWidth: 100 }}>Cancel</Button>
            <Button
              variant="contained"
              color="error"
              disabled={isSaving}
              startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Delete />}
              sx={{ borderRadius: 1, minWidth: 100 }}
              onClick={() => {
                if (deleteTarget?.type === 'collection') handleDeleteCollection(deleteTarget.id);
                else if (deleteTarget?.type === 'featuredCat') removeFeaturedCategory(deleteTarget.id);
                else if (deleteTarget?.type === 'collectionProduct') removeCollectionProduct(deleteTarget.id);
                else if (deleteTarget?.type === 'banner') handleDeleteBanner(deleteTarget.id);
                else if (deleteTarget?.type === 'trustPillar') handleDeleteTrustPillar(deleteTarget.id);
                else if (deleteTarget?.type === 'promoBlock') handleDeletePromoBlock(deleteTarget.id);
              }}
            >
              {isSaving ? 'Deleting...' : 'Delete'}
            </Button>
          </Box>
        </Box>
      </Dialog>
    </Box>
    </>
  );
}

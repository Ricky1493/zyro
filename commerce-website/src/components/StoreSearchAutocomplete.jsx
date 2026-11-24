import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, InputBase, IconButton, Typography, Chip, Paper,
  CircularProgress, Divider, ClickAwayListener, Button, alpha
} from '@mui/material';
import {
  Search, Close, History, TrendingUp, Category,
  ArrowForward, CheckCircle
} from '@mui/icons-material';
import { publicService, getFullAssetUrl } from '../services/api';
import { useCustomerAuth } from '../contexts/CustomerAuthContext';

const DEFAULT_POPULAR_SEARCHES = [
  'Shock Absorbers',
  'Brake Pads',
  'Monoshock',
  'Front Fork',
  'Damper Assembly',
  'Disc Kits'
];

export default function StoreSearchAutocomplete({
  searchCategory = 'all',
  primaryColor = '#1976d2',
  companyId = 1,
  onSearchSubmit = null
}) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const { customer } = useCustomerAuth() || {};

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [popularSearches, setPopularSearches] = useState(DEFAULT_POPULAR_SEARCHES);

  // Recent searches: memory/localStorage for guests, database for logged-in customers
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem('store_recent_searches');
      return saved ? JSON.parse(saved) : ['Shock Absorbers', 'Brake Pads'];
    } catch {
      return ['Shock Absorbers', 'Brake Pads'];
    }
  });

  // Load Admin-configured trending searches
  useEffect(() => {
    let active = true;
    publicService.getTrendingSearches(companyId)
      .then(res => {
        if (active && res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
          setPopularSearches(res.data.data);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [companyId]);

  // Load recent searches from DB if customer is logged in; else load from memory cache
  useEffect(() => {
    let active = true;
    if (customer?.id) {
      publicService.getCustomerRecentSearches(companyId, customer.id)
        .then(res => {
          if (active && res.data?.data && Array.isArray(res.data.data)) {
            setRecentSearches(res.data.data);
          }
        })
        .catch(() => {});
    } else {
      // Guest visitor: read from memory cache / localStorage
      try {
        const saved = localStorage.getItem('store_recent_searches');
        if (saved) setRecentSearches(JSON.parse(saved));
      } catch {}
    }
    return () => { active = false; };
  }, [customer?.id, companyId]);

  const saveRecentSearch = (term) => {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    setRecentSearches(prev => {
      const updated = [clean, ...prev.filter(item => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      if (!customer?.id) {
        // Guest: save in memory cache / localStorage
        try {
          localStorage.setItem('store_recent_searches', JSON.stringify(updated));
        } catch {}
      }
      return updated;
    });

    // Logged-in customer: persist in database
    if (customer?.id) {
      publicService.saveCustomerRecentSearch(companyId, customer.id, clean).catch(() => {});
    }
  };

  const clearRecentSearches = (e) => {
    e.stopPropagation();
    setRecentSearches([]);
    if (customer?.id) {
      // Logged in: clear from database
      publicService.clearCustomerRecentSearches(companyId, customer.id).catch(() => {});
    } else {
      // Guest: clear memory cache / localStorage
      try {
        localStorage.removeItem('store_recent_searches');
      } catch {}
    }
  };

  // Debounced search effect
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setProducts([]);
      setTotalCount(0);
      setLoading(false);
      setHighlightedIndex(-1);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const params = {
          companyId,
          search: trimmed,
          pageSize: 6
        };
        if (searchCategory && searchCategory !== 'all') {
          params.nodeIds = searchCategory;
        }

        const res = await publicService.searchProducts(params);
        const data = res.data?.data || res.data;
        const items = data?.items || data?.Items || [];
        const count = data?.totalCount || data?.TotalCount || items.length;

        setProducts(items);
        setTotalCount(count);
      } catch (err) {
        console.warn('Search autocomplete error:', err);
        setProducts([]);
      } finally {
        setLoading(false);
        setHighlightedIndex(-1);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [query, searchCategory, companyId]);

  // Navigate to shop with search query
  const executeSearch = (searchTerm) => {
    const finalQuery = (searchTerm !== undefined ? searchTerm : query).trim();
    if (finalQuery) {
      saveRecentSearch(finalQuery);
    }
    setIsOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(finalQuery);
    } else {
      const params = new URLSearchParams();
      if (finalQuery) params.append('q', finalQuery);
      if (searchCategory !== 'all') params.append('node', searchCategory);
      navigate(`/shop?${params.toString()}`);
    }
  };

  // Click on a product result
  const handleProductSelect = (product) => {
    saveRecentSearch(product.productName);
    setIsOpen(false);
    const target = product.slug || product.Slug || product.id || product.Id;
    navigate(`/product/${target}`);
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev < products.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : products.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && products[highlightedIndex]) {
        handleProductSelect(products[highlightedIndex]);
      } else {
        executeSearch();
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  // Highlight matching text helper
  const highlightMatch = (text, match) => {
    if (!text || !match) return text;
    const parts = text.split(new RegExp(`(${match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === match.toLowerCase() ? (
            <strong key={i} style={{ color: primaryColor, fontWeight: 800 }}>
              {part}
            </strong>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  const showRecentOrPopular = query.trim().length < 2;

  return (
    <ClickAwayListener onClickAway={() => setIsOpen(false)}>
      <Box sx={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
        {/* Search Input Bar */}
        <InputBase
          inputRef={inputRef}
          placeholder="Search Gabriel shock absorbers, disc brake pads, suspension forks..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          sx={{
            flex: 1,
            px: 2,
            py: 0.2,
            color: '#111827',
            fontSize: '0.92rem',
            fontWeight: 500
          }}
        />

        {/* Clear query button or micro-spinner */}
        {loading ? (
          <CircularProgress size={18} sx={{ color: primaryColor, mr: 1 }} />
        ) : query ? (
          <IconButton
            size="small"
            onClick={() => {
              setQuery('');
              setProducts([]);
              inputRef.current?.focus();
            }}
            sx={{ mr: 0.5, color: '#94a3b8', '&:hover': { color: '#475569' } }}
          >
            <Close sx={{ fontSize: 18 }} />
          </IconButton>
        ) : null}

        {/* Search Submit Button */}
        <IconButton
          type="button"
          onClick={() => executeSearch()}
          sx={{
            bgcolor: primaryColor,
            borderRadius: 0,
            px: 2.2,
            py: 1.1,
            color: '#ffffff',
            transition: 'background-color 0.2s',
            '&:hover': {
              bgcolor: primaryColor,
              filter: 'brightness(0.92)'
            }
          }}
        >
          <Search />
        </IconButton>

        {/* ── Autocomplete Dropdown Popup ── */}
        {isOpen && (
          <Paper
            elevation={8}
            sx={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              right: 0,
              zIndex: 1300,
              maxHeight: 460,
              overflowY: 'auto',
              borderRadius: 2.5,
              bgcolor: '#ffffff',
              border: '1px solid #e2e8f0',
              boxShadow: '0 20px 45px -10px rgba(15, 23, 42, 0.22), 0 8px 16px -4px rgba(15, 23, 42, 0.08)',
              overflow: 'hidden'
            }}
          >
            {/* Case A: Query < 2 chars (Show Recent Searches + Trending Keywords) */}
            {showRecentOrPopular && (
              <Box sx={{ p: 2 }}>
                {recentSearches.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: 0.5, letterSpacing: 0.5 }}>
                        <History sx={{ fontSize: 15 }} /> RECENT SEARCHES
                      </Typography>
                      <Typography
                        variant="caption"
                        onClick={clearRecentSearches}
                        sx={{ color: '#94a3b8', cursor: 'pointer', '&:hover': { color: '#ef4444' } }}
                      >
                        Clear
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                      {recentSearches.map((term, i) => (
                        <Chip
                          key={i}
                          label={term}
                          size="small"
                          onClick={() => {
                            setQuery(term);
                            executeSearch(term);
                          }}
                          sx={{
                            bgcolor: '#f1f5f9',
                            color: '#1e293b',
                            fontWeight: 600,
                            borderRadius: 1.5,
                            '&:hover': { bgcolor: alpha(primaryColor, 0.12), color: primaryColor }
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: 0.5, mb: 1, letterSpacing: 0.5 }}>
                    <TrendingUp sx={{ fontSize: 15 }} /> POPULAR SEARCHES
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                    {popularSearches.map((item, i) => (
                      <Chip
                        key={i}
                        icon={<Search sx={{ fontSize: '13px !important' }} />}
                        label={item}
                        size="small"
                        onClick={() => {
                          setQuery(item);
                          executeSearch(item);
                        }}
                        sx={{
                          bgcolor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          color: '#334155',
                          fontWeight: 500,
                          borderRadius: 1.5,
                          '&:hover': { borderColor: primaryColor, color: primaryColor }
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              </Box>
            )}

            {/* Case B: Query >= 2 chars, Searching */}
            {!showRecentOrPopular && loading && products.length === 0 && (
              <Box sx={{ p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                <CircularProgress size={24} sx={{ color: primaryColor }} />
                <Typography variant="body2" color="text.secondary">
                  Searching catalog for "{query}"...
                </Typography>
              </Box>
            )}

            {/* Case C: Query >= 2 chars, Results Returned */}
            {!showRecentOrPopular && products.length > 0 && (
              <Box>
                {/* Category Scope Header */}
                <Box
                  onClick={() => executeSearch()}
                  sx={{
                    px: 2,
                    py: 1.2,
                    bgcolor: alpha(primaryColor, 0.05),
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: alpha(primaryColor, 0.1) }
                  }}
                >
                  <Typography variant="body2" sx={{ color: '#0f172a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Search sx={{ fontSize: 18, color: primaryColor }} />
                    Search for "{query}" in {searchCategory !== 'all' ? 'selected category' : 'All Categories'}
                  </Typography>
                  <ArrowForward sx={{ fontSize: 16, color: primaryColor }} />
                </Box>

                {/* Product Suggestions List */}
                <Box sx={{ py: 0.5 }}>
                  {products.map((product, idx) => {
                    const isSelected = highlightedIndex === idx;
                    const imageUrl = product.primaryImageUrl 
                      ? (product.primaryImageUrl.startsWith('http') ? product.primaryImageUrl : getFullAssetUrl(product.primaryImageUrl))
                      : null;

                    return (
                      <Box
                        key={product.id || idx}
                        onClick={() => handleProductSelect(product)}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.5,
                          px: 2,
                          py: 1.2,
                          cursor: 'pointer',
                          bgcolor: isSelected ? alpha(primaryColor, 0.08) : 'transparent',
                          borderLeft: isSelected ? `3px solid ${primaryColor}` : '3px solid transparent',
                          transition: 'background-color 0.15s',
                          '&:hover': { bgcolor: alpha(primaryColor, 0.08) }
                        }}
                      >
                        {/* Thumbnail */}
                        <Box
                          sx={{
                            width: 44,
                            height: 44,
                            borderRadius: 1.5,
                            bgcolor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            flexShrink: 0
                          }}
                        >
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={product.productName}
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            />
                          ) : (
                            <Search sx={{ color: '#94a3b8', fontSize: 20 }} />
                          )}
                        </Box>

                        {/* Product Meta */}
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 600,
                              color: '#1e293b',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {highlightMatch(product.productName, query)}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.2 }}>
                            {product.sku && (
                              <Typography variant="caption" sx={{ color: '#64748b', bgcolor: '#f1f5f9', px: 0.8, py: 0.1, borderRadius: 1, fontWeight: 600, fontSize: '0.68rem' }}>
                                SKU: {product.sku}
                              </Typography>
                            )}
                            {product.categories && (
                              <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem' }}>
                                {product.categories}
                              </Typography>
                            )}
                          </Box>
                        </Box>

                        {/* Price & Status */}
                        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                          <Typography variant="body2" fontWeight={800} color="#0f172a">
                            ₹{Number(product.sellingPrice || 0).toLocaleString('en-IN')}
                          </Typography>
                          {product.mrp > product.sellingPrice && (
                            <Typography variant="caption" sx={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.7rem' }}>
                              ₹{Number(product.mrp).toLocaleString('en-IN')}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>

                {/* Footer Action */}
                <Divider />
                <Box
                  onClick={() => executeSearch()}
                  sx={{
                    p: 1.5,
                    bgcolor: '#f8fafc',
                    textAlign: 'center',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    '&:hover': { bgcolor: '#f1f5f9' }
                  }}
                >
                  <Typography variant="body2" fontWeight={700} color={primaryColor}>
                    See all {totalCount > 0 ? `${totalCount} results` : 'results'} for "{query}" →
                  </Typography>
                </Box>
              </Box>
            )}

            {/* Case D: Query >= 2 chars, 0 results */}
            {!showRecentOrPopular && !loading && products.length === 0 && (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="body2" fontWeight={600} color="#334155" gutterBottom>
                  No matching parts found for "{query}"
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                  Try checking your spelling or searching for shock absorbers, brake pads, or forks.
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => executeSearch()}
                  sx={{ textTransform: 'none', borderColor: primaryColor, color: primaryColor }}
                >
                  Browse all parts in catalog
                </Button>
              </Box>
            )}
          </Paper>
        )}
      </Box>
    </ClickAwayListener>
  );
}

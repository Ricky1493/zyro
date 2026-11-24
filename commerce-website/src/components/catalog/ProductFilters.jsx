import React, { useMemo } from 'react';
import {
  Box, Typography, alpha, Slider, Button, Divider, Chip
} from '@mui/material';
import { ChevronRight, Filter, X } from 'lucide-react';

/**
 * Dynamic N-Level Filter Engine
 * Supports: Category → Subcategory → Sub2 → Make → Model
 * Shows only the active path levels, cascading drill-down.
 * Also includes a price range slider.
 */
const ProductFilters = ({
  filterData,
  selectedNodes,
  onToggleNode,
  onClearNode,    // optional: clears a node + descendants
  priceRange,
  onPriceChange,
  maxPossiblePrice = 10000,
}) => {
  // Fallback: if onClearNode not provided, use onToggleNode to deselect
  const handleClearNode = onClearNode || onToggleNode;
  const { levels = [], nodes = [] } = filterData;

  // Build ordered level list by sortOrder
  const orderedLevels = useMemo(() => [...levels].sort((a, b) => a.sortOrder - b.sortOrder), [levels]);

  // Get nodes for a given levelId filtered by parentId (if given)
  const getNodes = (levelId, parentId) => {
    return nodes.filter(n => n.levelId === levelId && n.parentId === (parentId ?? null));
  };

  // Find the selected node for a given level (first match)
  const getSelectedForLevel = (levelId) => {
    return nodes.find(n => n.levelId === levelId && selectedNodes.includes(n.id));
  };

  // Build cascaded path: for each level show children of selected parent
  const buildLevelPanels = () => {
    const panels = [];
    let parentId = null;

    for (const level of orderedLevels) {
      const levelNodes = getNodes(level.id, parentId);
      if (levelNodes.length === 0) break;

      const selectedNode = levelNodes.find(n => selectedNodes.includes(n.id));

      panels.push({
        level,
        nodes: levelNodes,
        selectedNode,
      });

      if (selectedNode) {
        parentId = selectedNode.id;
      } else {
        break; // stop here if nothing selected at this level
      }
    }

    // Add next level (to let user drill deeper)
    if (panels.length > 0 && panels[panels.length - 1].selectedNode) {
      const lastSelected = panels[panels.length - 1].selectedNode;
      const nextLevelIdx = orderedLevels.findIndex(l => l.id === panels[panels.length - 1].level.id) + 1;
      if (nextLevelIdx < orderedLevels.length) {
        const nextLevel = orderedLevels[nextLevelIdx];
        const nextNodes = getNodes(nextLevel.id, lastSelected.id);
        if (nextNodes.length > 0) {
          panels.push({ level: nextLevel, nodes: nextNodes, selectedNode: null });
        }
      }
    } else if (panels.length === 0 && orderedLevels.length > 0) {
      // First level (no selection yet)
      const firstLevel = orderedLevels[0];
      const firstNodes = getNodes(firstLevel.id, null);
      if (firstNodes.length > 0) {
        panels.push({ level: firstLevel, nodes: firstNodes, selectedNode: null });
      }
    }

    return panels;
  };

  const panels = buildLevelPanels();
  const hasActiveFilter = selectedNodes.length > 0;

  // Active path chips
  const activePath = selectedNodes
    .map(id => nodes.find(n => n.id === id))
    .filter(Boolean)
    .sort((a, b) => {
      const la = orderedLevels.findIndex(l => l.id === a.levelId);
      const lb = orderedLevels.findIndex(l => l.id === b.levelId);
      return la - lb;
    });

  return (
    <Box sx={{ width: '100%' }}>
      {/* Header */}
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
        <Box display="flex" alignItems="center" gap={1}>
          <Filter size={18} color="#6366f1" />
          <Typography variant="h6" fontWeight={800} color="#111827">Filters</Typography>
        </Box>
        {hasActiveFilter && (
          <Button
            size="small"
            startIcon={<X size={14} />}
            onClick={() => { selectedNodes.forEach(id => handleClearNode(id)); }}
            sx={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: 700, '&:hover': { bgcolor: alpha('#ef4444', 0.06) } }}
          >
            Clear All
          </Button>
        )}
      </Box>

      {/* Active path breadcrumb chips */}
      {activePath.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 2, p: 1.5, bgcolor: alpha('#6366f1', 0.05), borderRadius: 2 }}>
          {activePath.map((node, idx) => (
            <React.Fragment key={node.id}>
              <Chip
                label={node.nodeName}
                size="small"
                onDelete={() => {
                  // Remove this node and all nodes below it in the tree
                  const levelIdx = orderedLevels.findIndex(l => l.id === node.levelId);
                  const toRemove = selectedNodes.filter(id => {
                    const n = nodes.find(nn => nn.id === id);
                    if (!n) return false;
                    const nLevelIdx = orderedLevels.findIndex(l => l.id === n.levelId);
                    return nLevelIdx >= levelIdx;
                  });
                  toRemove.forEach(id => handleClearNode(id));
                }}
                sx={{
                  bgcolor: 'white',
                  border: '1px solid',
                  borderColor: alpha('#6366f1', 0.4),
                  color: '#6366f1',
                  fontWeight: 700,
                  fontSize: '0.7rem',
                }}
              />
              {idx < activePath.length - 1 && <ChevronRight size={14} color="#9ca3af" style={{ alignSelf: 'center' }} />}
            </React.Fragment>
          ))}
        </Box>
      )}

      {/* Hierarchical filter panels */}
      {panels.map(({ level, nodes: levelNodes, selectedNode }) => (
        <Box key={level.id} sx={{ mb: 2 }}>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              color: '#6b7280',
              display: 'block',
              mb: 1,
              px: 0.5,
            }}
          >
            {level.levelName}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {levelNodes.map(node => {
              const isSelected = selectedNodes.includes(node.id);
              return (
                <Box
                  key={node.id}
                  onClick={() => onToggleNode(node.id)}
                  sx={{
                    px: 2,
                    py: 1,
                    borderRadius: 2,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    bgcolor: isSelected ? alpha('#6366f1', 0.08) : 'transparent',
                    border: '1px solid',
                    borderColor: isSelected ? alpha('#6366f1', 0.3) : 'transparent',
                    color: isSelected ? '#6366f1' : '#374151',
                    fontWeight: isSelected ? 700 : 400,
                    transition: 'all 0.15s',
                    '&:hover': {
                      bgcolor: isSelected ? alpha('#6366f1', 0.1) : alpha('#f3f4f6', 0.8),
                    },
                  }}
                >
                  <Typography variant="body2" fontWeight={isSelected ? 700 : 500} color="inherit">
                    {node.nodeName}
                  </Typography>
                  {isSelected && <X size={14} />}
                </Box>
              );
            })}
          </Box>
          <Divider sx={{ mt: 2 }} />
        </Box>
      ))}

      {/* Price Range Slider */}
      {priceRange && onPriceChange && (
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: '#6b7280', display: 'block', mb: 2 }}>
            Price Range
          </Typography>
          <Box sx={{ px: 1 }}>
            <Slider
              value={priceRange}
              onChange={(_, v) => onPriceChange(v)}
              min={0}
              max={maxPossiblePrice}
              step={Math.max(1, Math.round(maxPossiblePrice / 100))}
              valueLabelDisplay="auto"
              valueLabelFormat={v => `₹${v.toLocaleString('en-IN')}`}
              sx={{
                color: '#6366f1',
                '& .MuiSlider-thumb': {
                  width: 16,
                  height: 16,
                  '&:hover': { boxShadow: `0 0 0 8px ${alpha('#6366f1', 0.16)}` },
                },
                '& .MuiSlider-track': { height: 4, borderRadius: 2 },
                '& .MuiSlider-rail': { height: 4, borderRadius: 2, bgcolor: alpha('#6366f1', 0.15) },
              }}
            />
            <Box display="flex" justifyContent="space-between" mt={0.5}>
              <Typography variant="caption" fontWeight={700} color="#6366f1">₹{priceRange[0].toLocaleString('en-IN')}</Typography>
              <Typography variant="caption" fontWeight={700} color="#6366f1">₹{priceRange[1].toLocaleString('en-IN')}</Typography>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default ProductFilters;

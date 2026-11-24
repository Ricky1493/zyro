import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, IconButton, Collapse, Button,
  Chip, alpha
} from '@mui/material';
import {
  ChevronRight, ExpandMore, Clear, FolderOpenOutlined,
  CheckCircle, RadioButtonUnchecked
} from '@mui/icons-material';

export default function HierarchyFilterTree({
  levels = [],
  nodes = [],
  selectedNodeId = 'all',
  onSelectNode
}) {
  // Map levelId -> levelName
  const levelMap = useMemo(() => {
    const map = {};
    levels.forEach(l => { map[l.id] = l.levelName; });
    return map;
  }, [levels]);

  // Build parent-child tree
  const tree = useMemo(() => {
    const build = (parentId = null) => {
      return nodes
        .filter(n => (parentId === null ? !n.parentId : n.parentId === parentId))
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
        .map(n => ({
          ...n,
          children: build(n.id)
        }));
    };
    return build(null);
  }, [nodes]);

  // Find all ancestor IDs for a node
  const getAncestorIds = (targetId) => {
    const set = new Set();
    let current = nodes.find(n => String(n.id) === String(targetId));
    while (current && current.parentId) {
      set.add(current.parentId);
      current = nodes.find(n => n.id === current.parentId);
    }
    return set;
  };

  // State for expanded parent nodes
  const [expanded, setExpanded] = useState(() => {
    // By default expand root parents
    const roots = new Set();
    nodes.filter(n => !n.parentId).forEach(n => roots.add(n.id));
    return roots;
  });

  // Auto-expand ancestors when selectedNodeId changes
  useEffect(() => {
    if (selectedNodeId && selectedNodeId !== 'all') {
      const ancestors = getAncestorIds(selectedNodeId);
      setExpanded(prev => {
        const next = new Set(prev);
        ancestors.forEach(id => next.add(id));
        return next;
      });
    }
  }, [selectedNodeId, nodes]);

  const toggleExpand = (id, e) => {
    if (e) e.stopPropagation();
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Find active node path for breadcrumbs
  const activePath = useMemo(() => {
    if (!selectedNodeId || selectedNodeId === 'all') return [];
    const path = [];
    let current = nodes.find(n => String(n.id) === String(selectedNodeId));
    while (current) {
      path.unshift(current);
      current = nodes.find(n => n.id === current.parentId);
    }
    return path;
  }, [selectedNodeId, nodes]);

  // Render a single node row recursively
  const renderNode = (node, depth = 0) => {
    const isSelected = String(node.id) === String(selectedNodeId);
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expanded.has(node.id);
    const levelLabel = levelMap[node.levelId] || '';

    return (
      <Box key={node.id} sx={{ mb: 0.3 }}>
        <Box
          onClick={() => onSelectNode(String(node.id))}
          sx={{
            display: 'flex',
            alignItems: 'center',
            py: 0.5,
            px: 1,
            borderRadius: 1.5,
            cursor: 'pointer',
            bgcolor: isSelected ? alpha('#0284c7', 0.12) : 'transparent',
            border: isSelected ? '1px solid #0284c7' : '1px solid transparent',
            color: isSelected ? '#0369a1' : '#334155',
            transition: 'all 0.15s ease',
            '&:hover': {
              bgcolor: isSelected ? alpha('#0284c7', 0.18) : alpha('#0284c7', 0.05)
            }
          }}
        >
          {/* Expand / Collapse Chevron */}
          {hasChildren ? (
            <IconButton
              size="small"
              onClick={(e) => toggleExpand(node.id, e)}
              sx={{ p: 0.2, mr: 0.5, color: isSelected ? '#0284c7' : '#64748b' }}
            >
              {isExpanded ? <ExpandMore sx={{ fontSize: 18 }} /> : <ChevronRight sx={{ fontSize: 18 }} />}
            </IconButton>
          ) : (
            <Box sx={{ width: 22, mr: 0.5 }} />
          )}

          {/* Selection Radio / Indicator */}
          <Box sx={{ mr: 1, display: 'flex', alignItems: 'center' }}>
            {isSelected ? (
              <CheckCircle sx={{ fontSize: 16, color: '#0284c7' }} />
            ) : (
              <RadioButtonUnchecked sx={{ fontSize: 16, color: '#cbd5e1' }} />
            )}
          </Box>

          {/* Node Name */}
          <Typography
            variant="body2"
            sx={{
              fontWeight: isSelected ? 800 : depth === 0 ? 700 : 500,
              fontSize: depth === 0 ? '0.88rem' : '0.82rem',
              flexGrow: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {node.nodeName}
          </Typography>

          {/* Level Badge (Category, SubCategory, Make, Model) */}
          {levelLabel && (
            <Chip
              label={levelLabel}
              size="small"
              sx={{
                height: 18,
                fontSize: '0.62rem',
                fontWeight: 600,
                bgcolor: isSelected ? '#0284c7' : '#f1f5f9',
                color: isSelected ? '#ffffff' : '#64748b',
                borderRadius: 0.8,
                ml: 0.5
              }}
            />
          )}
        </Box>

        {/* Children Sub-Tree */}
        {hasChildren && (
          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
            <Box sx={{ pl: 2, ml: 1.5, borderLeft: '1.5px dashed #cbd5e1', mt: 0.3 }}>
              {node.children.map(child => renderNode(child, depth + 1))}
            </Box>
          </Collapse>
        )}
      </Box>
    );
  };

  return (
    <Box>
      {/* ── Active Path Breadcrumbs ── */}
      {activePath.length > 0 && (
        <Box sx={{ mb: 1.5, p: 1.2, bgcolor: '#f0f9ff', borderRadius: 1.5, border: '1px solid #bae6fd' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
              Active Hierarchy Path
            </Typography>
            <IconButton size="small" onClick={() => onSelectNode('all')} sx={{ p: 0.2, color: '#0369a1' }}>
              <Clear sx={{ fontSize: 15 }} />
            </IconButton>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5 }}>
            {activePath.map((item, idx) => (
              <React.Fragment key={item.id}>
                {idx > 0 && <Typography variant="caption" sx={{ color: '#94a3b8' }}>›</Typography>}
                <Chip
                  label={item.nodeName}
                  size="small"
                  onClick={() => onSelectNode(String(item.id))}
                  sx={{
                    height: 20,
                    fontSize: '0.7rem',
                    fontWeight: idx === activePath.length - 1 ? 800 : 500,
                    bgcolor: idx === activePath.length - 1 ? '#0284c7' : '#e0f2fe',
                    color: idx === activePath.length - 1 ? '#fff' : '#0369a1',
                    cursor: 'pointer'
                  }}
                />
              </React.Fragment>
            ))}
          </Box>
        </Box>
      )}

      {/* ── All Categories Option ── */}
      <Box
        onClick={() => onSelectNode('all')}
        sx={{
          display: 'flex',
          alignItems: 'center',
          py: 0.6,
          px: 1,
          mb: 0.5,
          borderRadius: 1.5,
          cursor: 'pointer',
          bgcolor: selectedNodeId === 'all' ? alpha('#0284c7', 0.12) : 'transparent',
          border: selectedNodeId === 'all' ? '1px solid #0284c7' : '1px solid transparent',
          color: selectedNodeId === 'all' ? '#0369a1' : '#1e293b',
          transition: 'all 0.15s ease',
          '&:hover': {
            bgcolor: selectedNodeId === 'all' ? alpha('#0284c7', 0.18) : alpha('#0284c7', 0.05)
          }
        }}
      >
        <Box sx={{ mr: 1, display: 'flex', alignItems: 'center' }}>
          {selectedNodeId === 'all' ? (
            <CheckCircle sx={{ fontSize: 16, color: '#0284c7' }} />
          ) : (
            <RadioButtonUnchecked sx={{ fontSize: 16, color: '#cbd5e1' }} />
          )}
        </Box>
        <Typography variant="body2" sx={{ fontWeight: selectedNodeId === 'all' ? 800 : 600, fontSize: '0.88rem' }}>
          All Categories & Parts
        </Typography>
      </Box>

      {/* ── Hierarchy Tree Nodes ── */}
      <Box sx={{ mt: 1 }}>
        {tree.map(rootNode => renderNode(rootNode, 0))}
      </Box>
    </Box>
  );
}

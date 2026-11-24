import React, { useState, useRef, useCallback } from 'react';
import { Box, Typography, alpha, CircularProgress } from '@mui/material';
import { ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { publicService } from '../services/api';

/**
 * Dynamic Mega Menu
 * Renders a multi-column flyout that lazy-loads child nodes on hover.
 * Node tree: Category → Subcategory → Sub2 → Make → Model
 */
export default function MegaMenu({ onClose }) {
  const { config } = useSelector(s => s.company);
  const navigate = useNavigate();
  const [allNodes, setAllNodes] = useState(null);       // full flat node list from API
  const [levels, setLevels] = useState(null);           // level definitions
  const [loading, setLoading] = useState(false);
  const [activeL1, setActiveL1] = useState(null);
  const [activeL2, setActiveL2] = useState(null);
  const [activeL3, setActiveL3] = useState(null);
  const [activeL4, setActiveL4] = useState(null);
  const closeTimer = useRef(null);

  // Fetch all nodes once on first hover
  const ensureLoaded = useCallback(async () => {
    if (allNodes !== null) return;
    if (!config?.companyId) return;
    setLoading(true);
    try {
      const { data } = await publicService.getFilters(config.companyId);
      if (data.success) {
        setAllNodes(data.data.nodes);
        setLevels(data.data.levels);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [allNodes, config]);

  const rootNodes = allNodes?.filter(n => !n.parentId) || [];
  const getChildren = (parentId) => allNodes?.filter(n => n.parentId === parentId) || [];

  const handleNodeClick = (node) => {
    navigate(`/products?nodeId=${node.id}&nodeName=${encodeURIComponent(node.nodeName)}`);
    onClose();
  };

  const colStyle = {
    minWidth: 200,
    maxWidth: 240,
    borderRight: '1px solid',
    borderColor: 'divider',
    bgcolor: 'white',
    py: 1,
    overflowY: 'auto',
    maxHeight: 400,
    flexShrink: 0,
  };

  const itemStyle = (active) => ({
    px: 2.5,
    py: 1.25,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    bgcolor: active ? alpha('#6366f1', 0.08) : 'transparent',
    borderLeft: active ? '3px solid #6366f1' : '3px solid transparent',
    transition: 'all 0.15s',
    '&:hover': {
      bgcolor: alpha('#6366f1', 0.06),
    },
  });

  return (
    <Box
      onMouseEnter={() => { clearTimeout(closeTimer.current); ensureLoaded(); }}
      sx={{
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        zIndex: 1300,
        boxShadow: '0 20px 60px rgba(0,0,0,0.12)',
        border: '1px solid',
        borderTop: 'none',
        borderColor: 'divider',
        borderRadius: '0 0 12px 12px',
        bgcolor: 'white',
        overflow: 'hidden',
      }}
    >
      {/* Column header */}
      <Box sx={{ px: 3, py: 1.5, bgcolor: alpha('#6366f1', 0.04), borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="caption" fontWeight={800} color="#6366f1" sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
          Browse by Category
        </Typography>
      </Box>

      <Box display="flex">
        {/* Level 1 — Root Categories */}
        <Box sx={colStyle}>
          {loading && (
            <Box display="flex" justifyContent="center" py={4}><CircularProgress size={24} /></Box>
          )}
          {rootNodes.map(node => (
            <Box
              key={node.id}
              sx={itemStyle(activeL1?.id === node.id)}
              onMouseEnter={() => { setActiveL1(node); setActiveL2(null); setActiveL3(null); setActiveL4(null); }}
              onClick={() => handleNodeClick(node)}
            >
              <Typography variant="body2" fontWeight={activeL1?.id === node.id ? 700 : 500} color="#1f2937">
                {node.nodeName}
              </Typography>
              {getChildren(node.id).length > 0 && <ChevronRight size={14} color="#9ca3af" />}
            </Box>
          ))}
        </Box>

        {/* Level 2 */}
        {activeL1 && getChildren(activeL1.id).length > 0 && (
          <Box sx={colStyle}>
            <Box sx={{ px: 2.5, py: 1, bgcolor: alpha('#f3f4f6', 0.7), borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">{activeL1.nodeName}</Typography>
            </Box>
            {getChildren(activeL1.id).map(node => (
              <Box
                key={node.id}
                sx={itemStyle(activeL2?.id === node.id)}
                onMouseEnter={() => { setActiveL2(node); setActiveL3(null); setActiveL4(null); }}
                onClick={() => handleNodeClick(node)}
              >
                <Typography variant="body2" fontWeight={activeL2?.id === node.id ? 700 : 400} color="#374151">
                  {node.nodeName}
                </Typography>
                {getChildren(node.id).length > 0 && <ChevronRight size={14} color="#9ca3af" />}
              </Box>
            ))}
          </Box>
        )}

        {/* Level 3 */}
        {activeL2 && getChildren(activeL2.id).length > 0 && (
          <Box sx={colStyle}>
            <Box sx={{ px: 2.5, py: 1, bgcolor: alpha('#f3f4f6', 0.7), borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">{activeL2.nodeName}</Typography>
            </Box>
            {getChildren(activeL2.id).map(node => (
              <Box
                key={node.id}
                sx={itemStyle(activeL3?.id === node.id)}
                onMouseEnter={() => { setActiveL3(node); setActiveL4(null); }}
                onClick={() => handleNodeClick(node)}
              >
                <Typography variant="body2" fontWeight={activeL3?.id === node.id ? 700 : 400} color="#374151">
                  {node.nodeName}
                </Typography>
                {getChildren(node.id).length > 0 && <ChevronRight size={14} color="#9ca3af" />}
              </Box>
            ))}
          </Box>
        )}

        {/* Level 4 */}
        {activeL3 && getChildren(activeL3.id).length > 0 && (
          <Box sx={colStyle}>
            <Box sx={{ px: 2.5, py: 1, bgcolor: alpha('#f3f4f6', 0.7), borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">{activeL3.nodeName}</Typography>
            </Box>
            {getChildren(activeL3.id).map(node => (
              <Box
                key={node.id}
                sx={itemStyle(activeL4?.id === node.id)}
                onMouseEnter={() => setActiveL4(node)}
                onClick={() => handleNodeClick(node)}
              >
                <Typography variant="body2" fontWeight={400} color="#374151">
                  {node.nodeName}
                </Typography>
                {getChildren(node.id).length > 0 && <ChevronRight size={14} color="#9ca3af" />}
              </Box>
            ))}
          </Box>
        )}

        {/* Level 5 */}
        {activeL4 && getChildren(activeL4.id).length > 0 && (
          <Box sx={colStyle}>
            <Box sx={{ px: 2.5, py: 1, bgcolor: alpha('#f3f4f6', 0.7), borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">{activeL4.nodeName}</Typography>
            </Box>
            {getChildren(activeL4.id).map(node => (
              <Box
                key={node.id}
                sx={itemStyle(false)}
                onClick={() => handleNodeClick(node)}
              >
                <Typography variant="body2" fontWeight={400} color="#374151">
                  {node.nodeName}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}

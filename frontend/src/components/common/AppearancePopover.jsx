import React, { useState } from 'react';
import {
  Box, Popover, Typography, IconButton, Tooltip, Divider, Button, alpha, useTheme
} from '@mui/material';
import { Palette, Close, LightMode, DarkMode, RestartAlt } from '@mui/icons-material';
import { useAppTheme } from '../../contexts/ThemeContext';
import { BASALT_PALETTES } from '../../utils/basaltPalettes';

function SegmentedRow({ label, value, options, onChange }) {
  const theme = useTheme();
  return (
    <Box sx={{ mb: 1.5 }}>
      <Typography
        variant="caption"
        sx={{
          display: 'block',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          fontSize: '0.65rem',
          color: 'text.secondary',
          mb: 0.75,
        }}
      >
        {label}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${options.length}, 1fr)`,
          gap: 0.5,
          p: 0.4,
          borderRadius: 1.5,
          bgcolor: alpha(theme.palette.text.primary, 0.04),
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <Button
              key={opt.value}
              size="small"
              onClick={() => onChange(opt.value)}
              startIcon={opt.icon || null}
              sx={{
                minWidth: 0,
                py: 0.5,
                px: 1,
                fontSize: '0.73rem',
                fontWeight: active ? 700 : 500,
                borderRadius: 1,
                bgcolor: active ? theme.palette.background.paper : 'transparent',
                color: active ? theme.palette.text.primary : theme.palette.text.secondary,
                boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                border: active ? `1px solid ${theme.palette.divider}` : '1px solid transparent',
                '&:hover': {
                  bgcolor: active ? theme.palette.background.paper : alpha(theme.palette.text.primary, 0.04),
                },
              }}
            >
              {opt.label}
            </Button>
          );
        })}
      </Box>
    </Box>
  );
}

export default function AppearancePopover() {
  const theme = useTheme();
  const { appearance, updateAppearance, resetAppearance } = useAppTheme();
  const [anchorEl, setAnchorEl] = useState(null);

  const open = Boolean(anchorEl);
  const modeKey = appearance.mode === 'dark' ? 'dark' : 'light';

  return (
    <>
      <Tooltip title="Customize Appearance">
        <IconButton
          size="small"
          onClick={(e) => setAnchorEl(e.currentTarget)}
          sx={{
            color: open ? 'primary.main' : 'text.secondary',
            bgcolor: open ? alpha(theme.palette.primary.main, 0.1) : 'transparent',
            borderRadius: 1.5,
            p: 1,
          }}
        >
          <Palette fontSize="small" />
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              width: 310,
              p: 2,
              mt: 1,
              borderRadius: 2.5,
              border: `1px solid ${theme.palette.divider}`,
              boxShadow: '0 20px 50px rgba(0,0,0,0.16)',
              bgcolor: theme.palette.background.paper,
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Typography variant="subtitle1" fontWeight={800}>
            Appearance
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Reset defaults">
              <IconButton size="small" onClick={resetAppearance}>
                <RestartAlt fontSize="small" />
              </IconButton>
            </Tooltip>
            <IconButton size="small" onClick={() => setAnchorEl(null)}>
              <Close fontSize="small" />
            </IconButton>
          </Box>
        </Box>

        <Typography
          variant="caption"
          sx={{
            display: 'block',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            fontSize: '0.65rem',
            color: 'text.secondary',
            mb: 0.75,
          }}
        >
          Palette
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.75, mb: 2 }}>
          {Object.values(BASALT_PALETTES).map((pal) => {
            const pTokens = pal[modeKey];
            const active = appearance.palette === pal.id;
            return (
              <Box
                key={pal.id}
                onClick={() => updateAppearance({ palette: pal.id })}
                sx={{
                  cursor: 'pointer',
                  p: 0.9,
                  borderRadius: 1.5,
                  textAlign: 'center',
                  border: active
                    ? `1.5px solid ${pTokens.hue}`
                    : `1px solid ${theme.palette.divider}`,
                  bgcolor: active ? alpha(pTokens.hue, 0.08) : 'transparent',
                  transition: 'all 0.15s ease',
                  '&:hover': {
                    bgcolor: alpha(pTokens.hue, 0.06),
                  },
                }}
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    mx: 'auto',
                    mb: 0.5,
                    display: 'flex',
                    overflow: 'hidden',
                    border: `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Box sx={{ flex: 1, bgcolor: pTokens.series[0] }} />
                  <Box sx={{ flex: 1, bgcolor: pTokens.series[1] }} />
                  <Box sx={{ flex: 1, bgcolor: pTokens.series[2] }} />
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    fontSize: '0.7rem',
                    fontWeight: active ? 800 : 600,
                    color: active ? 'text.primary' : 'text.secondary',
                    lineHeight: 1.2,
                  }}
                >
                  {pal.label}
                </Typography>
              </Box>
            );
          })}
        </Box>

        <Divider sx={{ my: 1.5 }} />

        <SegmentedRow
          label="Mode"
          value={appearance.mode}
          onChange={(v) => updateAppearance({ mode: v })}
          options={[
            { value: 'light', label: 'Light', icon: <LightMode sx={{ fontSize: 14 }} /> },
            { value: 'dark', label: 'Dark', icon: <DarkMode sx={{ fontSize: 14 }} /> },
          ]}
        />

        <SegmentedRow
          label="Background"
          value={appearance.surfaces}
          onChange={(v) => updateAppearance({ surfaces: v })}
          options={[
            { value: 'tinted', label: 'Tinted' },
            { value: 'neutral', label: 'Neutral' },
            { value: 'plain', label: 'Plain' },
          ]}
        />

        <SegmentedRow
          label="Gradients"
          value={appearance.gradients}
          onChange={(v) => updateAppearance({ gradients: v })}
          options={[
            { value: 'on', label: 'On' },
            { value: 'off', label: 'Flat' },
          ]}
        />

        <SegmentedRow
          label="Menu"
          value={appearance.sidebar}
          onChange={(v) => updateAppearance({ sidebar: v })}
          options={[
            { value: 'quiet', label: 'Quiet' },
            { value: 'pop', label: 'Pop' },
            { value: 'ink', label: 'Ink' },
            { value: 'floating', label: 'Floating' },
          ]}
        />

        <SegmentedRow
          label="Header"
          value={appearance.header}
          onChange={(v) => updateAppearance({ header: v })}
          options={[
            { value: 'hairline', label: 'Hairline' },
            { value: 'floating', label: 'Floating' },
            { value: 'grouped', label: 'Grouped' },
          ]}
        />

        <SegmentedRow
          label="Header Position"
          value={appearance.sticky}
          onChange={(v) => updateAppearance({ sticky: v })}
          options={[
            { value: 'on', label: 'Stays on top' },
            { value: 'off', label: 'Scrolls away' },
          ]}
        />
      </Popover>
    </>
  );
}

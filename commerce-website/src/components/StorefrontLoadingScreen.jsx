import React, { useRef } from 'react';
import { Box, Typography, Chip } from '@mui/material';
import { Verified } from '@mui/icons-material';
import { getFullAssetUrl } from '../services/api';

export default function StorefrontLoadingScreen({
  brandName = 'Gabriel India',
  logoUrl = null,
  loaderSubtitle = 'Loading genuine parts & store catalog…',
  loaderBadge = 'OEM Official',
  primaryColor = '#0284c7',
  isExiting = false
}) {
  const textFallbackRef = useRef(null);

  const resolvedLogo = logoUrl ? (logoUrl.startsWith('http') ? logoUrl : getFullAssetUrl(logoUrl)) : null;

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #f8fafc 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: isExiting ? 0 : 1,
        transform: isExiting ? 'scale(1.02)' : 'scale(1)',
        pointerEvents: isExiting ? 'none' : 'auto',
        transition: 'opacity 0.45s cubic-bezier(0.4, 0, 0.2, 1), transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      <style>{`
        @keyframes storefrontDualSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes storefrontDualSpinRev {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes storefrontPulseGlow {
          0%, 100% { opacity: 0.6; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.05); }
        }
        @keyframes storefrontBarProgress {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(20%); }
          100% { transform: translateX(110%); }
        }
      `}</style>

      {/* Dual Concentric Spinning Rings */}
      <Box sx={{ position: 'relative', width: 76, height: 76, mb: 3 }}>
        {/* Outer Ring */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '3.5px solid #e2e8f0',
            borderTopColor: primaryColor,
            borderRightColor: primaryColor,
            animation: 'storefrontDualSpin 0.9s cubic-bezier(0.5, 0.15, 0.5, 0.85) infinite'
          }}
        />

        {/* Inner Ring (Reverse Rotation) */}
        <Box
          sx={{
            position: 'absolute',
            inset: 10,
            borderRadius: '50%',
            border: '2.5px solid transparent',
            borderTopColor: '#38bdf8',
            borderBottomColor: '#38bdf8',
            animation: 'storefrontDualSpinRev 1.2s cubic-bezier(0.4, 0.2, 0.4, 0.8) infinite'
          }}
        />

        {/* Center Glow Dot */}
        <Box
          sx={{
            position: 'absolute',
            inset: 25,
            borderRadius: '50%',
            bgcolor: primaryColor,
            boxShadow: `0 0 16px ${primaryColor}`,
            animation: 'storefrontPulseGlow 1.4s ease-in-out infinite'
          }}
        />
      </Box>

      {/* Dynamic Company Branding from Admin */}
      <Box sx={{ textAlign: 'center', maxWidth: 420, px: 2 }}>
        {resolvedLogo ? (
          <Box sx={{ mb: 1.5, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Box
              component="img"
              src={resolvedLogo}
              alt={brandName}
              onError={(e) => {
                e.target.style.display = 'none';
                if (textFallbackRef.current) textFallbackRef.current.style.display = 'block';
              }}
              sx={{ maxHeight: 52, maxWidth: 240, objectFit: 'contain' }}
            />
            <Typography
              ref={textFallbackRef}
              variant="h5"
              sx={{
                display: 'none',
                fontWeight: 900,
                color: '#0f172a',
                letterSpacing: '-0.5px',
                fontSize: { xs: '1.35rem', sm: '1.55rem' }
              }}
            >
              {brandName}
            </Typography>
          </Box>
        ) : (
          <Typography
            variant="h5"
            sx={{
              fontWeight: 900,
              color: '#0f172a',
              letterSpacing: '-0.5px',
              fontSize: { xs: '1.35rem', sm: '1.55rem' },
              mb: 1
            }}
          >
            {brandName}
          </Typography>
        )}

        {/* Verification Badge (Configurable from Company Admin) */}
        {loaderBadge && (
          <Box sx={{ mb: 1.2, display: 'flex', justifyContent: 'center' }}>
            <Chip
              icon={<Verified sx={{ fontSize: 13, color: `${primaryColor} !important` }} />}
              label={loaderBadge}
              size="small"
              sx={{
                bgcolor: `${primaryColor}15`,
                color: primaryColor,
                fontWeight: 800,
                fontSize: '0.68rem',
                height: 22,
                border: `1px solid ${primaryColor}30`
              }}
            />
          </Box>
        )}

        {/* Dynamic Loading Subtitle / Tagline from Company Admin */}
        <Typography
          variant="body2"
          sx={{
            color: '#64748b',
            fontSize: '0.85rem',
            fontWeight: 500,
            mb: 2.5
          }}
        >
          {loaderSubtitle || 'Loading genuine parts & store catalog…'}
        </Typography>

        {/* Smooth Linear Progress Line */}
        <Box
          sx={{
            width: 180,
            height: 3,
            bgcolor: '#e2e8f0',
            borderRadius: 2,
            overflow: 'hidden',
            mx: 'auto',
            position: 'relative'
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              width: '60%',
              bgcolor: primaryColor,
              borderRadius: 2,
              animation: 'storefrontBarProgress 1.4s ease-in-out infinite'
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}

/**
 * Generates an accessible, elegant, luxury brand palette derived from the company's primary and secondary colors.
 * Creates deep midnight brand tones for the header, category navigation, and footer
 * with vibrant primary color highlights for active states, buttons, badges, and accents.
 */
export function getBrandTheme(primaryColor = '#1976d2', secondaryColor = '#dc004e') {
  const cleanHex = (primaryColor || '#1976d2').trim().replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 25;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 118;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 210;

  // Generate deep, elegant midnight brand shades tinted with the primary color
  const tint = (weight, base = 12) => {
    const nr = Math.min(255, Math.round(base + (r * weight)));
    const ng = Math.min(255, Math.round(base + (g * weight)));
    const nb = Math.min(255, Math.round(base + (b * weight)));
    return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
  };

  return {
    primary: primaryColor,
    secondary: secondaryColor,
    
    // Top Header: Deep luxury midnight tone with brand tint
    headerBg: tint(0.08, 10),
    headerBorder: tint(0.18, 20),
    
    // Category Sub-Navbar: Slightly lighter rich navy-slate
    navBg: tint(0.14, 16),
    navActive: primaryColor,                           // Active category lights up in primary color
    navHover: 'rgba(255, 255, 255, 0.12)',
    navBorder: 'rgba(255, 255, 255, 0.08)',
    
    // Footer: Harmonious midnight brand tones
    footerTop: tint(0.18, 24),                        // Back to top strip
    footerBg: tint(0.10, 12),                         // Main 4-column footer container
    footerBorder: 'rgba(255, 255, 255, 0.08)',
    footerBottom: tint(0.05, 8),                      // Bottom legal & copyright strip
    footerText: '#cbd5e1',
    footerHeading: '#ffffff'
  };
}

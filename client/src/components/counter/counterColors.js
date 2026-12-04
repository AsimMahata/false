export const COUNTER_COLORS = [
  { key: 'emerald', label: 'Emerald', hex: '#10b981' },
  { key: 'amber', label: 'Amber', hex: '#f59e0b' },
  { key: 'rose', label: 'Rose', hex: '#f43f5e' },
  { key: 'sky', label: 'Sky', hex: '#0ea5e9' },
  { key: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { key: 'orange', label: 'Orange', hex: '#f97316' },
  { key: 'teal', label: 'Teal', hex: '#14b8a6' },
  { key: 'indigo', label: 'Indigo', hex: '#6366f1' },
  { key: 'pink', label: 'Pink', hex: '#ec4899' },
  { key: 'lime', label: 'Lime', hex: '#84cc16' },
  { key: 'slate', label: 'Slate', hex: '#64748b' },
];

export const DEFAULT_COUNTER_COLOR = '#10b981';

/**
 * Validate a 3- or 6-digit hex color string.
 */
export function isValidHexColor(value) {
  if (typeof value !== 'string') return false;
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

/**
 * Convert a hex color (#RGB or #RRGGBB) to an rgba() string for subtle tinting.
 */
export function hexToRgba(hex, alpha = 0.12) {
  if (!isValidHexColor(hex)) {
    return `rgba(16, 185, 129, ${alpha})`;
  }
  let clean = hex.trim().slice(1);
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

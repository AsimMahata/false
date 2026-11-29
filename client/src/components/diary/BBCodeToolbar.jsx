import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Quote,
  Eye,
  Image as ImageIcon,
  Link as LinkIcon,
  AlignCenter,
  AlignRight,
  List,
  Code,
  Type,
  Palette,
  ChevronDown,
  X,
} from 'lucide-react';

const PRIMARY_COLORS = [
  { name: 'Ink', hex: '#18181b' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Orange', hex: '#ea580c' },
  { name: 'Amber', hex: '#d97706' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Sky', hex: '#0284c7' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Violet', hex: '#7c3aed' },
  { name: 'Rose', hex: '#e11d48' },
  { name: 'Sepia', hex: '#78350f' },
  { name: 'Slate', hex: '#64748b' },
];

const SIZES = [
  { label: 'Small (80%)', value: '80%' },
  { label: 'Normal (100%)', value: '100%' },
  { label: 'Large (125%)', value: '125%' },
  { label: 'Huge (150%)', value: '150%' },
];

const IMG_PRESETS = [
  { label: 'Auto', width: '', height: '' },
  { label: 'Small', width: '240px', height: '' },
  { label: 'Medium', width: '420px', height: '' },
  { label: 'Large', width: '640px', height: '' },
  { label: 'Full', width: '100%', height: '' },
];

/**
 * Convert HSV (h: 0-360, s: 0-100, v: 0-100) to #rrggbb hex.
 */
function hsvToHex(h, s, v) {
  const sNorm = s / 100;
  const vNorm = v / 100;
  const c = vNorm * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vNorm - c;

  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }

  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Convert #rrggbb hex to HSV { h, s, v }.
 */
function hexToHsv(hex) {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { h: 215, s: 80, v: 90 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h: Math.round(h), s: Math.round(s), v: Math.round(v) };
}

export function BBCodeToolbar({ textareaRef, value, onChange }) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showSizePicker, setShowSizePicker] = useState(false);
  const [showUrlDialog, setShowUrlDialog] = useState(false);
  const [showImgDialog, setShowImgDialog] = useState(false);
  const [showSpoilerDialog, setShowSpoilerDialog] = useState(false);
  const [showQuoteDialog, setShowQuoteDialog] = useState(false);

  // VS Code-style color picker state
  const [customHex, setCustomHex] = useState('#2563eb');
  const [hsv, setHsv] = useState({ h: 221, s: 84, v: 92 });
  const svCanvasRef = useRef(null);
  const isDraggingSv = useRef(false);

  // Dialog inputs
  const [urlInput, setUrlInput] = useState('');
  const [urlTextInput, setUrlTextInput] = useState('');
  const [imgInput, setImgInput] = useState('');
  const [imgWidth, setImgWidth] = useState('');
  const [imgHeight, setImgHeight] = useState('');
  const [spoilerTitleInput, setSpoilerTitleInput] = useState('');
  const [quoteAuthorInput, setQuoteAuthorInput] = useState('');

  // Store selection snapshot when opening dialogs so focus loss doesn't lose cursor position
  const selectionRef = useRef({ start: 0, end: 0 });

  const colorRef = useRef(null);
  const sizeRef = useRef(null);

  // Close popovers on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (colorRef.current && !colorRef.current.contains(e.target)) {
        setShowColorPicker(false);
      }
      if (sizeRef.current && !sizeRef.current.contains(e.target)) {
        setShowSizePicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const captureSelection = () => {
    const el = textareaRef?.current;
    if (el) {
      selectionRef.current = {
        start: el.selectionStart ?? 0,
        end: el.selectionEnd ?? 0,
      };
    }
  };

  /**
   * Core helper to wrap selected text or insert tag with placeholder.
   * Uses captured selection if textarea currently doesn't have focus (e.g. from modal).
   */
  const wrapText = useCallback(
    (openTag, closeTag, placeholder = 'text', useCaptured = false) => {
      const el = textareaRef?.current;
      const currentVal = value ?? '';

      let start = 0;
      let end = 0;

      if (useCaptured) {
        start = selectionRef.current.start;
        end = selectionRef.current.end;
      } else if (el) {
        start = el.selectionStart ?? 0;
        end = el.selectionEnd ?? 0;
      }

      const selected = currentVal.substring(start, end);
      const textToInsert = useCaptured ? placeholder : selected || placeholder;
      const before = currentVal.substring(0, start);
      const after = currentVal.substring(end);

      const nextVal = `${before}${openTag}${textToInsert}${closeTag}${after}`;
      onChange(nextVal);

      requestAnimationFrame(() => {
        if (!el) return;
        el.focus();
        const newStart = start + openTag.length;
        const newEnd = newStart + textToInsert.length;
        el.setSelectionRange(newStart, newEnd);
      });
    },
    [textareaRef, value, onChange]
  );

  // Color Picker Handlers
  const updateFromHsv = (nextHsv) => {
    setHsv(nextHsv);
    setCustomHex(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v));
  };

  const handleSvPointer = (clientX, clientY) => {
    const box = svCanvasRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const s = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
    const v = Math.max(0, Math.min(100, Math.round((1 - (clientY - rect.top) / rect.height) * 100)));
    updateFromHsv({ ...hsv, s, v });
  };

  useEffect(() => {
    const onMove = (e) => {
      if (isDraggingSv.current) {
        handleSvPointer(e.clientX, e.clientY);
      }
    };
    const onUp = () => {
      isDraggingSv.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  });

  const handleApplyColor = (hex) => {
    const validHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex) ? hex : customHex;
    wrapText(`[color=${validHex}]`, `[/color]`, 'colored text');
    setShowColorPicker(false);
  };

  // URL Insertion
  const handleOpenUrlDialog = () => {
    captureSelection();
    const { start, end } = selectionRef.current;
    const selected = (value || '').substring(start, end);
    setUrlTextInput(selected);
    setUrlInput('');
    setShowUrlDialog(true);
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) {
      setShowUrlDialog(false);
      return;
    }
    const safeUrl = urlInput.trim();
    const linkText = urlTextInput.trim() || 'Link';
    wrapText(`[url=${safeUrl}]`, `[/url]`, linkText, true);
    setShowUrlDialog(false);
  };

  // Unified Image & GIF Insertion
  const handleOpenImgDialog = () => {
    captureSelection();
    const { start, end } = selectionRef.current;
    const selected = (value || '').substring(start, end).trim();
    if (selected.startsWith('http://') || selected.startsWith('https://')) {
      setImgInput(selected);
    } else {
      setImgInput('');
    }
    setImgWidth('');
    setImgHeight('');
    setShowImgDialog(true);
  };

  const normalizeDimensionInput = (val) => {
    const trimmed = val.trim().toLowerCase();
    if (!trimmed || trimmed === 'auto') return '';
    if (/^\d+$/.test(trimmed)) return `${trimmed}px`;
    return trimmed;
  };

  const handleApplyImg = () => {
    if (!imgInput.trim()) {
      setShowImgDialog(false);
      return;
    }
    const safeImg = imgInput.trim();
    const w = normalizeDimensionInput(imgWidth);
    const h = normalizeDimensionInput(imgHeight);

    let openTag = '[img]';
    if (w && h) {
      openTag = `[img=${w}x${h}]`;
    } else if (w) {
      openTag = `[img=${w}xauto]`;
    } else if (h) {
      openTag = `[img=autox${h}]`;
    }

    wrapText(openTag, '[/img]', safeImg, true);
    setShowImgDialog(false);
  };

  // Spoiler Insertion
  const handleOpenSpoilerDialog = () => {
    captureSelection();
    setSpoilerTitleInput('');
    setShowSpoilerDialog(true);
  };

  const handleApplySpoiler = () => {
    const title = spoilerTitleInput.trim();
    const openTag = title ? `[spoiler=${title}]` : '[spoiler]';
    const { start, end } = selectionRef.current;
    const selected = (value || '').substring(start, end);
    wrapText(openTag, '[/spoiler]', selected || 'hidden content', true);
    setShowSpoilerDialog(false);
  };

  // Quote Insertion
  const handleOpenQuoteDialog = () => {
    captureSelection();
    setQuoteAuthorInput('');
    setShowQuoteDialog(true);
  };

  const handleApplyQuote = () => {
    const author = quoteAuthorInput.trim();
    const openTag = author ? `[quote=${author}]` : '[quote]';
    const { start, end } = selectionRef.current;
    const selected = (value || '').substring(start, end);
    wrapText(openTag, '[/quote]', selected || 'Quoted text', true);
    setShowQuoteDialog(false);
  };

  // List Insertion
  const handleInsertList = () => {
    const el = textareaRef?.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = (value || '').substring(start, end);

    if (selected) {
      const lines = selected.split('\n').filter((l) => l.trim().length > 0);
      const formatted = lines.map((l) => `[*]${l}`).join('\n');
      wrapText('[list]\n', '\n[/list]', formatted);
    } else {
      wrapText('[list]\n[*]', '\n[*]Item 2\n[/list]', 'Item 1');
    }
  };

  const handleModalKeyDown = (e, onConfirm, onClose) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      onConfirm();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }
  };

  const btnClass =
    'p-1.5 rounded hover:bg-zinc-200/80 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer';

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 flex items-center flex-wrap gap-0.5 relative z-20 select-none">
      {/* Bold */}
      <button type="button" onClick={() => wrapText('[b]', '[/b]', 'bold text')} title="Bold [b]" className={btnClass}>
        <Bold className="w-3.5 h-3.5" />
      </button>

      {/* Italic */}
      <button type="button" onClick={() => wrapText('[i]', '[/i]', 'italic text')} title="Italic [i]" className={btnClass}>
        <Italic className="w-3.5 h-3.5" />
      </button>

      {/* Underline */}
      <button type="button" onClick={() => wrapText('[u]', '[/u]', 'underlined text')} title="Underline [u]" className={btnClass}>
        <Underline className="w-3.5 h-3.5" />
      </button>

      {/* Strike */}
      <button type="button" onClick={() => wrapText('[s]', '[/s]', 'strikethrough')} title="Strikethrough [s]" className={btnClass}>
        <Strikethrough className="w-3.5 h-3.5" />
      </button>

      <span className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-1" />

      {/* Font Size Selector */}
      <div className="relative" ref={sizeRef}>
        <button
          type="button"
          onClick={() => setShowSizePicker(!showSizePicker)}
          title="Font Size [size]"
          className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-200/80 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
        >
          <Type className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Size</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>

        {showSizePicker && (
          <div className="absolute top-full left-0 mt-1 w-36 bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1 z-30">
            {SIZES.map((sz) => (
              <button
                key={sz.value}
                type="button"
                onClick={() => {
                  wrapText(`[size=${sz.value}]`, `[/size]`, sz.label);
                  setShowSizePicker(false);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {sz.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* VS Code-style Color Picker */}
      <div className="relative" ref={colorRef}>
        <button
          type="button"
          onClick={() => setShowColorPicker(!showColorPicker)}
          title="Text Color [color]"
          className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-zinc-200/80 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5" />
          <span
            className="w-2.5 h-2.5 rounded-full border border-black/15"
            style={{ backgroundColor: customHex }}
          />
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>

        {showColorPicker && (
          <div className="absolute top-full left-0 mt-1 p-3 bg-white dark:bg-zinc-900 rounded-lg shadow-xl border border-zinc-200 dark:border-zinc-700 z-30 w-60 space-y-3">
            {/* Primary Color Swatches */}
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                Primary colors
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {PRIMARY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      setCustomHex(c.hex);
                      setHsv(hexToHsv(c.hex));
                      handleApplyColor(c.hex);
                    }}
                    title={`${c.name} (${c.hex})`}
                    className="w-7 h-7 rounded border border-black/10 dark:border-white/10 hover:scale-110 transition-transform cursor-pointer"
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* VS Code-style 2D Saturation/Value Picker + Hue Slider */}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Custom picker
              </div>

              {/* 2D Saturation / Brightness Box */}
              <div
                ref={svCanvasRef}
                onMouseDown={(e) => {
                  isDraggingSv.current = true;
                  handleSvPointer(e.clientX, e.clientY);
                }}
                className="relative w-full h-28 rounded cursor-crosshair overflow-hidden border border-zinc-200 dark:border-zinc-700"
                style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
              >
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(to right, #fff, transparent)' }}
                />
                <div
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(to top, #000, transparent)' }}
                />
                <div
                  className="absolute w-3 h-3 rounded-full border-2 border-white shadow-sm -translate-x-1/2 translate-y-1/2 pointer-events-none"
                  style={{ left: `${hsv.s}%`, bottom: `${hsv.v}%` }}
                />
              </div>

              {/* Hue Slider */}
              <input
                type="range"
                min="0"
                max="360"
                value={hsv.h}
                onChange={(e) => updateFromHsv({ ...hsv, h: Number(e.target.value) })}
                aria-label="Hue"
                className="w-full h-2.5 rounded-lg appearance-none cursor-pointer"
                style={{
                  background:
                    'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
                }}
              />

              {/* Hex Input + Native Picker + Apply */}
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(customHex) ? customHex : '#2563eb'}
                  onChange={(e) => {
                    setCustomHex(e.target.value);
                    setHsv(hexToHsv(e.target.value));
                  }}
                  title="System color picker"
                  className="w-7 h-7 p-0 border border-zinc-300 dark:border-zinc-700 rounded cursor-pointer bg-transparent shrink-0"
                />
                <input
                  type="text"
                  value={customHex}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomHex(val);
                    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                      setHsv(hexToHsv(val));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyColor(customHex);
                    }
                  }}
                  placeholder="#2563eb"
                  className="w-full px-2 py-1 text-xs font-mono rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => handleApplyColor(customHex)}
                  className="px-2.5 py-1 text-xs font-semibold rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <span className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-1" />

      {/* Align Center */}
      <button type="button" onClick={() => wrapText('[center]', '[/center]', 'centered text')} title="Center Align [center]" className={btnClass}>
        <AlignCenter className="w-3.5 h-3.5" />
      </button>

      {/* Align Right */}
      <button type="button" onClick={() => wrapText('[right]', '[/right]', 'right aligned text')} title="Right Align [right]" className={btnClass}>
        <AlignRight className="w-3.5 h-3.5" />
      </button>

      {/* Bullet List */}
      <button type="button" onClick={handleInsertList} title="List [*]" className={btnClass}>
        <List className="w-3.5 h-3.5" />
      </button>

      <span className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-1" />

      {/* Quote */}
      <button type="button" onClick={handleOpenQuoteDialog} title="Quote [quote]" className={btnClass}>
        <Quote className="w-3.5 h-3.5" />
      </button>

      {/* Spoiler */}
      <button type="button" onClick={handleOpenSpoilerDialog} title="Spoiler [spoiler]" className={btnClass}>
        <Eye className="w-3.5 h-3.5" />
      </button>

      {/* Link */}
      <button type="button" onClick={handleOpenUrlDialog} title="Link [url]" className={btnClass}>
        <LinkIcon className="w-3.5 h-3.5" />
      </button>

      {/* Unified Image / GIF */}
      <button
        type="button"
        onClick={handleOpenImgDialog}
        title="Insert Image or GIF [img]"
        className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-200/80 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
      >
        <ImageIcon className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Image / GIF</span>
      </button>

      {/* Code */}
      <button type="button" onClick={() => wrapText('[code]', '[/code]', 'code snippet')} title="Code Block [code]" className={btnClass}>
        <Code className="w-3.5 h-3.5" />
      </button>

      {/* Modal: Insert URL (NO nested <form>) */}
      {showUrlDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-2xs"
          onClick={() => setShowUrlDialog(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => handleModalKeyDown(e, handleApplyUrl, () => setShowUrlDialog(false))}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 shadow-xl max-w-sm w-full space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Insert link</h4>
              <button type="button" onClick={() => setShowUrlDialog(false)} className="text-zinc-400 hover:text-zinc-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">URL</label>
                <input
                  type="text"
                  placeholder="https://example.com"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  autoFocus
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-300"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Display text (optional)</label>
                <input
                  type="text"
                  placeholder="Link label"
                  value={urlTextInput}
                  onChange={(e) => setUrlTextInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-300"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowUrlDialog(false)}
                className="px-3 py-1.5 text-xs rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyUrl}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer"
              >
                Insert link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Insert Image or GIF with Width & Height (NO nested <form>) */}
      {showImgDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-2xs"
          onClick={() => setShowImgDialog(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => handleModalKeyDown(e, handleApplyImg, () => setShowImgDialog(false))}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 shadow-xl max-w-md w-full space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Insert image or GIF</h4>
              <button type="button" onClick={() => setShowImgDialog(false)} className="text-zinc-400 hover:text-zinc-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Image or GIF URL
              </label>
              <input
                type="text"
                placeholder="https://example.com/photo.jpg or .gif"
                value={imgInput}
                onChange={(e) => setImgInput(e.target.value)}
                autoFocus
                className="w-full px-2.5 py-1.5 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-300"
              />
            </div>

            {/* Dimensions */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Width (px or %)
                  </label>
                  <input
                    type="text"
                    placeholder="auto (e.g. 400 or 50%)"
                    value={imgWidth}
                    onChange={(e) => setImgWidth(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Height (px or %)
                  </label>
                  <input
                    type="text"
                    placeholder="auto (e.g. 300)"
                    value={imgHeight}
                    onChange={(e) => setImgHeight(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-300"
                  />
                </div>
              </div>

              {/* Quick Size Presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-zinc-500">Presets:</span>
                {IMG_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setImgWidth(p.width);
                      setImgHeight(p.height);
                    }}
                    className="px-2 py-0.5 text-[11px] rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Preview */}
            {imgInput.trim() && (
              <div className="p-2 rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex justify-center max-h-48 overflow-auto">
                <img
                  src={imgInput.trim()}
                  alt="Preview"
                  style={{
                    width: normalizeDimensionInput(imgWidth) || undefined,
                    height: normalizeDimensionInput(imgHeight) || undefined,
                  }}
                  className="max-w-full max-h-44 object-contain"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowImgDialog(false)}
                className="px-3 py-1.5 text-xs rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyImg}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer"
              >
                Insert media
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Insert Spoiler (NO nested <form>) */}
      {showSpoilerDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-2xs"
          onClick={() => setShowSpoilerDialog(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => handleModalKeyDown(e, handleApplySpoiler, () => setShowSpoilerDialog(false))}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 shadow-xl max-w-sm w-full space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Insert spoiler</h4>
              <button type="button" onClick={() => setShowSpoilerDialog(false)} className="text-zinc-400 hover:text-zinc-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Spoiler label (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Private note"
                value={spoilerTitleInput}
                onChange={(e) => setSpoilerTitleInput(e.target.value)}
                autoFocus
                className="w-full px-2.5 py-1.5 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-300"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowSpoilerDialog(false)}
                className="px-3 py-1.5 text-xs rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplySpoiler}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer"
              >
                Insert spoiler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Insert Quote (NO nested <form>) */}
      {showQuoteDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-2xs"
          onClick={() => setShowQuoteDialog(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => handleModalKeyDown(e, handleApplyQuote, () => setShowQuoteDialog(false))}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 shadow-xl max-w-sm w-full space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Insert quote</h4>
              <button type="button" onClick={() => setShowQuoteDialog(false)} className="text-zinc-400 hover:text-zinc-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Author or source (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Marcus Aurelius"
                value={quoteAuthorInput}
                onChange={(e) => setQuoteAuthorInput(e.target.value)}
                autoFocus
                className="w-full px-2.5 py-1.5 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-300"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowQuoteDialog(false)}
                className="px-3 py-1.5 text-xs rounded border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyQuote}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer"
              >
                Insert quote
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BBCodeToolbar;

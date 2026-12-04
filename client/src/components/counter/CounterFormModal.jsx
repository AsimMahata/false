import React, { useState, useEffect } from 'react';
import { X, Check, Search } from 'lucide-react';
import { COUNTER_ICONS, getCounterIcon } from './counterIcons';
import {
  COUNTER_COLORS,
  DEFAULT_COUNTER_COLOR,
  isValidHexColor,
  hexToRgba,
} from './counterColors';

export function CounterFormModal({
  isOpen,
  initialCounter = null,
  onSave,
  onCancel,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialCounter);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(DEFAULT_COUNTER_COLOR);
  const [customHex, setCustomHex] = useState(DEFAULT_COUNTER_COLOR);
  const [icon, setIcon] = useState('flame');
  const [iconQuery, setIconQuery] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialCounter) {
      const initialColor = initialCounter.color || DEFAULT_COUNTER_COLOR;
      setName(initialCounter.name || '');
      setDescription(initialCounter.description || '');
      setColor(initialColor);
      setCustomHex(initialColor);
      setIcon(initialCounter.icon || 'flame');
    } else {
      setName('');
      setDescription('');
      setColor(DEFAULT_COUNTER_COLOR);
      setCustomHex(DEFAULT_COUNTER_COLOR);
      setIcon('flame');
    }
    setIconQuery('');
    setFormError('');
  }, [isOpen, initialCounter]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) return null;

  const filteredIcons = iconQuery.trim()
    ? COUNTER_ICONS.filter(
        (item) =>
          item.label.toLowerCase().includes(iconQuery.trim().toLowerCase()) ||
          item.key.toLowerCase().includes(iconQuery.trim().toLowerCase())
      )
    : COUNTER_ICONS;

  const activeColor = isValidHexColor(color) ? color : DEFAULT_COUNTER_COLOR;
  const PreviewIcon = getCounterIcon(icon);

  const handleSelectSwatch = (hex) => {
    setColor(hex);
    setCustomHex(hex);
    setFormError('');
  };

  const handleCustomHexChange = (value) => {
    setCustomHex(value);
    const trimmed = value.trim();
    if (isValidHexColor(trimmed)) {
      setColor(trimmed);
      setFormError('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Counter name is required.');
      return;
    }
    if (trimmedName.length > 100) {
      setFormError('Counter name must be 100 characters or fewer.');
      return;
    }
    if (description.trim().length > 500) {
      setFormError('Description must be 500 characters or fewer.');
      return;
    }
    if (!isValidHexColor(customHex.trim())) {
      setFormError('Please enter a valid hex color (e.g., #10b981).');
      return;
    }

    onSave({
      name: trimmedName,
      description: description.trim(),
      color: customHex.trim(),
      icon,
    });
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs"
      onClick={() => !isSubmitting && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="counter-form-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-zinc-900 rounded-lg max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-zinc-200 dark:border-zinc-800 transition-colors"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: hexToRgba(activeColor, 0.14),
                borderColor: hexToRgba(activeColor, 0.35),
                color: activeColor,
              }}
            >
              <PreviewIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="counter-form-modal-title"
                className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-tight truncate"
              >
                {isEditing ? 'Edit Counter' : 'New Counter'}
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {name.trim() || 'Preview your counter badge and icon'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {formError && (
            <div className="p-2.5 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-400">
              {formError}
            </div>
          )}

          {/* Name */}
          <div>
            <label
              htmlFor="counter-name-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="counter-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError('');
              }}
              maxLength={100}
              placeholder="e.g., Eat, Water, Workout"
              autoFocus
              className="w-full px-3 py-2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="counter-desc-input"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Description <span className="text-zinc-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="counter-desc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Short note about what this counter tracks"
              className="w-full px-3 py-2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 resize-none"
            />
          </div>

          {/* Color Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Color
              </span>
              <div className="flex items-center gap-1.5">
                <span
                  className="w-3.5 h-3.5 rounded-sm border border-zinc-300 dark:border-zinc-700 shrink-0"
                  style={{ backgroundColor: activeColor }}
                />
                <input
                  type="text"
                  value={customHex}
                  onChange={(e) => handleCustomHexChange(e.target.value)}
                  aria-label="Custom hex color"
                  placeholder="#10b981"
                  maxLength={7}
                  className="w-20 px-2 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[11px] font-mono text-zinc-800 dark:text-zinc-200 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {COUNTER_COLORS.map((swatch) => {
                const isSelected = activeColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.key}
                    type="button"
                    onClick={() => handleSelectSwatch(swatch.hex)}
                    title={swatch.label}
                    aria-label={`Select ${swatch.label} color`}
                    aria-pressed={isSelected}
                    className={`w-7 h-7 rounded-md flex items-center justify-center transition-transform cursor-pointer border ${
                      isSelected
                        ? 'scale-110 ring-2 ring-offset-2 ring-zinc-900 dark:ring-zinc-100 dark:ring-offset-zinc-900 border-transparent'
                        : 'border-black/10 dark:border-white/10 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-white drop-shadow-2xs" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon Selector */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Icon
              </span>
              <div className="relative w-44">
                <Search className="w-3 h-3 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={iconQuery}
                  onChange={(e) => setIconQuery(e.target.value)}
                  placeholder="Filter icons..."
                  aria-label="Filter icons"
                  className="w-full pl-7 pr-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[11px] text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 max-h-44 overflow-y-auto">
              {filteredIcons.length === 0 ? (
                <div className="col-span-full py-4 text-center text-[11px] text-zinc-400">
                  No icons match "{iconQuery}"
                </div>
              ) : (
                filteredIcons.map((item) => {
                  const IconComp = item.icon;
                  const isSelected = icon === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setIcon(item.key)}
                      title={item.label}
                      aria-label={item.label}
                      aria-pressed={isSelected}
                      className={`h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer border ${
                        isSelected
                          ? 'font-semibold'
                          : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700'
                      }`}
                      style={
                        isSelected
                          ? {
                              backgroundColor: hexToRgba(activeColor, 0.16),
                              borderColor: activeColor,
                              color: activeColor,
                            }
                          : undefined
                      }
                    >
                      <IconComp className="w-4 h-4" />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="px-4 py-1.5 rounded-md text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? isEditing
                  ? 'Saving...'
                  : 'Creating...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Counter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

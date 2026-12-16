import React, { useRef, useEffect, useState } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { Edit3, Bold, Italic, Palette } from 'lucide-react';

interface EditableTextProps {
  settingKey: string;
  defaultText: string;
  className?: string;
  multiline?: boolean;
}

const COLOR_SWATCHES = ['#2B2521', '#B12B2B', '#D97706', '#15803D', '#1D4ED8', '#FFFFFF'];

export const EditableText: React.FC<EditableTextProps> = ({
  settingKey,
  defaultText,
  className = '',
  multiline = false,
}) => {
  const { settings, isEditing, stageSetting } = useSettings();
  const rawValue =
    settings[settingKey] !== undefined && settings[settingKey] !== ''
      ? settings[settingKey]
      : defaultText;
  const displayHtml =
    settingKey === 'home.hero.cta2' && (rawValue === 'Book Demo Class' || !rawValue)
      ? 'Book Demo'
      : rawValue;

  const contentEditableRef = useRef<HTMLElement>(null);
  const isFocusedRef = useRef(false);
  const [showToolbar, setShowToolbar] = useState(false);

  // Sync external settings into contentEditable DOM ONLY when not actively focused
  useEffect(() => {
    const el = contentEditableRef.current;
    if (!isEditing || !el || isFocusedRef.current) return;

    if (el.innerHTML !== displayHtml) {
      el.innerHTML = displayHtml;
    }
  }, [displayHtml, isEditing]);

  const readCurrentHtml = (): string => {
    const el = contentEditableRef.current;
    if (!el) return displayHtml;
    return el.innerHTML;
  };

  const handleFocus = () => {
    isFocusedRef.current = true;
    setShowToolbar(true);
  };

  const handleInput = () => {
    stageSetting(settingKey, readCurrentHtml());
  };

  const handleBlur = (e: React.FocusEvent) => {
    // Keep toolbar open if clicking inside the toolbar
    const related = e.relatedTarget as HTMLElement | null;
    if (related && related.closest('[data-rich-toolbar="true"]')) {
      return;
    }
    isFocusedRef.current = false;
    setShowToolbar(false);
    stageSetting(settingKey, readCurrentHtml());
  };

  const applyFormat = (command: 'bold' | 'italic' | 'foreColor', value?: string) => {
    document.execCommand(command, false, value);
    stageSetting(settingKey, readCurrentHtml());
  };

  const handleClick = (e: React.MouseEvent) => {
    // Prevent parent <Link> or <button> from navigating while editing in-place
    e.preventDefault();
    e.stopPropagation();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!multiline && e.key === 'Enter') {
      e.preventDefault();
      contentEditableRef.current?.blur();
    }
  };

  if (!isEditing) {
    return (
      <span
        className={className}
        style={multiline ? { whiteSpace: 'pre-wrap' } : undefined}
        dangerouslySetInnerHTML={{ __html: displayHtml }}
      />
    );
  }

  const Tag = multiline ? 'div' : 'span';
  return (
    <span
      onClick={handleClick}
      className={`relative group inline-block select-text ${multiline ? 'w-full' : ''} ${className}`}
    >
      {showToolbar && (
        <span
          data-rich-toolbar="true"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute -top-10 left-0 z-50 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2B2521] text-white shadow-xl border border-white/15"
        >
          <button
            type="button"
            onClick={() => applyFormat('bold')}
            title="Bold"
            className="p-1 rounded hover:bg-white/15 cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyFormat('italic')}
            title="Italic"
            className="p-1 rounded hover:bg-white/15 cursor-pointer"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-white/20 mx-0.5" />
          <Palette className="w-3.5 h-3.5 text-amber-300 mr-0.5" />
          {COLOR_SWATCHES.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => applyFormat('foreColor', color)}
              title={`Color ${color}`}
              className="w-4 h-4 rounded-full border border-white/40 cursor-pointer"
              style={{ backgroundColor: color }}
            />
          ))}
          <input
            type="color"
            title="Custom Font Color"
            onChange={(e) => applyFormat('foreColor', e.target.value)}
            className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
          />
        </span>
      )}

      <Tag
        ref={contentEditableRef as any}
        contentEditable
        suppressContentEditableWarning
        onFocus={handleFocus}
        onInput={handleInput}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="outline-none border-b-2 border-dashed border-jadmaa-red/50 focus:border-jadmaa-red focus:bg-white/80 hover:bg-jadmaa-red/10 transition-colors cursor-text select-text rounded-sm px-1 -mx-1 inline-block min-w-[24px]"
        style={
          multiline
            ? { whiteSpace: 'pre-wrap', display: 'block', width: '100%', userSelect: 'text' }
            : { userSelect: 'text' }
        }
      />
      <span className="absolute -top-3 -right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-jadmaa-red text-white p-1 rounded-full pointer-events-none shadow-md z-10">
        <Edit3 className="w-3 h-3" />
      </span>
    </span>
  );
};

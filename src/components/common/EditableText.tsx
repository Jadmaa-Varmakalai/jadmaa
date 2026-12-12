import React, { useRef, useEffect } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { sanitizePlainCmsText } from '../../utils/richTextUtils';
import { Edit3 } from 'lucide-react';

interface EditableTextProps {
  settingKey: string;
  defaultText: string;
  className?: string;
  multiline?: boolean;
}

export const EditableText: React.FC<EditableTextProps> = ({ settingKey, defaultText, className = '', multiline = false }) => {
  const { settings, isEditing, stageSetting } = useSettings();
  const rawText = settings[settingKey] !== undefined && settings[settingKey] !== '' ? settings[settingKey] : defaultText;
  let text = sanitizePlainCmsText(rawText, multiline);
  if (settingKey === 'home.hero.cta2' && (text === 'Book Demo Class' || !text)) {
    text = 'Book Demo';
  }

  const contentEditableRef = useRef<HTMLElement>(null);
  const isFocusedRef = useRef(false);

  // Sync external settings into contentEditable DOM ONLY when not actively focused
  useEffect(() => {
    const el = contentEditableRef.current;
    if (!isEditing || !el || isFocusedRef.current) return;

    if (el.innerText !== text) {
      el.innerText = text;
    }
  }, [text, multiline, isEditing]);

  const readCurrentValue = (): string => {
    const el = contentEditableRef.current;
    if (!el) return text;
    return sanitizePlainCmsText(el.innerText, multiline);
  };

  const handleFocus = () => {
    isFocusedRef.current = true;
  };

  const handleInput = () => {
    const newText = readCurrentValue();
    stageSetting(settingKey, newText);
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    const newText = readCurrentValue();
    stageSetting(settingKey, newText);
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
    if (multiline) {
      return <span className={className} style={{ whiteSpace: 'pre-wrap' }}>{text}</span>;
    }
    return <span className={className}>{text}</span>;
  }

  // Editing Mode Wrapper (never mix React children with imperative innerHTML/innerText)
  const Tag = multiline ? 'div' : 'span';
  return (
    <span
      onClick={handleClick}
      className={`relative group inline-block ${multiline ? 'w-full' : ''} ${className}`}
    >
      <Tag
        ref={contentEditableRef as any}
        contentEditable
        suppressContentEditableWarning
        onFocus={handleFocus}
        onInput={handleInput}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="outline-none border-b-2 border-dashed border-jadmaa-red/50 focus:border-jadmaa-red focus:bg-white/80 hover:bg-jadmaa-red/10 transition-colors cursor-text rounded-sm px-1 -mx-1 inline-block min-w-[24px]"
        style={multiline ? { whiteSpace: 'pre-wrap', display: 'block', width: '100%' } : {}}
      />
      <span className="absolute -top-3 -right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-jadmaa-red text-white p-1 rounded-full pointer-events-none shadow-md z-10">
        <Edit3 className="w-3 h-3" />
      </span>
    </span>
  );
};

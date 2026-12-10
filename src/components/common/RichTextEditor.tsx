import React, { useEffect, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Link2,
  RemoveFormatting,
  Undo2,
  Quote,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

/**
 * Converts legacy plain-text blog content (with \n line breaks and no HTML tags)
 * into clean HTML paragraphs so existing posts never lose formatting.
 */
function normalizeInitialHtml(raw: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (/<[a-z][\s\S]*>/i.test(trimmed)) {
    return trimmed;
  }
  return trimmed
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, '<br />')}</p>`)
    .join('');
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your article content here...',
  minHeight = '240px',
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInternalChange = useRef(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    const normalized = normalizeInitialHtml(value);
    if (el.innerHTML !== normalized) {
      el.innerHTML = normalized;
    }
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    isInternalChange.current = true;
    onChange(editorRef.current.innerHTML);
  };

  const exec = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (https://...)');
    if (url && url.trim()) {
      exec('createLink', url.trim());
    }
  };

  const btnClass =
    'p-1.5 rounded-lg text-gray-700 hover:bg-gray-200/80 hover:text-gray-900 transition cursor-pointer flex items-center justify-center';

  return (
    <div className="border border-gray-300 rounded-xl overflow-hidden bg-white focus-within:border-jadmaa-red transition">
      {/* MS Word-Style Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-50 border-b border-gray-200">
        {/* Structure / Heading Selector */}
        <select
          aria-label="Text block format"
          defaultValue="P"
          onChange={(e) => {
            exec('formatBlock', e.target.value);
          }}
          className="px-2 py-1 text-xs font-semibold bg-white border border-gray-300 rounded-lg text-gray-700 focus:outline-none cursor-pointer"
        >
          <option value="P">Paragraph</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>

        {/* Font Size Selector */}
        <select
          aria-label="Font size"
          defaultValue="3"
          onChange={(e) => {
            exec('fontSize', e.target.value);
          }}
          className="px-2 py-1 text-xs font-semibold bg-white border border-gray-300 rounded-lg text-gray-700 focus:outline-none cursor-pointer"
        >
          <option value="2">Compact (14px)</option>
          <option value="3">Normal (16px)</option>
          <option value="4">Medium (18px)</option>
          <option value="5">Large (22px)</option>
          <option value="6">XL (26px)</option>
        </select>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Text Formatting */}
        <button type="button" onClick={() => exec('bold')} className={btnClass} title="Bold (Ctrl+B)">
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('italic')} className={btnClass} title="Italic (Ctrl+I)">
          <Italic className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('underline')} className={btnClass} title="Underline (Ctrl+U)">
          <Underline className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('strikeThrough')} className={btnClass} title="Strikethrough">
          <Strikethrough className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Text Color Picker */}
        <label className="flex items-center gap-1 px-1.5 py-1 rounded-lg border border-gray-300 bg-white text-[11px] font-semibold text-gray-700 cursor-pointer" title="Text Color">
          <span>A</span>
          <input
            type="color"
            defaultValue="#2B2521"
            onChange={(e) => exec('foreColor', e.target.value)}
            className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
          />
        </label>

        {/* Alignment */}
        <button type="button" onClick={() => exec('justifyLeft')} className={btnClass} title="Align Left">
          <AlignLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyCenter')} className={btnClass} title="Align Center">
          <AlignCenter className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyRight')} className={btnClass} title="Align Right">
          <AlignRight className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyFull')} className={btnClass} title="Justify">
          <AlignJustify className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Lists & Quote */}
        <button type="button" onClick={() => exec('insertUnorderedList')} className={btnClass} title="Bulleted List">
          <List className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('insertOrderedList')} className={btnClass} title="Numbered List">
          <ListOrdered className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('formatBlock', 'BLOCKQUOTE')} className={btnClass} title="Quote">
          <Quote className="w-4 h-4" />
        </button>
        <button type="button" onClick={handleInsertLink} className={btnClass} title="Insert Link">
          <Link2 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Clear Formatting & Undo */}
        <button type="button" onClick={() => exec('removeFormat')} className={btnClass} title="Clear Formatting">
          <RemoveFormatting className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('undo')} className={btnClass} title="Undo">
          <Undo2 className="w-4 h-4" />
        </button>
      </div>

      {/* Editable Content Surface */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="max-h-[520px] overflow-y-auto p-4 text-sm text-gray-800 leading-relaxed focus:outline-none prose prose-sm max-w-none [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-jadmaa-red [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-gray-600 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-jadmaa-red [&_a]:underline"
      />
    </div>
  );
};

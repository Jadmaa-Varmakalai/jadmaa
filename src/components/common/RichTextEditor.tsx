import React, { useEffect, useRef, useState, useCallback } from 'react';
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
  Redo2,
  Quote,
} from 'lucide-react';
import {
  convertFontTagsToSpans,
  isHtmlBlogContent,
  sanitizeInlineStyles,
  unescapeHtmlIfEncoded,
} from '../../utils/richTextUtils';
import { sanitizeBlogHtml } from '../../utils/blogHtml';
import { BlogMediaControls } from './BlogMediaControls';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  blogTools?: boolean;
}

const FONT_SIZES = [
  { label: 'Compact (14px)', value: '14px' },
  { label: 'Normal (16px)', value: '16px' },
  { label: 'Medium (18px)', value: '18px' },
  { label: 'Large (22px)', value: '22px' },
  { label: 'XL (26px)', value: '26px' },
  { label: '2XL (30px)', value: '30px' },
];

/**
 * Converts legacy plain-text / escaped HTML / <font> tags into clean HTML
 * so existing posts open cleanly formatted inside the visual editor.
 */
function normalizeInitialHtml(raw: string): string {
  if (!raw) return '';
  const decoded = convertFontTagsToSpans(unescapeHtmlIfEncoded(raw)).trim();
  if (!decoded) return '';
  if (isHtmlBlogContent(decoded)) {
    return decoded;
  }
  return decoded
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, '<br />')}</p>`)
    .join('');
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your article content here...',
  minHeight = '240px',
  blogTools = false,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInternalChange = useRef(false);
  const savedRangeRef = useRef<Range | null>(null);

  const [selectedFontSize, setSelectedFontSize] = useState('16px');
  const [selectedBlock, setSelectedBlock] = useState('P');
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    ul: false,
    ol: false,
  });

  useEffect(() => {
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
      document.execCommand('styleWithCSS', false, 'false');
    } catch {
      // Ignore in unsupported browsers
    }
  }, []);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    const initial = normalizeInitialHtml(value);
    const normalized = blogTools ? sanitizeBlogHtml(initial) : initial;
    if (el.innerHTML !== normalized) {
      el.innerHTML = normalized;
      if (blogTools) {
        el.querySelectorAll<HTMLElement>('figure[data-blog-media]').forEach(figure => {
          figure.contentEditable = 'false';
          figure.tabIndex = 0;
        });
      }
    }
  }, [blogTools, value]);

  const saveSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }, []);

  const restoreSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || !savedRangeRef.current) return;
    sel.removeAllRanges();
    sel.addRange(savedRangeRef.current);
  }, []);

  const refreshToolbarState = useCallback(() => {
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
      });

      const block = (document.queryCommandValue('formatBlock') || 'P').toUpperCase().replace(/[<>]/g, '');
      setSelectedBlock(['P', 'H2', 'H3', 'BLOCKQUOTE'].includes(block) ? block : 'P');

      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
        const node = sel.anchorNode?.nodeType === Node.TEXT_NODE
          ? sel.anchorNode.parentElement
          : (sel.anchorNode as HTMLElement | null);
        if (node) {
          const px = Math.round(parseFloat(window.getComputedStyle(node).fontSize || '16'));
          const closest = FONT_SIZES.reduce((prev, curr) =>
            Math.abs(parseInt(curr.value, 10) - px) < Math.abs(parseInt(prev.value, 10) - px) ? curr : prev
          );
          setSelectedFontSize(closest.value);
        }
      }
    } catch {
      // Ignore queryCommand errors
    }
    saveSelection();
  }, [saveSelection]);

  const emitChange = useCallback(() => {
    if (!editorRef.current) return;
    const rawHtml = editorRef.current.innerHTML;
    const hasMedia = blogTools && Boolean(editorRef.current.querySelector('img, iframe, hr'));
    const isEmpty =
      rawHtml === '<br>' ||
      rawHtml === '<p><br></p>' ||
      rawHtml.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u200B/g, '').trim() === '';

    isInternalChange.current = true;
    const html = convertFontTagsToSpans(rawHtml.replace(/\u200B/g, ''));
    onChange(isEmpty && !hasMedia ? '' : blogTools ? sanitizeBlogHtml(html) : html);
  }, [blogTools, onChange]);

  const exec = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, commandValue);
    emitChange();
    refreshToolbarState();
  };

  /**
   * Applies explicit px font-size cleanly to the current selection,
   * overriding any nested legacy <span style="font-size: ..."> attributes.
   */
  const handleFontSizeChange = (sizePx: string) => {
    setSelectedFontSize(sizePx);
    if (!editorRef.current) return;

    editorRef.current.focus();
    restoreSelection();

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) return;

    if (range.collapsed) {
      document.execCommand('fontSize', false, '7');
      const fonts = editorRef.current.querySelectorAll('font[size="7"]');
      let lastSpan: HTMLSpanElement | null = null;
      fonts.forEach((f) => {
        const span = document.createElement('span');
        span.style.fontSize = sizePx;
        span.innerHTML = f.innerHTML || '\u200B';
        f.replaceWith(span);
        lastSpan = span;
      });
      if (lastSpan) {
        const nextRange = document.createRange();
        nextRange.selectNodeContents(lastSpan);
        nextRange.collapse(false);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        savedRangeRef.current = nextRange.cloneRange();
      }
    } else {
      document.execCommand('fontSize', false, '7');
      const markerFonts = editorRef.current.querySelectorAll('font[size="7"]');
      markerFonts.forEach((fontEl) => {
        fontEl.querySelectorAll<HTMLElement>('[style*="font-size"]').forEach((child) => {
          child.style.removeProperty('font-size');
          if (!child.getAttribute('style')?.trim()) {
            child.removeAttribute('style');
          }
        });

        const span = document.createElement('span');
        span.style.fontSize = sizePx;
        while (fontEl.firstChild) {
          span.appendChild(fontEl.firstChild);
        }
        fontEl.replaceWith(span);
      });
    }

    emitChange();
    refreshToolbarState();
  };

  const handleInsertLink = () => {
    saveSelection();
    const url = window.prompt('Enter URL (https://...)');
    if (url && url.trim()) {
      exec('createLink', url.trim());
    }
  };

  const handleClearFormatting = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    restoreSelection();
    document.execCommand('removeFormat', false);
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const container = sel.getRangeAt(0).commonAncestorContainer;
      const el = container.nodeType === Node.TEXT_NODE ? container.parentElement : (container as HTMLElement);
      if (el && el !== editorRef.current && editorRef.current.contains(el)) {
        el.removeAttribute('style');
      }
    }
    emitChange();
    refreshToolbarState();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented) return;
    const htmlData = e.clipboardData.getData('text/html');
    if (htmlData) {
      e.preventDefault();
      const bodyMatch = htmlData.match(/<body[^>]*>([\s\S]*)<\/body>/i);
      const rawSnippet = bodyMatch ? bodyMatch[1] : htmlData;
      const cleaned = sanitizeInlineStyles(
        rawSnippet
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/\sclass\s*=\s*"[^"]*"/gi, '')
      );
      document.execCommand('insertHTML', false, blogTools ? sanitizeBlogHtml(cleaned) : cleaned);
      emitChange();
    }
  };

  const btnClass = (active?: boolean) =>
    `p-1.5 rounded-lg transition cursor-pointer flex items-center justify-center ${
      active
        ? 'bg-jadmaa-red text-white shadow-2xs'
        : 'text-gray-700 hover:bg-gray-200/80 hover:text-gray-900'
    }`;

  return (
    <div className="border border-gray-300 rounded-xl overflow-hidden bg-white focus-within:border-jadmaa-red transition">
      {/* MS Word-Style Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-50 border-b border-gray-200">
        {/* Structure / Heading Selector */}
        <select
          aria-label="Text block format"
          value={selectedBlock}
          onChange={(e) => {
            setSelectedBlock(e.target.value);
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
          value={selectedFontSize}
          onChange={(e) => handleFontSizeChange(e.target.value)}
          className="px-2 py-1 text-xs font-semibold bg-white border border-gray-300 rounded-lg text-gray-700 focus:outline-none cursor-pointer"
        >
          {FONT_SIZES.map((fs) => (
            <option key={fs.value} value={fs.value}>
              {fs.label}
            </option>
          ))}
        </select>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Text Formatting */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('bold')}
          className={btnClass(activeFormats.bold)}
          title="Bold (Ctrl+B)"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('italic')}
          className={btnClass(activeFormats.italic)}
          title="Italic (Ctrl+I)"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('underline')}
          className={btnClass(activeFormats.underline)}
          title="Underline (Ctrl+U)"
        >
          <Underline className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('strikeThrough')}
          className={btnClass(activeFormats.strikeThrough)}
          title="Strikethrough"
        >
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
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyLeft')} className={btnClass()} title="Align Left">
          <AlignLeft className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyCenter')} className={btnClass()} title="Align Center">
          <AlignCenter className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyRight')} className={btnClass()} title="Align Right">
          <AlignRight className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyFull')} className={btnClass()} title="Justify">
          <AlignJustify className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Lists & Quote */}
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertUnorderedList')} className={btnClass(activeFormats.ul)} title="Bulleted List">
          <List className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertOrderedList')} className={btnClass(activeFormats.ol)} title="Numbered List">
          <ListOrdered className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('formatBlock', 'BLOCKQUOTE')} className={btnClass()} title="Quote">
          <Quote className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleInsertLink} className={btnClass()} title="Insert Link">
          <Link2 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Clear Formatting & Undo */}
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleClearFormatting} className={btnClass()} title="Clear Formatting">
          <RemoveFormatting className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('undo')} className={btnClass()} title="Undo">
          <Undo2 className="w-4 h-4" />
        </button>
        {blogTools && (
          <>
            <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => exec('redo')} className={btnClass()} title="Redo">
              <Redo2 className="w-4 h-4" />
            </button>
            <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => exec('insertHorizontalRule')} className={btnClass()} title="Insert divider">
              <span className="px-1 text-xs font-bold">Divider</span>
            </button>
          </>
        )}
      </div>

      {blogTools && <BlogMediaControls editor={editorRef} selection={savedRangeRef} onChange={emitChange} />}

      {/* Editable Content Surface */}
      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-label={blogTools ? "Blog article body" : "Rich text content"}
        aria-multiline="true"
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        onKeyUp={refreshToolbarState}
        onMouseUp={refreshToolbarState}
        onPaste={handlePaste}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="jadmaa-article-content jadmaa-editor-content max-h-[520px] overflow-y-auto p-4 text-sm text-gray-800 leading-relaxed focus:outline-none prose prose-sm max-w-none [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_u]:underline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-jadmaa-red [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-gray-600 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-jadmaa-red [&_a]:underline"
      />
    </div>
  );
};

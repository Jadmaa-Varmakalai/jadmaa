import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Crop, ImagePlus, MoveHorizontal, Play, Trash2 } from 'lucide-react';
import { fetchApi } from '../../lib/api/apiClient';
import { blogEmbedUrl, blogImageUrl } from '../../utils/blogMediaRules';
import { ImageCropModal } from './ImageCropModal';

type Alignment = 'left' | 'center' | 'right';
type ImageDetails = { width: number; align: Alignment; alt: string; caption: string };
interface Props {
  editor: RefObject<HTMLDivElement | null>;
  selection: RefObject<Range | null>;
  onChange: () => void;
}

const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const maxBytes = 10 * 1024 * 1024;

async function imageData(file: File) {
  if (!acceptedTypes.includes(file.type) || file.size > maxBytes) {
    throw new Error('Choose a JPEG, PNG, WebP or AVIF image under 10 MB.');
  }
  const source = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1800 / Math.max(source.width, source.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not prepare this image.');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', .88);
  } finally { source.close(); }
}

async function uploadImage(data: string) {
  if (!/^data:image\/(?:webp|png|jpeg);base64,/.test(data)) throw new Error('Could not prepare a supported image.');
  const res = await fetchApi<{ success: boolean; data?: { url?: string } }>('/upload', {
    method: 'POST',
    body: JSON.stringify({ image: data, filename: 'blog-inline.' + (data.startsWith('data:image/webp') ? 'webp' : 'png') }),
  });
  const src = blogImageUrl(res.data?.url || '');
  if (!res.success || !src) throw new Error('Image upload did not complete. Try again before saving.');
  return src;
}

function editorFigure(kind: 'image' | 'video') {
  const figure = document.createElement('figure');
  figure.dataset.blogMedia = kind;
  figure.dataset.blogAlign = 'center';
  figure.contentEditable = 'false';
  figure.tabIndex = 0;
  return figure;
}

export function BlogMediaControls({ editor, selection, onChange }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const replacement = useRef<HTMLElement | null>(null);
  const activeRef = useRef<HTMLElement | null>(null);
  const busyRef = useRef(false);
  const activeTask = useRef(true);
  const [kind, setKind] = useState<'image' | 'video' | null>(null);
  const [details, setDetails] = useState<ImageDetails>({ width: 100, align: 'center', alt: '', caption: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [crop, setCrop] = useState<{ url: string; target: HTMLElement } | null>(null);
  const [addVideo, setAddVideo] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');

  const select = (node: HTMLElement | null) => {
    activeRef.current?.removeAttribute('data-editor-selected');
    activeRef.current = node;
    if (!node) { setKind(null); return; }
    node.setAttribute('data-editor-selected', 'true');
    setKind(node.dataset.blogMedia === 'video' ? 'video' : 'image');
    setDetails({
      width: Number.parseInt(node.style.width, 10) || 100,
      align: (['left', 'center', 'right'].includes(node.dataset.blogAlign || '') ? node.dataset.blogAlign : 'center') as Alignment,
      alt: node.querySelector('img')?.getAttribute('alt') || '',
      caption: node.querySelector('figcaption')?.textContent || '',
    });
  };

  const placeFigure = (figure: HTMLElement, range: Range | null) => {
    const root = editor.current;
    if (!root) return;
    root.focus();
    const sel = window.getSelection();
    if (!sel) return;
    if (!range || !root.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(root);
      range.collapse(false);
    }
    sel.removeAllRanges();
    sel.addRange(range);
    const id = 'media-' + crypto.randomUUID();
    figure.id = id;
    if (!document.execCommand('insertHTML', false, figure.outerHTML + '<p><br></p>')) {
      throw new Error('Click in a paragraph and try inserting the media again.');
    }
    const inserted = root.querySelector<HTMLElement>('#' + id);
    inserted?.removeAttribute('id');
    select(inserted || null);
    onChange();
  };

  const performUpload = async (file: File, target: HTMLElement | null, range: Range | null) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const src = await uploadImage(await imageData(file));
      if (!activeTask.current) return;
      const existing = target && editor.current?.contains(target) ? target.querySelector('img') : null;
      if (existing) {
        existing.src = src;
        select(target);
        onChange();
      } else {
        const figure = editorFigure('image');
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        figure.append(img);
        placeFigure(figure, range);
      }
      setNotice('Image inserted. Select it to resize, crop or add a caption.');
    } catch (err) {
      if (activeTask.current) setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      busyRef.current = false;
      if (activeTask.current) setBusy(false);
    }
  };

  // Capture a paste/drop before the browser can insert a transient blob or navigate away.
  useEffect(() => {
    const root = editor.current;
    activeTask.current = true;
    if (!root) return;
    const onPointer = (e: Event) => {
      const target = e.target instanceof Element ? e.target.closest<HTMLElement>('figure[data-blog-media]') : null;
      select(target && root.contains(target) ? target : null);
    };
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files || []).find(f => f.type.startsWith('image/'));
      if (!file) return;
      e.preventDefault();
      e.stopPropagation();
      void performUpload(file, null, selection.current?.cloneRange() || null);
    };
    const dragOver = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    const onDrop = (e: DragEvent) => {
      const files = e.dataTransfer?.files;
      if (!files?.length) return;
      e.preventDefault();
      e.stopPropagation();
      const range = document.caretRangeFromPoint?.(e.clientX, e.clientY) || selection.current?.cloneRange() || null;
      void performUpload(files[0], null, range);
    };
    root.addEventListener('click', onPointer);
    root.addEventListener('focusin', onPointer);
    root.addEventListener('paste', onPaste, true);
    root.addEventListener('dragover', dragOver);
    root.addEventListener('drop', onDrop, true);
    return () => {
      activeTask.current = false;
      root.removeEventListener('click', onPointer);
      root.removeEventListener('focusin', onPointer);
      root.removeEventListener('paste', onPaste, true);
      root.removeEventListener('dragover', dragOver);
      root.removeEventListener('drop', onDrop, true);
    };
    // The editor node and selection refs are stable for an editing session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, selection]);

  const changeDetails = (next: ImageDetails) => {
    const figure = activeRef.current;
    if (!figure || !editor.current?.contains(figure)) { select(null); return; }
    setDetails(next);
    figure.dataset.blogAlign = next.align;
    figure.style.width = next.width + '%';
    const img = figure.querySelector('img');
    if (img) img.alt = next.alt;
    const oldCaption = figure.querySelector('figcaption');
    if (next.caption.trim()) {
      const caption = oldCaption || document.createElement('figcaption');
      caption.textContent = next.caption;
      if (!oldCaption) figure.append(caption);
    } else oldCaption?.remove();
    onChange();
  };

  const filePicker = (target: HTMLElement | null) => {
    replacement.current = target;
    fileInput.current?.click();
  };

  const insertVideo = () => {
    const src = blogEmbedUrl(videoUrl);
    if (!src) { setError('Paste a valid HTTPS YouTube video link.'); return; }
    try {
      const figure = editorFigure('video');
      const iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.title = 'YouTube video';
      iframe.loading = 'lazy';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      figure.append(iframe);
      placeFigure(figure, selection.current?.cloneRange() || null);
      setError('');
      setAddVideo(false);
      setVideoUrl('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not insert video.'); }
  };

  const control = 'inline-flex min-h-8 items-center gap-1.5 rounded-md border border-[#E8DDD0] bg-white px-2.5 text-xs font-semibold text-[#2B2521] hover:bg-[#FAF6F0] disabled:opacity-60';
  return (
    <div className="space-y-2 border-b border-[#E8DDD0] bg-[#FAF6F0] p-2.5" aria-label="Article media">
      <input ref={fileInput} type="file" accept={acceptedTypes.join(',')} hidden
        onChange={e => {
          const file = e.target.files?.[0];
          if (file) void performUpload(file, replacement.current, selection.current?.cloneRange() || null);
          e.currentTarget.value = '';
        }} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={control} disabled={busy} onMouseDown={e => e.preventDefault()} onClick={() => filePicker(null)}>
          <ImagePlus size={15} aria-hidden="true" />{busy ? 'Uploading…' : 'Insert image'}
        </button>
        <button type="button" className={control} onMouseDown={e => e.preventDefault()} onClick={() => setAddVideo(x => !x)}>
          <Play size={14} aria-hidden="true" /> Embed YouTube
        </button>
        <span className="text-xs text-[#66574C]">Insert at your cursor, or drop in an image.</span>
      </div>
      {addVideo && (
        <div className="flex flex-wrap gap-2">
          <input type="url" aria-label="YouTube video URL" placeholder="https://www.youtube.com/watch?v=…"
            className="min-w-44 flex-1 rounded border border-[#E8DDD0] bg-white px-2 py-1.5 text-xs" value={videoUrl}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); insertVideo(); } }} onChange={e => setVideoUrl(e.target.value)} />
          <button type="button" className={control} onClick={insertVideo}>Insert video</button>
        </div>
      )}
      {kind && (
        <div className="flex flex-col gap-2 rounded-lg border border-[#E8DDD0] bg-white p-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {kind === 'image' && <>
              <label className="flex items-center gap-1.5 font-semibold">
                <MoveHorizontal size={15} aria-hidden="true" /> Image width
                <input aria-label="Image width" type="range" min="25" max="100" step="5" value={details.width}
                  onChange={e => changeDetails({ ...details, width: Number(e.target.value) })} />
                <span className="w-9">{details.width}%</span>
              </label>
              <button type="button" disabled={busy} className={control} onClick={() => {
                const target = activeRef.current;
                const url = target?.querySelector('img')?.getAttribute('src');
                if (target && url) setCrop({ url, target });
              }}><Crop size={15} aria-hidden="true" /> Crop / adjust</button>
              <button type="button" disabled={busy} className={control} onClick={() => filePicker(activeRef.current)}>Replace</button>
            </>}
            <button type="button" className={control} aria-label="Remove selected media" onClick={() => {
              activeRef.current?.remove(); select(null); onChange();
            }}><Trash2 size={14} aria-hidden="true" /> Remove</button>
          </div>
          {kind === 'image' && <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <label className="grid gap-1">Alt text
              <input className="min-w-0 rounded border border-[#E8DDD0] p-1.5" maxLength={220}
                value={details.alt} onChange={e => changeDetails({ ...details, alt: e.target.value })} />
            </label>
            <label className="grid gap-1">Caption
              <input className="min-w-0 rounded border border-[#E8DDD0] p-1.5" maxLength={500}
                value={details.caption} onChange={e => changeDetails({ ...details, caption: e.target.value })} />
            </label>
            <label className="grid gap-1">Image alignment
              <select className="rounded border border-[#E8DDD0] p-1.5" value={details.align}
                onChange={e => changeDetails({ ...details, align: e.target.value as Alignment })}>
                <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
              </select>
            </label>
          </div>}
        </div>
      )}
      {error && <p role="alert" className="m-0 text-xs text-red-800">{error}</p>}
      {notice && !error && <p role="status" className="m-0 text-xs text-[#66574C]">{notice}</p>}
      {crop && createPortal(
        <ImageCropModal isOpen imageUrl={crop.url} title="Crop article image" aspectRatioPreset="1:1" useSameOriginProxy={false} onClose={() => setCrop(null)}
          onSave={async data => {
            const src = await uploadImage(data);
            if (!editor.current?.contains(crop.target)) return;
            const img = crop.target.querySelector('img');
            if (img) { img.src = src; select(crop.target); onChange(); }
          }} />,
        document.body
      )}
    </div>
  );
}

import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  Move, 
  Crop, 
  ArrowUp, 
  Sliders,
  Check
} from 'lucide-react';

type CropAspect = '16:9' | '3:2' | '4:3' | '4:5' | '1:1' | 'contain';

interface ImageCropModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  onSave: (croppedUrl: string) => Promise<void> | void;
  title?: string;
  aspectRatioPreset?: CropAspect;
  preserveTransparency?: boolean;
  useSameOriginProxy?: boolean;
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  onSave,
  title = 'Adjust & Crop Image',
  aspectRatioPreset = '16:9',
  useSameOriginProxy = true,
  preserveTransparency = false
}) => {
  const [aspectPreset, setAspectPreset] = useState<CropAspect>(aspectRatioPreset);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [detectedBg, setDetectedBg] = useState('#FAF6F0');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; start: typeof pan } | null>(null);
  const clamp = (value: number) => Math.max(-1, Math.min(1, value));

  // Ratio mapping
  const targetRatio = aspectPreset === '16:9' ? 16 / 9
    : aspectPreset === '3:2' ? 3 / 2
    : aspectPreset === '4:3' ? 4 / 3
    : aspectPreset === '4:5' ? 4 / 5
    : aspectPreset === '1:1' ? 1
    : 16 / 9; // 'contain' fits inside standard 16:9 banner container

  const exportWidth = 1200;
  const exportHeight = Math.round(exportWidth / targetRatio);
  const contain = aspectPreset === 'contain';
  const turned = rotation % 180 !== 0;
  const naturalWidth = imgElement?.naturalWidth || 1;
  const naturalHeight = imgElement?.naturalHeight || 1;
  const widthScale = exportWidth / (turned ? naturalHeight : naturalWidth);
  const heightScale = exportHeight / (turned ? naturalWidth : naturalHeight);
  const scale = contain ? Math.min(widthScale, heightScale) : Math.max(widthScale, heightScale) * zoom;
  const drawnWidth = naturalWidth * scale;
  const drawnHeight = naturalHeight * scale;
  const travelX = contain ? 0 : Math.max(0, ((turned ? drawnHeight : drawnWidth) - exportWidth) / 2);
  const travelY = contain ? 0 : Math.max(0, ((turned ? drawnWidth : drawnHeight) - exportHeight) / 2);

  useEffect(() => {
    if (!isOpen || !imageUrl) return;
    let active = true;
    setImgElement(null);
    setLoadFailed(false);
    setDetectedBg('#FAF6F0');
    setAspectPreset(aspectRatioPreset);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    drag.current = null;

    const load = (url: string, onError: () => void) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!active) return;
        setImgElement(img);
        const sample = document.createElement('canvas');
        sample.width = sample.height = 1;
        try {
          const ctx = sample.getContext('2d');
          ctx?.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
          const pixel = ctx?.getImageData(0, 0, 1, 1).data;
          if (pixel && pixel[3] > 0) setDetectedBg(`rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`);
        } catch { /* Keep the default backdrop. */ }
      };
      img.onerror = () => { if (active) onError(); };
      img.src = url;
    };
    const fail = () => setLoadFailed(true);
    if (useSameOriginProxy && /^https?:\/\//.test(imageUrl)) {
      load(`/api/v1/blogs/optimized-image?url=${encodeURIComponent(imageUrl)}&w=1600&format=webp&q=95`, () => load(imageUrl, fail));
    } else {
      load(imageUrl, fail);
    }
    return () => { active = false; };
  }, [imageUrl, useSameOriginProxy, aspectRatioPreset, isOpen]);

  // Preview and export use the very same pixels. Never pre-crop the source
  // with object-fit before dragging; the frame clips the positioned original.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, exportWidth, exportHeight);
    if (!imgElement) return;
    if (!preserveTransparency) {
      ctx.fillStyle = detectedBg;
      ctx.fillRect(0, 0, exportWidth, exportHeight);
    }
    ctx.save();
    ctx.translate(exportWidth / 2 + pan.x * travelX, exportHeight / 2 + pan.y * travelY);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.drawImage(imgElement, -drawnWidth / 2, -drawnHeight / 2, drawnWidth, drawnHeight);
    ctx.restore();
  }, [isOpen, imgElement, exportWidth, exportHeight, preserveTransparency, detectedBg, pan, travelX, travelY, rotation, drawnWidth, drawnHeight]);

  const handleApplyCrop = async () => {
    if (!imgElement || !canvasRef.current) return;
    setIsSaving(true);
    try {
      await onSave(canvasRef.current.toDataURL('image/webp', 0.92));
      onClose();
    } catch (err) {
      console.error('Crop application failed:', err);
      alert('Failed to crop image. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in text-left">
      <div 
        className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-[#E8DDD0] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-[#2B2521]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8DDD0] flex items-center justify-between bg-[#FAF6F0] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#B12B2B] text-white flex items-center justify-center">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-base sm:text-lg text-[#2B2521] leading-tight">
                {title}
              </h2>
              <p className="text-[11px] text-[#5C5148]">
                Choose a frame size, then drag the original image to show the part you want. The preview is what gets saved.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5C5148] hover:text-[#2B2521] hover:bg-black/5 transition cursor-pointer"
            type="button"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-5">
          {/* Aspect Ratio Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF6F0] p-3 rounded-xl border border-[#E8DDD0]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5C5148]">
              <Sliders className="w-3.5 h-3.5 text-[#B12B2B]" />
              <span>Aspect Ratio:</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'contain', label: 'Fit Full Image (No Crop)' },
                  { id: '16:9', label: '16:9 (Wide)' },
                  { id: '3:2', label: '3:2 (Landscape)' },
                  { id: '4:3', label: '4:3 (Classic)' },
                  { id: '4:5', label: '4:5 (Portrait)' },
                  { id: '1:1', label: '1:1 (Square)' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  aria-pressed={aspectPreset === preset.id}
                  type="button"
                  onClick={() => setAspectPreset(preset.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    aspectPreset === preset.id
                      ? 'bg-[#B12B2B] text-white shadow-xs'
                      : 'bg-white text-[#5C5148] hover:text-[#2B2521] border border-[#E8DDD0]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Crop Canvas Viewport */}
          <div className="flex flex-col items-center">
            <div
              aria-label="Image crop frame. Drag or use arrow keys to reposition."
              tabIndex={contain ? -1 : 0}
              onPointerDown={(event) => {
                if (contain || !imgElement || !event.isPrimary || event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: pan };
              }}
              onPointerMove={(event) => {
                const start = drag.current;
                if (start?.id !== event.pointerId) return;
                const rect = event.currentTarget.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                setPan({
                  x: travelX ? clamp(start.start.x + (event.clientX - start.x) * exportWidth / rect.width / travelX) : start.start.x,
                  y: travelY ? clamp(start.start.y + (event.clientY - start.y) * exportHeight / rect.height / travelY) : start.start.y,
                });
              }}
              onLostPointerCapture={() => { drag.current = null; }}
              onKeyDown={(event) => {
                const dx = event.key === 'ArrowLeft' ? -.1 : event.key === 'ArrowRight' ? .1 : 0;
                const dy = event.key === 'ArrowUp' ? -.1 : event.key === 'ArrowDown' ? .1 : 0;
                if (contain || (!dx && !dy)) return;
                event.preventDefault();
                setPan((prev) => ({ x: clamp(prev.x + dx), y: clamp(prev.y + dy) }));
              }}
              style={{ aspectRatio: `${exportWidth} / ${exportHeight}`, backgroundColor: detectedBg }}
              className={`relative w-full max-w-[640px] overflow-hidden rounded-xl outline-2 outline-dashed outline-[#B12B2B] select-none shadow-inner ${contain ? '' : 'touch-none cursor-grab active:cursor-grabbing'}`}
            >
              <canvas ref={canvasRef} width={exportWidth} height={exportHeight}
                aria-label="Crop preview" className="absolute inset-0 h-full w-full pointer-events-none" />
              {!imgElement && (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-[#5C5148]" role="status">
                  {loadFailed ? 'Could not load the original image.' : 'Loading original image...'}
                </div>
              )}

              {/* Grid overlay for alignment guides */}
              {aspectPreset !== 'contain' && (
                <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-white/20">
                  <div className="border-r border-b border-white/15" />
                  <div className="border-r border-b border-white/15" />
                  <div className="border-b border-white/15" />
                  <div className="border-r border-b border-white/15" />
                  <div className="border-r border-b border-white/15" />
                  <div className="border-b border-white/15" />
                  <div className="border-r border-white/15" />
                  <div className="border-r border-white/15" />
                  <div />
                </div>
              )}

              {/* Pan tip badge */}
              <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-semibold px-2 py-0.5 rounded pointer-events-none flex items-center gap-1">
                <Move className="w-3 h-3" />
                <span>{contain ? 'Full image visible' : 'Drag to reposition image'}</span>
              </div>
            </div>
          </div>

          {/* Alignment & Zoom Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF6F0] p-4 rounded-xl border border-[#E8DDD0]">
            {/* Quick Position Alignments */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#5C5148] block">
                Quick Vertical Alignment:
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={contain || !travelY}
                  onClick={() => setPan((prev) => ({ ...prev, y: 1 }))}
                  className="flex-1 py-1.5 px-2 bg-white hover:bg-gray-50 border border-[#E8DDD0] rounded-lg text-xs font-semibold text-[#2B2521] flex items-center justify-center gap-1 cursor-pointer"
                  title="Shift view to show top of image (faces/heads)"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-[#B12B2B]" />
                  <span>Focus Top</span>
                </button>
                <button
                  type="button"
                  disabled={contain}
                  onClick={() => setPan({ x: 0, y: 0 })}
                  className="flex-1 py-1.5 px-2 bg-white hover:bg-gray-50 border border-[#E8DDD0] rounded-lg text-xs font-semibold text-[#2B2521] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Center</span>
                </button>
                <button
                  type="button"
                  disabled={contain || !travelY}
                  onClick={() => setPan((prev) => ({ ...prev, y: -1 }))}
                  className="flex-1 py-1.5 px-2 bg-white hover:bg-gray-50 border border-[#E8DDD0] rounded-lg text-xs font-semibold text-[#2B2521] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Focus Bottom</span>
                </button>
              </div>
            </div>

            {/* Zoom Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#5C5148]">
                <span>Zoom Scale:</span>
                <span>{(contain ? 1 : zoom).toFixed(1)}x</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={contain}
                  onClick={() => setZoom((z) => Math.max(1, z - 0.2))}
                  className="p-1 rounded bg-white border border-[#E8DDD0] hover:bg-gray-50 text-[#5C5148] cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  aria-label="Zoom"
                  disabled={contain}
                  min="1"
                  max="3"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-[#B12B2B] cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={contain}
                  onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
                  className="p-1 rounded bg-white border border-[#E8DDD0] hover:bg-gray-50 text-[#5C5148] cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="p-1 rounded bg-white border border-[#E8DDD0] hover:bg-gray-50 text-[#5C5148] cursor-pointer"
                  title="Rotate 90 degrees"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#E8DDD0] bg-white flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#5C5148] hover:text-[#2B2521] rounded-xl hover:bg-gray-100 transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isSaving || !imgElement}
            onClick={handleApplyCrop}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B12B2B] hover:bg-[#8F2020] text-white text-xs sm:text-sm font-bold shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Applying & Optimizing...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Save &amp; Apply Image</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};


import React, { useMemo } from 'react';
import { ResponsiveImage } from './ResponsiveImage';

export interface BlogCoverTemplateProps {
  title: string;
  imageUrl?: string | null;
  priority?: boolean;
  className?: string;
  variant?: 'card' | 'detail';
}

/**
 * BlogCoverTemplate — Single container-proportional 16:9 split-card cover used identically
 * inside blog posts and outside `/blog` cover cards across mobile and desktop.
 */
export const BlogCoverTemplate: React.FC<BlogCoverTemplateProps> = ({
  title,
  imageUrl,
  priority = false,
  className = '',
}) => {
  const fallbackThumbnail = '/images/course-basic.jpg';
  const logoSrc = '/logo.png';
  const imageSrc = imageUrl && imageUrl.trim() ? imageUrl.trim() : fallbackThumbnail;

  // Blog title allowed up to 50 characters
  const displayTitle = useMemo(() => {
    const raw = (title || '').trim();
    if (raw.length <= 50) return raw;
    if (typeof Intl !== 'undefined' && (Intl as any).Segmenter) {
      try {
        const segmenter = new (Intl as any).Segmenter('ta', { granularity: 'grapheme' });
        const graphemes = Array.from(segmenter.segment(raw), (s: any) => s.segment);
        if (graphemes.length <= 50) return raw;
        return graphemes.slice(0, 50).join('').trim();
      } catch (_) {}
    }
    return raw.slice(0, 50).trim();
  }, [title]);

  const titleLength = displayTitle.length;
  const titleFontSize = useMemo(() => {
    if (titleLength <= 24) return 'text-[clamp(8.5px,2.7cqw,18px)]';
    if (titleLength <= 36) return 'text-[clamp(8px,2.45cqw,16px)]';
    return 'text-[clamp(7.5px,2.25cqw,14.5px)]';
  }, [titleLength]);

  return (
    <div
      style={{ containerType: 'inline-size' }}
      className={`w-full aspect-[16/9] flex overflow-hidden rounded-xl sm:rounded-2xl border border-[#E8DDD0] bg-white shadow-2xs ${className}`}
    >
      {/* LEFT (50%) — Thumbnail Artwork */}
      <div className="w-1/2 h-full overflow-hidden bg-[#FAF6F0] flex items-center justify-center relative">
        <ResponsiveImage
          src={imageSrc}
          alt={title}
          priority={priority}
          width={640}
          height={360}
          aspectRatio="1/1"
          isBlog={true}
          sizes="(max-width: 640px) 48vw, (max-width: 1024px) 35vw, 420px"
          className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
          fallbackSrc={fallbackThumbnail}
          wrapperClassName="w-full h-full"
        />
      </div>

      {/* RIGHT (50%) — Container-Proportional Title, Enlarged Uncropped Logo & Split-Color Tagline */}
      <div className="w-1/2 h-full bg-white flex flex-col justify-between items-center text-center overflow-hidden border-l border-[#E8DDD0] px-[2.6cqw] pt-[2.8cqw] pb-[2cqw]">
        {/* 1. Top Zone: Topic Title */}
        <div className="w-full flex flex-col justify-start items-center text-center shrink-0 px-[1cqw]">
          <div className={`text-[#2B2521] ${titleFontSize} font-bold leading-[1.26] text-center break-words`}>
            {displayTitle}
          </div>
        </div>

        {/* 2. Middle Zone: Enlarged Logo extending closer to tagline without clipping */}
        <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center px-[2cqw] pt-[1.5cqw] pb-[0.5cqw]">
          <img
            src={logoSrc}
            alt="JADMAA Varmakalai"
            className="h-full w-auto max-w-[90%] max-h-full object-contain mx-auto"
            loading={priority ? 'eager' : 'lazy'}
          />
        </div>

        {/* 3. Bottom Zone: Tagline nudged slightly down with tight vertical spacing */}
        <div className="w-full max-w-full px-[0.8cqw] pb-[0.6cqw] text-center box-border shrink-0">
          <span className="text-[clamp(5.6px,1.7cqw,10.5px)] font-bold uppercase tracking-[0.03em] whitespace-nowrap leading-none block">
            <span className="text-red-600">ANCIENT POWER.</span>{' '}
            <span className="text-neutral-950">MODERN TRAINING.</span>
          </span>
        </div>
      </div>
    </div>
  );
};

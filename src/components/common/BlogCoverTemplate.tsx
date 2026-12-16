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
 * BlogCoverTemplate — Unified 16:9 split-card cover used for both
 * inside-blog headers (`variant="detail"`) and outside `/blog` cards (`variant="card"`).
 */
export const BlogCoverTemplate: React.FC<BlogCoverTemplateProps> = ({
  title,
  imageUrl,
  priority = false,
  className = '',
  variant = 'detail',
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
    if (variant === 'card') {
      if (titleLength <= 24) return 'text-[10.5px] sm:text-[10px] lg:text-[9px] xl:text-[10px]';
      if (titleLength <= 36) return 'text-[9.5px] sm:text-[9px] lg:text-[8.5px] xl:text-[9.5px]';
      return 'text-[9px] sm:text-[8.5px] lg:text-[8px] xl:text-[8.5px]';
    }
    if (titleLength <= 24) return 'text-[11px] sm:text-[15px] md:text-[18px]';
    if (titleLength <= 36) return 'text-[10px] sm:text-[13.5px] md:text-[16px]';
    return 'text-[9.5px] sm:text-[12.5px] md:text-[14.5px]';
  }, [titleLength, variant]);

  const isCard = variant === 'card';

  return (
    <div
      className={`w-full aspect-[16/9] flex overflow-hidden rounded-xl sm:rounded-2xl border border-[#E8DDD0] bg-white shadow-2xs ${className}`}
    >
      {/* LEFT (50%) — Thumbnail Artwork */}
      <div className="w-1/2 h-full overflow-hidden bg-[#FAF6F0] flex items-center justify-center relative">
        <ResponsiveImage
          src={imageSrc}
          alt={title}
          priority={priority}
          width={isCard ? 340 : 640}
          height={isCard ? 191 : 360}
          aspectRatio="1/1"
          isBlog={true}
          sizes={
            isCard
              ? '(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 220px'
              : '(max-width: 640px) 50vw, (max-width: 1024px) 45vw, 420px'
          }
          className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
          fallbackSrc={fallbackThumbnail}
          wrapperClassName="w-full h-full"
        />
      </div>

      {/* RIGHT (50%) — Normal-Sized Topic Title + Large Logo + Nudged-Down Two-Tone Tagline */}
      <div
        className={`w-1/2 h-full bg-white flex flex-col justify-between items-center text-center overflow-hidden border-l border-[#E8DDD0] ${
          isCard ? 'px-2 pt-2 pb-1.5 sm:px-2.5 sm:pt-2.5 sm:pb-1.5' : 'px-2.5 pt-2.5 pb-1.5 sm:px-5 sm:pt-3.5 sm:pb-2'
        }`}
      >
        {/* 1. Top Zone: Topic Title (uses div so global section p rules never inflate it) */}
        <div
          className={`w-full flex flex-col justify-start items-center text-center shrink-0 ${
            isCard ? 'pt-0.5 px-0.5' : 'pt-1 sm:pt-2 px-1 sm:px-2'
          }`}
        >
          <div className={`text-[#2B2521] ${titleFontSize} font-bold leading-[1.25] text-center break-words`}>
            {displayTitle}
          </div>
        </div>

        {/* 2. Middle Zone: Noticeably Enlarged Logo reaching closer to tagline with zero clipping */}
        <div
          className={`flex-1 min-h-0 w-full flex flex-col items-center justify-center ${
            isCard ? 'px-1.5 pt-1 pb-0.5' : 'px-2 pt-1.5 pb-0.5'
          }`}
        >
          <img
            src={logoSrc}
            alt="JADMAA Varmakalai"
            className={
              isCard
                ? 'h-full max-h-[82px] sm:max-h-[78px] lg:max-h-[72px] xl:max-h-[76px] 2xl:max-h-[82px] w-auto max-w-[90%] object-contain mx-auto'
                : 'h-full max-h-[86px] sm:max-h-[125px] md:max-h-[155px] w-auto max-w-[88%] object-contain mx-auto'
            }
            loading={priority ? 'eager' : 'lazy'}
          />
        </div>

        {/* 3. Bottom Zone: Tagline nudged slightly down with tight vertical spacing */}
        <div className="w-full max-w-full px-1 pb-1 text-center box-border shrink-0">
          <span
            className={`font-bold uppercase whitespace-nowrap leading-none block ${
              isCard
                ? 'text-[6px] sm:text-[6.5px] lg:text-[5.5px] xl:text-[5.8px] 2xl:text-[6.5px] tracking-[0.01em]'
                : 'text-[6.5px] sm:text-[8.5px] md:text-[10px] tracking-[0.03em] sm:tracking-[0.07em]'
            }`}
          >
            <span className="text-red-600">ANCIENT POWER.</span>{' '}
            <span className="text-neutral-950">MODERN TRAINING.</span>
          </span>
        </div>
      </div>
    </div>
  );
};

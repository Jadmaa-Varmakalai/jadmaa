import React, { useMemo } from 'react';
import { ResponsiveImage } from './ResponsiveImage';

export interface BlogCoverTemplateProps {
  title: string;
  imageUrl?: string | null;
  priority?: boolean;
  className?: string;
}

/**
 * BlogCoverTemplate — Inside Blog Header matching the exact BlogCard visual style and framing.
 *
 * Aspect Ratio:
 *   Locked to `aspect-[340/205]` (the exact ratio of the BlogCard visual panel: 340px width by 205px height).
 *   This guarantees that the left artwork half always has the exact 170:205 aspect ratio as the BlogCard,
 *   so the photo displays the EXACT same visual framing, content, and composition with zero unwanted cropping.
 *
 * Structure:
 *   LEFT  (50%) — Thumbnail Artwork (Cream Background #FAF6F0, object-cover object-center).
 *   RIGHT (50%) — White background:
 *                 1. Blog title at the top (up to 50 characters, auto-wrapping, bold, charcoal)
 *                 2. Centered JADMAA logo
 *                 3. "JADMAA VARMAKALAI" branding
 *                 4. "Ancient Power. Modern Training." tagline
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

  // Blog title allowed up to 50 characters (matches exact BlogCard rule)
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

  // Standardized dynamic title font size based on title length:
  // Guarantees up to 50 characters (including long Tamil and English titles) fit cleanly
  // across mobile, tablet, and laptop screens without being cut off by line clamping.
  const titleLength = displayTitle.length;
  const titleFontSize = useMemo(() => {
    if (titleLength <= 24) return 'text-[13px] sm:text-[16px] md:text-[19px]';
    if (titleLength <= 36) return 'text-[11.5px] sm:text-[14.5px] md:text-[17px]';
    return 'text-[10px] sm:text-[13px] md:text-[15.5px]';
  }, [titleLength]);

  return (
    <div
      className={`w-full aspect-[340/205] flex overflow-hidden rounded-xl sm:rounded-2xl border border-[#E8DDD0] bg-white shadow-2xs ${className}`}
    >
      {/* LEFT — Thumbnail Artwork (Cream Background, Exact BlogCard Ratio & Framing) */}
      <div className="w-1/2 h-full overflow-hidden bg-[#FAF6F0] flex items-center justify-center relative">
        <ResponsiveImage
          src={imageSrc}
          alt={title}
          priority={priority}
          width={640}
          height={410}
          aspectRatio="1/1"
          isBlog={true}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 45vw, 420px"
          className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
          fallbackSrc={fallbackThumbnail}
          wrapperClassName="w-full h-full"
        />
      </div>

      {/* RIGHT — 3-Zone Blog Title + Logo + Brand Text + Bottom Attribution */}
      <div className="w-1/2 h-full bg-white flex flex-col justify-between items-center px-3 py-3 sm:px-5 sm:py-4 text-center overflow-hidden border-l border-[#E8DDD0]">
        {/* 1. Top Zone: Uniform top-aligned title slot (wide ~90% width) */}
        <div className="w-full pt-2 sm:pt-3 px-1.5 sm:px-2 flex flex-col justify-start items-center text-center shrink-0 h-[64px] sm:h-[76px] md:h-[84px]">
          <p className={`text-[#2B2521] ${titleFontSize} font-bold leading-[1.28] text-center break-words`}>
            {displayTitle}
          </p>
        </div>

        {/* 2. Middle Zone: JADMAA logo + branding + tagline */}
        <div className="flex flex-col items-center justify-center my-auto shrink-0">
          <img
            src={logoSrc}
            alt="JADMAA Varmakalai"
            className="h-16 sm:h-20 md:h-24 w-auto object-contain mx-auto shrink-0 transition-transform duration-300 hover:scale-105"
            loading="eager"
          />
          <div className="mt-1.5 text-center leading-none">
            <div className="leading-none">
              <span className="text-[#2B2521] text-[9px] sm:text-[11px] md:text-[13px] font-extrabold tracking-[0.12em] uppercase leading-none">
                JADMAA{' '}
              </span>
              <span className="text-[#B12B2B] text-[9px] sm:text-[11px] md:text-[13px] font-bold tracking-[0.12em] uppercase leading-none">
                VARMAKALAI
              </span>
            </div>
            <p className="mt-0.5 text-[#6B5E54] text-[7px] sm:text-[8.5px] md:text-[10px] font-semibold tracking-[0.08em] uppercase leading-none">
              Ancient Power. Modern Training.
            </p>
          </div>
        </div>

        {/* 3. Bottom Zone: Dead-Centered Single-Line Attribution */}
        <div className="w-full pt-1.5 mt-2 border-t border-[#E8DDD0]/60 flex items-center justify-center text-center shrink-0">
          <span className="text-[#B12B2B] text-[8px] sm:text-[9.5px] md:text-[11px] font-bold tracking-normal whitespace-nowrap text-center leading-none">
            Varma Aasan BOJAGARAJAN
          </span>
        </div>
      </div>
    </div>
  );
};

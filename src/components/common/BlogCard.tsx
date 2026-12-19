import { blogShareRevision } from '../../lib/blogShareCard';
import React from 'react';
import { Link } from 'react-router-dom';
import type { BlogPost } from '../../lib/api/blogApi';
import { format } from 'date-fns';
import { ResponsiveImage } from './ResponsiveImage';
import { BlogCoverTemplate } from './BlogCoverTemplate';
import { ShareButton } from './ShareButton';
import { ArrowRight, Edit, Trash2 } from 'lucide-react';
import { stripHtmlTags } from '../../utils/richTextUtils';

interface BlogCardProps {
  blog: BlogPost;
  isAdmin?: boolean;
  priority?: boolean;
  onEdit?: (blog: BlogPost) => void;
  onDelete?: (blog: BlogPost) => void;
  className?: string;
}

export const BlogCard: React.FC<BlogCardProps> = ({
  blog,
  isAdmin,
  priority = false,
  onEdit,
  onDelete,
  className = '',
}) => {
  const fallbackThumbnail = '/images/course-basic.jpg';
  const logoSrc = '/logo.png';

  // Format date safely
  const formattedDate = (() => {
    try {
      return format(new Date(blog.createdAt), 'MMM dd, yyyy');
    } catch {
      return 'Recent';
    }
  })();

  // Allow up to 50 characters for blog title safely
  const rawTitle = (blog.title || '').trim();
  const displayTitle = (() => {
    if (rawTitle.length <= 50) return rawTitle;
    if (typeof Intl !== 'undefined' && (Intl as any).Segmenter) {
      try {
        const segmenter = new (Intl as any).Segmenter('ta', { granularity: 'grapheme' });
        const graphemes = Array.from(segmenter.segment(rawTitle), (s: any) => s.segment);
        if (graphemes.length <= 50) return rawTitle;
        return graphemes.slice(0, 50).join('').trim();
      } catch (_) {
        // Fallback
      }
    }
    return rawTitle.slice(0, 50).trim();
  })();
  const displayTopic = displayTitle;

  const titleLength = displayTopic.length;
  const titleFontSize = React.useMemo(() => {
    if (titleLength <= 24) return 'text-[11.5px] sm:text-[12.5px] lg:text-[13px]';
    if (titleLength <= 36) return 'text-[10px] sm:text-[11px] lg:text-[11.5px]';
    return 'text-[9px] sm:text-[9.5px] lg:text-[10px]';
  }, [titleLength]);

  return (
    <article className={`bg-white border border-[#E8DDD0] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 group relative w-full h-full ${className}`}>
      {/* ── Upper visual split panel (Reuses exact BlogCoverTemplate) ── */}
      <Link
        to={`/blog/${blog.slug}`}
        className="block w-full"
        aria-label={`Open article: ${blog.title}`}
      >
        <BlogCoverTemplate
          title={blog.title}
          imageUrl={blog.thumbnailUrl}
          priority={priority}
          variant="card"
          className="rounded-none sm:rounded-none border-0 border-b border-[#E8DDD0] shadow-none"
        />
      </Link>

      {/* ── Lower content section (p-3 sm:p-4) ── */}
      <div className="p-3 sm:p-4 flex flex-col flex-grow text-left justify-between gap-2">
        <div>
          {/* Title */}
          <Link to={`/blog/${blog.slug}`} className="block group-hover:text-[#8F2020] transition-colors">
            <h3 className="text-xs sm:text-sm lg:text-[15px] font-bold text-[#B12B2B] leading-snug line-clamp-2 min-h-[2.2rem] sm:min-h-[2.5rem]">
              {blog.title}
            </h3>
          </Link>

          {/* Meta — date + author */}
          <div className="text-[11px] text-[#7A6E65] leading-[1.4] mt-1 font-normal flex items-center gap-1.5 truncate">
            <span>{formattedDate}</span>
            <span className="text-[#E8DDD0]">•</span>
            <span className="truncate">{blog.author?.name || 'JADMAA Gurukulam'}</span>
          </div>

          {/* Excerpt — hidden on mobile to maintain compact scannability */}
          {blog.excerpt && (
            <p className="hidden sm:line-clamp-2 text-xs text-[#5C5148] leading-relaxed mt-1.5">
              {stripHtmlTags(blog.excerpt)}
            </p>
          )}
        </div>

        {/* Action Row */}
        <div className="pt-2 border-t border-[#F5EFE6] flex items-center justify-between gap-2 mt-auto">
          <Link
            to={`/blog/${blog.slug}`}
            className="inline-flex items-center text-xs font-semibold text-[#B12B2B] hover:text-[#8F2020] hover:underline transition-colors gap-1"
          >
            <span>Read Article</span>
            <ArrowRight className="w-3 h-3" />
          </Link>

          <div className="flex items-center gap-1">
            <ShareButton
              title={blog.title}
              blogCardRevision={blogShareRevision(blog.updatedAt)}
              url={`/blog/${encodeURIComponent(blog.slug)}`}
              variant="icon"
              iconSize={13}
              className="w-7 h-7"
            />

            {isAdmin && (
              <div className="flex items-center gap-1 ml-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onEdit?.(blog);
                  }}
                  className="p-1.5 bg-[#B12B2B] hover:bg-[#8F2020] text-white rounded-md shadow-2xs transition-colors cursor-pointer"
                  title="Edit blog"
                >
                  <Edit className="w-3 h-3" />
                </button>
                {onDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onDelete?.(blog);
                    }}
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                    title="Delete blog"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

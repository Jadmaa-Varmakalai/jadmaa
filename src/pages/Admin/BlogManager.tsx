import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { blogApi, cleanSlug } from "../../lib/api/blogApi";
import type { BlogPost } from '../../lib/api/blogApi';
import { Plus, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ImageUpload } from '../../components/common/ImageUpload';
import { RichTextContent } from '../../components/common/RichTextContent';
import { RichTextEditor } from '../../components/common/RichTextEditor';
import { useModalHistory } from '../../hooks/useModalHistory';

export const DEFAULT_BLOG_CONTACT_TEMPLATE = `<p>📍 <strong>JADMAA வர்மக்கலை:</strong> கும்பகோணம் | தஞ்சாவூர் | அரியலூர்</p>

<p>👉 <a href="https://wa.me/919345220020?text=Hello%20JADMAA%20Varmakalai%2C%20I%20want%20to%20know%20about%20classes" target="_blank" rel="noopener"><strong>Chat on WhatsApp: +91 93452 20020</strong></a></p>
<p>📞 <a href="tel:+919345220020"><strong>Call Now: +91 93452 20020</strong></a></p>

<p>Ready to begin? <a href="/courses/">Explore the Basic Varmakalai Training course</a> or <a href="/contact/">book a Treatment Consulting</a> at Thanjavur, Kumbakonam, or Ariyalur.</p>`;

export const BlogManager: React.FC = () => {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');

  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [isEditing, setIsEditing] = useState(false);
  const [showArticlePreview, setShowArticlePreview] = useState(false);
  useEffect(() => { setShowArticlePreview(false); }, [isEditing]);
  const [currentBlog, setCurrentBlog] = useState<Partial<BlogPost>>({});

  const { closeWithHistory } = useModalHistory(isEditing, () => setIsEditing(false), 'blog-editor');

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const data = await blogApi.getBlogs(true);
      // Admin should see all blogs, even unpublished ones.
      // But our getBlogs api currently only returns published:true.
      // Let's assume we update getBlogs to return all for admin later, or we can fetch all via a different endpoint.
      // For now, we will use the existing getBlogs.
      setBlogs(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load blogs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  useEffect(() => {
    if (editId) {
      if (blogs.length > 0) {
        const target = blogs.find(b => b.id === editId || b.slug === editId);
        if (target) {
          setCurrentBlog(target);
          setIsEditing(true);
        }
      } else if (!loading) {
        blogApi.getBlogBySlug(editId).then(b => {
          if (b) {
            setCurrentBlog(b);
            setIsEditing(true);
          }
        }).catch(() => {});
      }
    }
  }, [editId, blogs, loading]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentBlog.id) {
        await blogApi.updateBlog(currentBlog.id, currentBlog);
      } else {
        await blogApi.createBlog(currentBlog);
      }
      setIsEditing(false);
      setCurrentBlog({});
      fetchBlogs();
    } catch (err: any) {
      alert(err.message || 'Error saving blog');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this post?')) {
      try {
        await blogApi.deleteBlog(id);
        fetchBlogs();
      } catch (err: any) {
        alert(err.message || 'Error deleting blog');
      }
    }
  };

  if (isEditing) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-jadmaa-border shadow-sm">
        <h3 className="text-xl font-bold text-jadmaa-charcoal mb-4">
          {currentBlog.id ? 'Edit Post' : 'Create New Post'}
        </h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-jadmaa-charcoal">
                Title (Max 50 characters, up to 3 lines) <span className="text-jadmaa-red">*</span>
              </label>
              <span className={`text-xs font-semibold ${
                (currentBlog.title?.length || 0) > 50 ? 'text-red-600' : 'text-gray-500'
              }`}>
                {currentBlog.title?.length || 0} of 50 chars
              </span>
            </div>
            <input 
              type="text" 
              required
              maxLength={50}
              placeholder="Enter blog title (max 50 chars)"
              value={currentBlog.title || ''}
              onChange={(e) => {
                const val = e.target.value.slice(0, 50);
                setCurrentBlog({
                  ...currentBlog, 
                  title: val, 
                  slug: currentBlog.slug || cleanSlug(val)
                });
              }}
              className="w-full px-4 py-2 text-sm border border-jadmaa-border rounded-lg focus:ring-1 focus:ring-jadmaa-red outline-none"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Title is limited to 50 characters and will wrap across up to 3 lines on the blog cards.
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-jadmaa-charcoal">Topic / Category (Appears on Card)</label>
              <span className="text-xs font-semibold text-gray-500">
                {currentBlog.topic?.length || 0} of 50 chars
              </span>
            </div>
            <input 
              type="text" 
              maxLength={50}
              placeholder="e.g. Beginner Guide, Women's Self-Defence, Varma Therapy"
              value={currentBlog.topic || ''}
              onChange={(e) => setCurrentBlog({...currentBlog, topic: e.target.value.slice(0, 50)})}
              className="w-full px-4 py-2 text-sm border border-jadmaa-border rounded-lg focus:ring-1 focus:ring-jadmaa-red outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-jadmaa-charcoal">
                Slug (URL) <span className="text-jadmaa-red">*</span>
              </label>
              <button
                type="button"
                onClick={() => setCurrentBlog({ ...currentBlog, slug: cleanSlug(currentBlog.title || '') })}
                className="text-xs text-jadmaa-red hover:underline font-semibold"
              >
                Auto-generate from title
              </button>
            </div>
            <input 
              type="text" 
              required
              placeholder="e.g. varma-therapy-guide"
              value={currentBlog.slug || ''}
              onChange={(e) => setCurrentBlog({...currentBlog, slug: cleanSlug(e.target.value)})}
              className="w-full px-4 py-2 text-sm border border-jadmaa-border rounded-lg focus:ring-1 focus:ring-jadmaa-red outline-none font-mono text-gray-800"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-jadmaa-charcoal">Blog Content</label>
              <span className="text-xs font-medium text-gray-500">
                {currentBlog.excerpt?.length || 0} chars
              </span>
            </div>
            <p className="text-[11px] text-gray-500 mb-1.5">
              Insert photos where you write. Click any inserted photo to resize it, crop it, or add a caption.
            </p>
            <div className="mb-2 flex justify-end">
              <button type="button" aria-pressed={showArticlePreview} onClick={() => setShowArticlePreview(value => !value)}
                className="rounded-lg border border-[#E8DDD0] bg-[#FAF6F0] px-3 py-1.5 text-xs font-bold text-[#A91414]">
                {showArticlePreview ? 'Back to editor' : 'Preview article'}
              </button>
            </div>
            <div hidden={showArticlePreview}>
              <RichTextEditor
                blogTools
                value={currentBlog.excerpt || ''}
                onChange={(html) => setCurrentBlog(prev => ({ ...prev, excerpt: html }))}
                placeholder="Write your full article here..."
              />
            </div>
            {showArticlePreview && (
              <article aria-label="Unpublished article preview" className="rounded-xl border border-[#E8DDD0] bg-white p-5 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A91414]">Preview only · not published</p>
                <h2 className="mb-4 mt-2 text-2xl font-bold text-[#2B2521]">{currentBlog.title || 'Untitled article'}</h2>
                <RichTextContent content={currentBlog.excerpt || ''} sanitizeBlog />
              </article>
            )}
          </div>

          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Search Engine Optimization (SEO)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="block text-[11px] font-semibold text-gray-600">Meta Title</label>
                  <span className="text-[10px] font-semibold text-gray-500">
                    {((currentBlog as any).metaTitle?.length || 0)} of 60 chars
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="Appears in Google search results"
                  value={(currentBlog as any).metaTitle || ''}
                  onChange={(e) => setCurrentBlog({...currentBlog, metaTitle: e.target.value.slice(0, 60)})}
                  className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-jadmaa-red outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Keywords</label>
                <input
                  type="text"
                  placeholder="varmam points, traditional healing"
                  value={(currentBlog as any).keywords || ''}
                  onChange={(e) => setCurrentBlog({...currentBlog, keywords: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-jadmaa-red outline-none bg-white"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-0.5">
                <label className="block text-[11px] font-semibold text-gray-600">Meta Description</label>
                <span className="text-[10px] font-semibold text-gray-500">
                  {((currentBlog as any).metaDesc?.length || 0)} of 160 chars
                </span>
              </div>
              <textarea
                rows={2}
                maxLength={160}
                placeholder="150-160 characters search snippet..."
                value={(currentBlog as any).metaDesc || ''}
                onChange={(e) => setCurrentBlog({...currentBlog, metaDesc: e.target.value.slice(0, 160)})}
                className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-jadmaa-red outline-none bg-white"
              />
            </div>
          </div>
          <ImageUpload 
            label="Cover Image (1:1 Template)"
            value={currentBlog.thumbnailUrl || ''}
            onChange={(url) => setCurrentBlog({...currentBlog, thumbnailUrl: url})}
            aspectRatio="square"
            helperText="1:1 square template. Drag & zoom to frame your image cleanly."
          />
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-jadmaa-charcoal">Contact Details (Template)</label>
              <button
                type="button"
                onClick={() => setCurrentBlog({ ...currentBlog, content: DEFAULT_BLOG_CONTACT_TEMPLATE })}
                className="text-[11px] font-semibold text-[#B12B2B] hover:underline cursor-pointer"
              >
                Reset to Default Template
              </button>
            </div>
            <textarea 
              required
              rows={6}
              value={currentBlog.content || ''}
              onChange={(e) => setCurrentBlog({...currentBlog, content: e.target.value})}
              className="w-full px-4 py-2 text-xs border border-jadmaa-border rounded-lg focus:ring-1 focus:ring-jadmaa-red outline-none font-mono"
            />
          </div>
          <div className="flex items-center space-x-2">
            <input 
              type="checkbox" 
              id="published"
              checked={currentBlog.published || false}
              onChange={(e) => setCurrentBlog({...currentBlog, published: e.target.checked})}
            />
            <label htmlFor="published" className="text-sm font-semibold text-jadmaa-charcoal">Published</label>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4 border-t border-jadmaa-border">
            <button 
              type="button" 
              onClick={closeWithHistory}
              className="px-4 py-2 text-sm font-bold text-jadmaa-textMuted hover:text-jadmaa-charcoal"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-4 py-2 text-sm font-bold bg-jadmaa-red text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              {currentBlog.published ? 'Save & publish' : 'Save draft'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="font-heading font-extrabold text-2xl text-jadmaa-charcoal">Blog Posts</h3>
        <button 
          onClick={() => {
            setCurrentBlog({ published: false, content: DEFAULT_BLOG_CONTACT_TEMPLATE });
            setIsEditing(true);
          }}
          className="flex items-center justify-center space-x-1 bg-jadmaa-charcoal text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-800 transition-colors shrink-0 w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Post</span>
        </button>
      </div>

      {loading ? (
        <div className="py-8 text-center text-jadmaa-textMuted">Loading posts...</div>
      ) : error ? (
        <div className="py-8 text-center text-jadmaa-red">Error: {error}</div>
      ) : blogs.length > 0 ? (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bg-white rounded-2xl border border-jadmaa-border overflow-hidden shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-jadmaa-cream border-b border-jadmaa-border text-jadmaa-textMuted">
                <tr>
                  <th className="px-6 py-3 font-bold">Title</th>
                  <th className="px-6 py-3 font-bold">Date</th>
                  <th className="px-6 py-3 font-bold">Status</th>
                  <th className="px-6 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-jadmaa-border">
                {blogs.map(blog => (
                  <tr key={blog.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-semibold text-jadmaa-charcoal">{blog.title}</td>
                    <td className="px-6 py-4 text-jadmaa-textMuted">{format(new Date(blog.createdAt), 'MMM dd, yyyy')}</td>
                    <td className="px-6 py-4">
                      {blog.published ? (
                        <span className="inline-flex items-center space-x-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md text-xs font-bold">
                          <CheckCircle className="w-3 h-3" /> <span>Published</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-gray-600 bg-gray-100 px-2 py-1 rounded-md text-xs font-bold">
                          <XCircle className="w-3 h-3" /> <span>Draft</span>
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right space-x-3">
                      <button 
                        onClick={() => {
                          setCurrentBlog(blog);
                          setIsEditing(true);
                        }}
                        className="text-jadmaa-textMuted hover:text-jadmaa-charcoal transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(blog.id)}
                        className="text-jadmaa-textMuted hover:text-jadmaa-red transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Grid View */}
          <div className="md:hidden grid grid-cols-1 gap-4">
            {blogs.map(blog => (
              <div key={blog.id} className="bg-white border border-jadmaa-border rounded-xl p-4 shadow-sm flex flex-col space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-bold text-jadmaa-charcoal leading-tight">{blog.title}</h3>
                  {blog.published ? (
                    <span className="inline-flex items-center space-x-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md text-[10px] font-bold shrink-0">
                      <CheckCircle className="w-3 h-3" /> <span>Published</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 text-gray-600 bg-gray-100 px-2 py-1 rounded-md text-[10px] font-bold shrink-0">
                      <XCircle className="w-3 h-3" /> <span>Draft</span>
                    </span>
                  )}
                </div>
                
                <div className="text-sm text-jadmaa-textMuted">
                  <span className="block text-xs text-gray-400 font-bold uppercase mb-0.5">Date</span>
                  {format(new Date(blog.createdAt), 'MMM dd, yyyy')}
                </div>

                <div className="flex justify-end space-x-2 pt-3 border-t border-jadmaa-border mt-2">
                  <button 
                    onClick={() => {
                      setCurrentBlog(blog);
                      setIsEditing(true);
                    }}
                    className="flex-1 flex items-center justify-center space-x-1 py-2 text-jadmaa-textMuted hover:text-jadmaa-charcoal bg-gray-50 hover:bg-gray-100 rounded-lg transition font-medium text-sm"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  <button 
                    onClick={() => handleDelete(blog.id)}
                    className="flex-1 flex items-center justify-center space-x-1 py-2 text-jadmaa-red bg-red-50 hover:bg-red-100 rounded-lg transition font-medium text-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-12 bg-jadmaa-cream/40 rounded-2xl border border-dashed border-jadmaa-border">
          <p className="text-sm text-jadmaa-textMuted">No blog posts found. Create your first post!</p>
        </div>
      )}
    </div>
  );
};

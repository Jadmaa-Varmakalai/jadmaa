import { useModalHistory } from '../../hooks/useModalHistory';
import React, { useState, useEffect } from 'react';
import { adminApi } from '../../lib/api/adminApi';
import { useSettings } from '../../context/SettingsContext';
import {
  Save,
  Loader,
  Globe,
  Image as ImageIcon,
  AlignLeft,
  Type,
  Link as LinkIcon,
  ToggleLeft,
  Layout,
  Sparkles,
  ExternalLink,
  X,
  CheckCircle2,
  AlertCircle,
  ShoppingBag
} from 'lucide-react';
import { defaultCmsContent } from '../../lib/cms/defaultContent';
import { ImageUpload } from '../../components/common/ImageUpload';

type CmsFieldType = 'text' | 'textarea' | 'image' | 'boolean' | 'url';

interface CmsField {
  key: string;
  label: string;
  type: CmsFieldType;
}

interface CmsSection {
  title: string;
  fields: CmsField[];
}

interface CmsTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  sections: CmsSection[];
}

export const SettingsEditor: React.FC = () => {
  const { refreshSettings } = useSettings();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [originalSettings, setOriginalSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [activeTab, setActiveTab] = useState<string>('home');
  const [editPromptOpen, setEditPromptOpen] = useState(false);
  const { closeWithHistory } = useModalHistory(editPromptOpen, () => setEditPromptOpen(false), 'site-settings-editor');
  const [editPromptText, setEditPromptText] = useState('');

  const handleEditWebsiteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editPromptText.toLowerCase().trim() === 'edit website') {
      setEditPromptOpen(false);
      sessionStorage.setItem('jadmaa_edit_mode', 'true');
      window.location.href = '/?edit=true';
    } else {
      alert('Incorrect confirmation text. Please type "edit website".');
    }
  };

  const cmsSchema: CmsTab[] = [
    {
      id: 'home',
      label: 'Home Page',
      icon: <Globe className="w-4 h-4" />,
      sections: [
        {
          title: 'Hero Section',
          fields: [
            { key: 'home.hero.eyebrow', label: 'Eyebrow Text', type: 'text' },
            { key: 'home.hero.title', label: 'Main Title', type: 'textarea' },
            { key: 'home.hero.subtitle', label: 'Subtitle', type: 'textarea' },
            { key: 'home.hero.cta1', label: 'Primary Button Label', type: 'text' },
            { key: 'home.hero.cta2', label: 'Secondary Button Label', type: 'text' },
            { key: 'home.hero.image', label: 'Hero Image URL', type: 'image' },
          ]
        },
        {
          title: 'Statistics Row',
          fields: [
            { key: 'home.stats.tradition.value', label: 'Tradition Count', type: 'text' },
            { key: 'home.stats.tradition', label: 'Tradition Label', type: 'text' },
            { key: 'home.stats.branches.value', label: 'Branches Count', type: 'text' },
            { key: 'home.stats.branches', label: 'Branches Label', type: 'text' },
            { key: 'home.stats.courses.value', label: 'Courses Count', type: 'text' },
            { key: 'home.stats.courses', label: 'Courses Label', type: 'text' },
            { key: 'home.stats.experience.value', label: 'Experience Count', type: 'text' },
            { key: 'home.stats.experience', label: 'Experience Label', type: 'text' },
          ]
        },
        {
          title: 'About Section',
          fields: [
            { key: 'home.about.title', label: 'Section Title', type: 'text' },
            { key: 'home.about.description', label: 'Paragraph 1', type: 'textarea' },
            { key: 'home.about.description_p2', label: 'Paragraph 2', type: 'textarea' },
            { key: 'home.about.cta', label: 'Button Label', type: 'text' },
          ]
        },
        {
          title: 'Why Choose JADMAA',
          fields: [
            { key: 'home.why.title', label: 'Section Title', type: 'text' },
            { key: 'home.why.description', label: 'Description', type: 'textarea' },
            { key: 'home.why.cta', label: 'Button Label', type: 'text' },
            { key: 'home.why.box.title', label: 'Highlight Box Title', type: 'text' },
            { key: 'home.why.point1', label: 'Point 1', type: 'text' },
            { key: 'home.why.point2', label: 'Point 2', type: 'text' },
            { key: 'home.why.point3', label: 'Point 3', type: 'text' },
            { key: 'home.why.point4', label: 'Point 4', type: 'text' },
          ]
        },
        {
          title: 'Training Section',
          fields: [
            { key: 'home.training.title_v2', label: 'Section Title', type: 'text' },
            { key: 'home.training.subtitle', label: 'Subtitle', type: 'textarea' },
            { key: 'home.training.description', label: 'Description', type: 'textarea' },
            { key: 'home.training.highlight1', label: 'Highlight 1', type: 'text' },
            { key: 'home.training.highlight2', label: 'Highlight 2', type: 'text' },
            { key: 'home.training.highlight3', label: 'Highlight 3', type: 'text' },
            { key: 'home.training.highlight4', label: 'Highlight 4', type: 'text' },
          ]
        },
        {
          title: 'Featured Courses Section',
          fields: [
            { key: 'home.courses.title', label: 'Section Title', type: 'text' },
            { key: 'home.courses.subtitle', label: 'Subtitle', type: 'textarea' },
          ]
        },
        {
          title: 'Varma Wellness Section',
          fields: [
            { key: 'home.wellness.title', label: 'Section Title', type: 'text' },
            { key: 'home.wellness.description', label: 'Description', type: 'textarea' },
            { key: 'home.wellness.disclaimer', label: 'Disclaimer', type: 'textarea' },
          ]
        },
        {
          title: 'Branches & Testimonials',
          fields: [
            { key: 'home.branches.eyebrow', label: 'Branches Eyebrow', type: 'text' },
            { key: 'home.branches.title', label: 'Branches Title', type: 'text' },
            { key: 'home.branches.subtitle', label: 'Branches Subtitle', type: 'textarea' },
            { key: 'home.testimonials.eyebrow', label: 'Testimonials Eyebrow', type: 'text' },
            { key: 'home.testimonials.title', label: 'Testimonials Title', type: 'text' },
          ]
        }
      ]
    },
    {
      id: 'about',
      label: 'About Page',
      icon: <Layout className="w-4 h-4" />,
      sections: [
        {
          title: 'Header & Introduction',
          fields: [
            { key: 'about.eyebrow', label: 'Eyebrow', type: 'text' },
            { key: 'about.title', label: 'Page Title', type: 'text' },
            { key: 'about.tagline', label: 'Subtitle / Tagline', type: 'text' },
            { key: 'about.intro.p1', label: 'Intro Paragraph 1', type: 'textarea' },
            { key: 'about.intro.p2', label: 'Intro Paragraph 2', type: 'textarea' },
            { key: 'about.intro.p3', label: 'Intro Paragraph 3', type: 'textarea' },
            { key: 'about.founder.heading', label: 'Founder Section Heading', type: 'text' },
          ]
        }
      ]
    },
    {
      id: 'courses',
      label: 'Courses Page',
      icon: <Layout className="w-4 h-4" />,
      sections: [
        {
          title: 'Page Header & Empty State',
          fields: [
            { key: 'courses.hero.eyebrow', label: 'Eyebrow', type: 'text' },
            { key: 'courses.hero.title', label: 'Page Title', type: 'text' },
            { key: 'courses.hero.description', label: 'Page Description', type: 'textarea' },
            { key: 'courses.empty.title', label: 'Empty State Title', type: 'text' },
            { key: 'courses.empty.description', label: 'Empty State Description', type: 'textarea' },
          ]
        }
      ]
    },
    {
      id: 'shop',
      label: 'Shop Page',
      icon: <ShoppingBag className="w-4 h-4" />,
      sections: [
        {
          title: 'Store Header',
          fields: [
            { key: 'shop.hero.title', label: 'Store Title (supports HTML)', type: 'textarea' },
            { key: 'shop.hero.subtitle', label: 'Store Subtitle', type: 'textarea' },
          ]
        }
      ]
    },
    {
      id: 'contact',
      label: 'Contact Page',
      icon: <Layout className="w-4 h-4" />,
      sections: [
        {
          title: 'Hero Section',
          fields: [
            { key: 'contact.hero.eyebrow', label: 'Eyebrow', type: 'text' },
            { key: 'contact.title', label: 'Title', type: 'text' },
            { key: 'contact.description', label: 'Description', type: 'textarea' },
          ]
        }
      ]
    },
    {
      id: 'header',
      label: 'Header & Nav',
      icon: <Layout className="w-4 h-4" />,
      sections: [
        {
          title: 'Brand & Logo',
          fields: [
            { key: 'site.header.logo', label: 'Logo URL', type: 'image' },
            { key: 'site.header.brandName', label: 'Brand Name', type: 'text' },
          ]
        },
        {
          title: 'Navigation Visibility',
          fields: [
            { key: 'site.header.nav.home.label', label: 'Home Label', type: 'text' },
            { key: 'site.header.nav.home.visible', label: 'Show Home Link', type: 'boolean' },
            { key: 'site.header.nav.courses.label', label: 'Courses Label', type: 'text' },
            { key: 'site.header.nav.courses.visible', label: 'Show Courses Link', type: 'boolean' },
            { key: 'site.header.nav.about.label', label: 'About Label', type: 'text' },
            { key: 'site.header.nav.about.visible', label: 'Show About Link', type: 'boolean' },
            { key: 'site.header.nav.contact.label', label: 'Contact Label', type: 'text' },
            { key: 'site.header.nav.contact.visible', label: 'Show Contact Link', type: 'boolean' },
          ]
        },
        {
          title: 'Call to Action Button',
          fields: [
            { key: 'site.header.cta.enabled', label: 'Enable CTA Button', type: 'boolean' },
            { key: 'site.header.cta.label', label: 'Button Label', type: 'text' },
            { key: 'site.header.cta.link', label: 'Button Link', type: 'url' },
          ]
        }
      ]
    },
    {
      id: 'footer',
      label: 'Footer',
      icon: <Layout className="w-4 h-4" />,
      sections: [
        {
          title: 'Contact Details',
          fields: [
            { key: 'site.footer.phone', label: 'Phone Number', type: 'text' },
            { key: 'site.footer.email', label: 'Email Address', type: 'text' },
            { key: 'site.footer.description', label: 'About Description', type: 'textarea' },
            { key: 'site.footer.copyright', label: 'Copyright Text', type: 'text' },
          ]
        },
        {
          title: 'Social Links',
          fields: [
            { key: 'site.footer.social.facebook', label: 'Facebook URL', type: 'url' },
            { key: 'site.footer.social.instagram', label: 'Instagram URL', type: 'url' },
            { key: 'site.footer.social.youtube', label: 'YouTube URL', type: 'url' },
          ]
        }
      ]
    }
  ];

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    setStatusBanner(null);
    try {
      const res = await adminApi.getSettings();
      const settingsMap: Record<string, string> = { ...defaultCmsContent };
      
      if (res.data) {
        res.data.forEach((s: any) => {
          if (s.value !== undefined && s.value !== null) {
            settingsMap[s.key] = s.value;
          }
        });
      }
      
      setSettings(settingsMap);
      setOriginalSettings(settingsMap);
    } catch (err: any) {
      console.error(err);
      setSettings({ ...defaultCmsContent });
      setOriginalSettings({ ...defaultCmsContent });
      setStatusBanner({ type: 'error', message: err?.message || 'Failed to load saved website settings from server.' });
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const dirtyKeys = Object.keys(settings).filter(
    key => (settings[key] ?? '') !== (originalSettings[key] ?? '')
  );

  const handleSave = async (key: string, explicitValue?: string) => {
    const valueToSave = explicitValue !== undefined ? explicitValue : (settings[key] ?? '');
    setSavingKey(key);
    setStatusBanner(null);
    try {
      await adminApi.updateSetting(key, valueToSave);
      setSettings(prev => ({ ...prev, [key]: valueToSave }));
      setOriginalSettings(prev => ({ ...prev, [key]: valueToSave }));
      setSavedKey(key);
      setTimeout(() => setSavedKey(prev => (prev === key ? null : prev)), 2500);
      await refreshSettings();
    } catch (err: any) {
      setStatusBanner({ type: 'error', message: err?.message || `Failed to update "${key}". Please ensure you are signed in as an admin.` });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveAll = async () => {
    if (dirtyKeys.length === 0) return;
    setSavingAll(true);
    setStatusBanner(null);
    try {
      const payload = dirtyKeys.map(key => ({ key, value: settings[key] ?? '' }));
      await adminApi.updateSettingsBatch(payload);
      setOriginalSettings({ ...settings });
      await refreshSettings();
      setStatusBanner({ type: 'success', message: `Saved ${payload.length} change${payload.length > 1 ? 's' : ''} to the live website.` });
      setTimeout(() => setStatusBanner(null), 4000);
    } catch (err: any) {
      setStatusBanner({ type: 'error', message: err?.message || 'Failed to save changes.' });
    } finally {
      setSavingAll(false);
    }
  };

  const handleBooleanToggle = (key: string) => {
    const currentValue = settings[key] === 'true';
    const newValue = currentValue ? 'false' : 'true';
    handleFieldChange(key, newValue);
    handleSave(key, newValue);
  };

  const activeTabContent = cmsSchema.find(t => t.id === activeTab);

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500 flex flex-col items-center justify-center space-y-4">
        <Loader className="w-8 h-8 animate-spin text-jadmaa-red" />
        <span>Loading CMS...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs">
        <div>
          <span className="text-xs font-bold text-jadmaa-red uppercase tracking-wider">CMS & Visual Editing</span>
          <h2 className="text-2xl font-heading font-extrabold text-gray-900 mt-0.5">Edit Website & CMS Settings</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-xl">
            Update site content, header navigation, hero banners, and footers directly, or launch the interactive live visual editor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {dirtyKeys.length > 0 && (
            <button
              onClick={handleSaveAll}
              disabled={savingAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {savingAll ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{savingAll ? 'Saving...' : `Save All (${dirtyKeys.length})`}</span>
            </button>
          )}

          {/* Advanced Edit Website Button */}
          <button
            onClick={() => {
              setEditPromptText('');
              setEditPromptOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-jadmaa-red to-[#8C1E1E] hover:from-[#8C1E1E] hover:to-[#6E1717] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm hover:shadow transition transform hover:scale-[1.02] cursor-pointer"
            title="Launch Live Visual In-Place Editor on the public site"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Launch Live Visual Edit</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-medium ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{statusBanner.message}</span>
          </div>
          <button onClick={() => setStatusBanner(null)} className="text-current opacity-60 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 flex flex-col space-y-1 bg-white p-2 rounded-xl border border-gray-200 shadow-sm shrink-0">
          {cmsSchema.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-bold transition-colors ${
                activeTab === tab.id 
                  ? 'bg-jadmaa-red text-white' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 w-full space-y-6">
          {activeTabContent?.sections.map((section, idx) => (
            <div key={idx} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                <h3 className="font-heading font-bold text-lg text-gray-900">{section.title}</h3>
              </div>
              
              <div className="divide-y divide-gray-100">
                {section.fields.map(field => {
                  const isDirty = (settings[field.key] ?? '') !== (originalSettings[field.key] ?? '');
                  const isSaved = savedKey === field.key;
                  return (
                    <div key={field.key} className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8 hover:bg-gray-50/50 transition-colors">
                      <div className="lg:col-span-1">
                        <div className="flex items-center space-x-2 text-gray-800 font-bold text-sm mb-1">
                          {field.type === 'text' && <Type className="w-4 h-4 text-gray-400" />}
                          {field.type === 'textarea' && <AlignLeft className="w-4 h-4 text-gray-400" />}
                          {field.type === 'image' && <ImageIcon className="w-4 h-4 text-gray-400" />}
                          {field.type === 'url' && <LinkIcon className="w-4 h-4 text-gray-400" />}
                          {field.type === 'boolean' && <ToggleLeft className="w-4 h-4 text-gray-400" />}
                          <span>{field.label}</span>
                        </div>
                        <p className="text-[10px] font-mono text-gray-400 break-all">{field.key}</p>
                      </div>

                      <div className="lg:col-span-2 space-y-3">
                        {field.type === 'boolean' ? (
                          <div className="flex items-center h-full">
                            <button 
                              type="button"
                              onClick={() => handleBooleanToggle(field.key)}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${settings[field.key] === 'true' ? 'bg-emerald-500' : 'bg-gray-300'}`}
                            >
                              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings[field.key] === 'true' ? 'translate-x-6' : 'translate-x-1'}`} />
                            </button>
                            <span className="ml-3 text-sm font-medium text-gray-600">
                              {settings[field.key] === 'true' ? 'Enabled (Visible)' : 'Disabled (Hidden)'}
                            </span>
                          </div>
                        ) : (
                          <>
                            {field.type === 'image' ? (
                              <ImageUpload
                                value={settings[field.key] ?? ''}
                                onChange={(url) => handleFieldChange(field.key, url)}
                                helperText="Upload image from your device or drag and drop for PC"
                              />
                            ) : field.type === 'textarea' ? (
                              <textarea
                                rows={4}
                                value={settings[field.key] ?? ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-jadmaa-red focus:ring-1 focus:ring-jadmaa-red text-sm resize-y bg-white text-gray-900"
                              />
                            ) : (
                              <input
                                type={field.type === 'url' ? 'url' : 'text'}
                                value={settings[field.key] ?? ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-jadmaa-red focus:ring-1 focus:ring-jadmaa-red text-sm bg-white text-gray-900"
                              />
                            )}
                            
                            <div className="flex items-center justify-end gap-3 pt-1">
                              {isSaved && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Saved
                                </span>
                              )}
                              {isDirty && !isSaved && (
                                <span className="text-[11px] font-medium text-amber-600">Unsaved edit</span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleSave(field.key)}
                                disabled={savingKey === field.key}
                                className={`flex items-center space-x-1.5 px-4 py-2 text-white text-xs font-bold rounded-lg transition disabled:opacity-50 cursor-pointer ${
                                  isDirty ? 'bg-jadmaa-red hover:bg-[#8F2020]' : 'bg-gray-900 hover:bg-gray-800'
                                }`}
                              >
                                {savingKey === field.key ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                <span>{savingKey === field.key ? 'Saving...' : 'Save'}</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Advanced Edit Website Confirmation Modal */}
      {editPromptOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative text-left border border-gray-100">
            <button
              onClick={closeWithHistory}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-jadmaa-red flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-heading font-bold text-gray-900 leading-tight">Enable Live Visual Editor</h3>
                <span className="text-[10px] font-bold text-jadmaa-red uppercase tracking-wider">Advanced Edit Mode</span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-gray-600 mb-4 leading-relaxed">
              This will launch the public website in <strong>Interactive Edit Mode</strong>. You will be able to click directly on any text across the website and edit it live in place with an active top toolbar.
            </p>

            <form onSubmit={handleEditWebsiteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Type <span className="font-mono bg-red-50 text-jadmaa-red px-1.5 py-0.5 rounded border border-red-200">edit website</span> to confirm:
                </label>
                <input
                  type="text"
                  autoFocus
                  value={editPromptText}
                  onChange={(e) => setEditPromptText(e.target.value)}
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-jadmaa-red focus:ring-2 focus:ring-jadmaa-red/20 text-xs sm:text-sm"
                  placeholder="edit website"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeWithHistory}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold text-xs sm:text-sm rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-jadmaa-red hover:bg-[#8C1E1E] text-white font-bold py-2.5 rounded-xl transition shadow-sm text-xs sm:text-sm cursor-pointer"
                >
                  Launch Editor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

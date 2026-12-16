import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { EditableText } from '../common/EditableText';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  EyeOff,
  ImagePlus,
} from 'lucide-react';

export type SectionLayout = 'text-only' | 'image-left' | 'image-right' | 'banner';

export interface CustomSectionItem {
  id: string;
  layout: SectionLayout;
  visible: boolean;
  headingKey: string;
  bodyKey: string;
  imageUrl?: string;
  imageAlt?: string;
}

export const NoCodeSectionManager: React.FC = () => {
  const location = useLocation();
  const { settings, isEditing, stageSetting } = useSettings();
  const [newLayout, setNewLayout] = useState<SectionLayout>('image-left');
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const storageKey = `custom_sections_${location.pathname}`;
  let sections: CustomSectionItem[] = [];
  try {
    if (settings[storageKey]) {
      const parsed = JSON.parse(settings[storageKey]);
      if (Array.isArray(parsed)) sections = parsed;
    }
  } catch {
    sections = [];
  }

  const updateSections = (next: CustomSectionItem[]) => {
    stageSetting(storageKey, JSON.stringify(next));
  };

  const handleAddSection = () => {
    const id = `sec_${Date.now()}`;
    const next: CustomSectionItem = {
      id,
      layout: newLayout,
      visible: true,
      headingKey: `${storageKey}.${id}.heading`,
      bodyKey: `${storageKey}.${id}.body`,
      imageUrl:
        newLayout === 'text-only'
          ? ''
          : '/images/pose-dab-red-transparent.png',
      imageAlt: 'JADMAA Varmakalai Section Image',
    };
    updateSections([...sections, next]);
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    updateSections(copy);
  };

  const handleToggleVisible = (index: number) => {
    const copy = [...sections];
    copy[index] = { ...copy[index], visible: !copy[index].visible };
    updateSections(copy);
  };

  const handleDelete = (index: number) => {
    const copy = sections.filter((_, i) => i !== index);
    updateSections(copy);
  };

  const handleImageUpload = async (index: number, file: File) => {
    const sec = sections[index];
    setUploadingId(sec.id);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const token = localStorage.getItem('jadmaa_token');
      const res = await fetch('/api/v1/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const data = await res.json();
      if (data?.url) {
        const copy = [...sections];
        copy[index] = { ...copy[index], imageUrl: data.url };
        updateSections(copy);
      }
    } catch (err) {
      console.error('Section image upload failed:', err);
    } finally {
      setUploadingId(null);
    }
  };

  const handleImageUrlChange = (index: number, url: string) => {
    const copy = [...sections];
    copy[index] = { ...copy[index], imageUrl: url };
    updateSections(copy);
  };

  if (!isEditing && sections.filter((s) => s.visible).length === 0) {
    return null;
  }

  return (
    <div className="w-full">
      {sections.map((sec, idx) => {
        if (!isEditing && !sec.visible) return null;

        const hasImage = sec.layout !== 'text-only';
        const isImageLeft = sec.layout === 'image-left';
        const isBanner = sec.layout === 'banner';

        return (
          <section
            key={sec.id}
            className={`py-10 sm:py-14 border-b border-[#E8DDD0] ${
              idx % 2 === 0 ? 'bg-[#FAF6F0]' : 'bg-[#F2EDE4]'
            } ${!sec.visible ? 'opacity-50' : ''}`}
          >
            <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-4">
              {isEditing && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#E8DDD0] shadow-xs text-xs">
                  <span className="font-bold text-[#2B2521] uppercase tracking-wider">
                    Custom Section ({sec.layout}) {!sec.visible && '• Hidden'}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                    >
                      <ArrowUp className="w-3.5 h-3.5" /> Up
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === sections.length - 1}
                      className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                    >
                      <ArrowDown className="w-3.5 h-3.5" /> Down
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleVisible(idx)}
                      className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 cursor-pointer inline-flex items-center gap-1"
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {sec.visible ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(idx)}
                      className="px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              )}

              {isBanner ? (
                <div className="space-y-4 text-center max-w-4xl mx-auto">
                  <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2B2521]">
                    <EditableText settingKey={sec.headingKey} defaultText="New Section Heading" />
                  </h2>
                  {sec.imageUrl && (
                    <img
                      src={sec.imageUrl}
                      alt={sec.imageAlt || 'Section banner'}
                      className="w-full max-h-[420px] object-cover rounded-2xl mx-auto"
                    />
                  )}
                  <div className="font-body text-base text-[#5C5148] leading-relaxed">
                    <EditableText
                      settingKey={sec.bodyKey}
                      defaultText="Click to edit this text. Select any words to apply Bold, Italic, or Font Color."
                      multiline
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {hasImage && (
                    <div
                      className={`lg:col-span-5 ${
                        isImageLeft ? 'lg:order-1' : 'lg:order-2'
                      } space-y-2`}
                    >
                      {sec.imageUrl && (
                        <img
                          src={sec.imageUrl}
                          alt={sec.imageAlt || 'Section image'}
                          className="w-full max-h-[380px] object-contain rounded-2xl mx-auto"
                        />
                      )}
                      {isEditing && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-2">
                          <label className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B12B2B] text-white text-xs font-bold cursor-pointer shrink-0">
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>{uploadingId === sec.id ? 'Uploading...' : 'Upload / Replace Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleImageUpload(idx, f);
                              }}
                            />
                          </label>
                          <input
                            type="url"
                            value={sec.imageUrl || ''}
                            onChange={(e) => handleImageUrlChange(idx, e.target.value)}
                            placeholder="Or paste image URL..."
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E8DDD0] bg-white text-xs text-[#2B2521]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className={`${
                      hasImage ? `lg:col-span-7 ${isImageLeft ? 'lg:order-2' : 'lg:order-1'}` : 'lg:col-span-12 max-w-4xl'
                    } space-y-3 text-left`}
                  >
                    <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2B2521]">
                      <EditableText settingKey={sec.headingKey} defaultText="New Section Heading" />
                    </h2>
                    <div className="font-body text-base text-[#5C5148] leading-relaxed">
                      <EditableText
                        settingKey={sec.bodyKey}
                        defaultText="Click to edit this text. Select any words to apply Bold, Italic, or Font Color."
                        multiline
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      })}

      {isEditing && (
        <div className="bg-[#FAF6F0] border-t border-b border-dashed border-[#B12B2B]/40 py-6 px-4">
          <div className="max-w-[1500px] mx-auto flex flex-wrap items-center justify-center gap-3">
            <span className="text-sm font-bold text-[#2B2521]">Add New Section:</span>
            <select
              value={newLayout}
              onChange={(e) => setNewLayout(e.target.value as SectionLayout)}
              className="px-3 py-2 rounded-lg border border-[#E8DDD0] bg-white text-sm text-[#2B2521]"
            >
              <option value="image-left">Text + Image (Left)</option>
              <option value="image-right">Text + Image (Right)</option>
              <option value="banner">Full-Width Banner</option>
              <option value="text-only">Text Block Only</option>
            </select>
            <button
              type="button"
              onClick={handleAddSection}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B12B2B] hover:bg-[#8F2020] text-white text-sm font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Section
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

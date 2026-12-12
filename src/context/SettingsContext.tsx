import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { fetchApi } from '../lib/api/apiClient';
import { adminApi } from '../lib/api/adminApi';
import { defaultCmsContent } from '../lib/cms/defaultContent';
import { sanitizePlainCmsText } from '../utils/richTextUtils';

const isPlainTextCmsKey = (key: string): boolean => {
  if (!key) return false;
  if (key === 'shop.hero.title') return false;
  if (key.startsWith('legal.')) return false;
  if (key.endsWith('.image') || key.endsWith('.logo') || key.endsWith('.link') || key.endsWith('.visible') || key.endsWith('.enabled')) return false;
  if (key.includes('.social.')) return false;
  return (
    key.startsWith('home.') ||
    key.startsWith('about.') ||
    key.startsWith('courses.') ||
    key.startsWith('contact.') ||
    key.startsWith('site.header.') ||
    key.startsWith('site.footer.')
  );
};

const isMultilineCmsKey = (key: string): boolean =>
  key.includes('subtitle') || key.includes('description') || key.includes('disclaimer') || key.includes('intro.p');

const sanitizeSettingValue = (key: string, value: string): string => {
  if (typeof value !== 'string') return '';
  if (!isPlainTextCmsKey(key)) return value;
  return sanitizePlainCmsText(value, isMultilineCmsKey(key));
};

interface SettingsContextType {
  settings: Record<string, string>;
  loading: boolean;
  isEditing: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  pendingChangesCount: number;
  stageSetting: (key: string, value: string) => void;
  saveAllChanges: () => Promise<void>;
  discardChanges: () => void;
  exitEditMode: () => void;
  setIsEditing: (val: boolean) => void;
  updateSetting: (key: string, value: string) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType>({ 
  settings: {}, 
  loading: true,
  isEditing: false,
  isSaving: false,
  hasUnsavedChanges: false,
  pendingChangesCount: 0,
  stageSetting: () => {},
  saveAllChanges: async () => {},
  discardChanges: () => {},
  exitEditMode: () => {},
  setIsEditing: () => {},
  updateSetting: async () => {},
  refreshSettings: async () => {}
});

const getInitialSettings = (): Record<string, string> => {
  const map: Record<string, string> = { ...defaultCmsContent };
  try {
    const cached = localStorage.getItem('jadmaa_cms_settings');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed['home.training.title'] === 'Training at JADMAA') {
        parsed['home.training.title'] = 'Martial Arts Training at JADMAA Varmakalai';
      }
      if (parsed['home.about.title'] === 'Ancient Power. Modern Training.') {
        parsed['home.about.title'] = 'About JADMAA Varmakalai';
      }
      delete parsed['home.training.title_v2'];
      Object.keys(parsed).forEach((k) => {
        if (typeof parsed[k] === 'string') {
          parsed[k] = sanitizeSettingValue(k, parsed[k]);
        }
      });
      Object.assign(map, parsed);
    }
  } catch (_) {}
  return map;
};

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [baseSettings, setBaseSettings] = useState<Record<string, string>>(getInitialSettings);
  const [draftSettings, setDraftSettings] = useState<Record<string, string>>({});
  const draftRef = useRef<Record<string, string>>({});
  const baseRef = useRef<Record<string, string>>(baseSettings);
  baseRef.current = baseSettings;

  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const setEditMode = (editing: boolean) => {
    setIsEditing(editing);
    if (editing) {
      sessionStorage.setItem('jadmaa_edit_mode', 'true');
    } else {
      sessionStorage.removeItem('jadmaa_edit_mode');
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const editParam = urlParams.get('edit') === 'true';
    const editSession = sessionStorage.getItem('jadmaa_edit_mode') === 'true';
    
    if (editParam || editSession) {
      setIsEditing(true);
      sessionStorage.setItem('jadmaa_edit_mode', 'true');
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetchApi('/settings');
      const map: Record<string, string> = { ...defaultCmsContent };

      if (res.data) {
        res.data.forEach((s: any) => {
          if (s.value !== undefined && s.value !== null) {
            const sanitized = sanitizeSettingValue(s.key, String(s.value));
            if (s.key === 'home.about.title' && sanitized === 'Ancient Power. Modern Training.') {
              map[s.key] = 'About JADMAA Varmakalai';
            } else {
              map[s.key] = sanitized;
            }
          }
        });
      }
      setBaseSettings(map);
      baseRef.current = map;
      try {
        localStorage.setItem('jadmaa_cms_settings', JSON.stringify(map));
      } catch (_) {}
    } catch (err) {
      console.warn('Background settings load failed, using cache/defaults', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const stageSetting = useCallback((key: string, value: string) => {
    const cleanVal = sanitizeSettingValue(key, value);
    const originalValue = baseRef.current[key] ?? defaultCmsContent[key] ?? '';
    const nextDraft = { ...draftRef.current };
    if (cleanVal === originalValue) {
      if (!(key in nextDraft)) return;
      delete nextDraft[key];
    } else {
      nextDraft[key] = cleanVal;
    }
    draftRef.current = nextDraft;
    setDraftSettings(nextDraft);
  }, []);

  const saveAllChanges = async () => {
    const currentDraft = { ...draftRef.current };
    const draftKeys = Object.keys(currentDraft);
    if (draftKeys.length === 0) return;

    setIsSaving(true);
    try {
      await adminApi.updateSettingsBatch(
        draftKeys.map((key) => ({ key, value: currentDraft[key] }))
      );

      setBaseSettings(prev => {
        const merged = { ...prev, ...currentDraft };
        baseRef.current = merged;
        try {
          localStorage.setItem('jadmaa_cms_settings', JSON.stringify(merged));
        } catch (_) {}
        return merged;
      });

      draftRef.current = {};
      setDraftSettings({});
    } catch (err) {
      console.error('Failed to save settings', err);
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const discardChanges = useCallback(() => {
    draftRef.current = {};
    setDraftSettings({});
  }, []);

  const exitEditMode = useCallback(() => {
    sessionStorage.removeItem('jadmaa_edit_mode');
    setIsEditing(false);
    draftRef.current = {};
    setDraftSettings({});
    const url = new URL(window.location.href);
    url.searchParams.delete('edit');
    window.location.href = url.pathname + (url.search ? url.search : '') + (url.hash ? url.hash : '');
  }, []);

  const updateSetting = async (key: string, value: string) => {
    const safeVal = sanitizeSettingValue(key, value ?? '');
    try {
      await adminApi.updateSetting(key, safeVal);
      setBaseSettings(prev => {
        const merged = { ...prev, [key]: safeVal };
        baseRef.current = merged;
        try {
          localStorage.setItem('jadmaa_cms_settings', JSON.stringify(merged));
        } catch (_) {}
        return merged;
      });
      if (key in draftRef.current) {
        const next = { ...draftRef.current };
        delete next[key];
        draftRef.current = next;
        setDraftSettings(next);
      }
    } catch (err) {
      console.error(`Failed to update setting ${key}`, err);
      loadSettings();
      throw err;
    }
  };

  const settings = useMemo(() => ({
    ...baseSettings,
    ...draftSettings,
  }), [baseSettings, draftSettings]);

  const hasUnsavedChanges = Object.keys(draftSettings).length > 0;
  const pendingChangesCount = Object.keys(draftSettings).length;

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        isEditing,
        isSaving,
        hasUnsavedChanges,
        pendingChangesCount,
        stageSetting,
        saveAllChanges,
        discardChanges,
        exitEditMode,
        setIsEditing: setEditMode,
        updateSetting,
        refreshSettings: loadSettings
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);

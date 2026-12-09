let settingsCache: any[] | null = null;
let settingsCacheTime = 0;
const SETTINGS_CACHE_TTL = 1000 * 60 * 10; // 10 minutes

export const getCachedPublicSettings = () => {
  if (settingsCache && Date.now() - settingsCacheTime < SETTINGS_CACHE_TTL) {
    return settingsCache;
  }
  return null;
};

export const setCachedPublicSettings = (data: any[]) => {
  settingsCache = data;
  settingsCacheTime = Date.now();
};

export const invalidateSettingsCache = () => {
  settingsCache = null;
  settingsCacheTime = 0;
};

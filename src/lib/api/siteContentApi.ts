import { API_BASE_URL, fetchApi } from './apiClient';
import type { SiteContent } from '../../types/siteContent';

export interface SiteContentResponse {
  success: boolean;
  data: SiteContent;
  updatedAt?: string;
  source?: string;
  persistedTo?: 'database' | 'settings_fallback';
  syncedToDisk?: boolean;
}

export const siteContentApi = {
  getPublicSiteContent: async (): Promise<SiteContentResponse> => {
    const res = await fetch(`${API_BASE_URL}/site-content`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error?.message || 'Failed to load site content');
    }
    return json as SiteContentResponse;
  },

  saveSiteContent: (data: SiteContent): Promise<SiteContentResponse> =>
    fetchApi<SiteContentResponse>('/site-content', {
      method: 'PUT',
      body: JSON.stringify({ data }),
    }),

  patchAdminSiteContent: (data: Partial<SiteContent>): Promise<SiteContentResponse> =>
    fetchApi<SiteContentResponse>('/admin/site-content', {
      method: 'PATCH',
      body: JSON.stringify({ data }),
    }),
};

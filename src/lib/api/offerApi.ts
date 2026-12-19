import { fetchApi } from './apiClient';
import type { WorkshopContent } from '../workshopContentTypes';
export type { WorkshopContent, WorkshopContentSection } from '../workshopContentTypes';

export interface CourseOfferItem {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description?: string;
  artworkSourceUrl?: string | null;
  workshopContent?: WorkshopContent | null;
  bannerImageUrl?: string | null;
  popupImageUrl?: string | null;
  mobileImageUrl?: string | null;
  galleryImages?: string[];
  category: string;
  customCategory?: string;
  targetAudience?: string;
  branchLocation?: string;
  pricingType: string;
  theme?: 'light' | 'dark';
  primaryColor?: string;
  secondaryColor?: string;
  ctaType?: string;
  ctaText?: string;
  ctaUrl?: string;
  secondaryCtaText?: string;
  secondaryCtaUrl?: string;
  eyebrow?: string;
  headline?: string;
  imagePosition?: string;
  imageFit?: string;
  imageTagline?: string;
  benefits?: string[];
  courseId?: string | null;
  courseTitle?: string | null;
  originalPrice: number;
  offerPrice: number;
  discountAmount: number;
  discountPercent: number;
  currency: string;
  termsAndConditions?: string;
  supportEmail?: string;
  supportPhone?: string;
  status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'EXPIRED' | 'DISABLED' | 'ARCHIVED';
  computedStatus: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'EXPIRED' | 'DISABLED' | 'ARCHIVED';
  isEnabled: boolean;
  showPopup: boolean;
  popupPriority: number;
  startAt?: string | null;
  expiresAt?: string | null;
  eventDate?: string | null;
  countdownEnabled: boolean;
  bookingLimit?: number | null;
  currentBookings: number;
  verifiedBookingsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface OfferBookingItem {
  id: string;
  bookingNumber: string;
  offerId: string;
  offer: { id: string; title: string; slug: string };
  courseId?: string | null;
  course?: { id: string; title: string } | null;
  userId?: string | null;
  user?: { id: string; name: string; email: string; phone?: string } | null;
  paymentId?: string;
  payment?: {
    id: string;
    merchantOrderId: string;
    gatewayTransactionId?: string;
    status: string;
    paidAt?: string;
  };
  enrollmentId?: string;
  enrollment?: { id: string; status: string; enrolledAt: string };
  amount: number;
  currency: string;
  status: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  category?: string;
  notes?: string;
  createdAt: string;
}

export interface OfferSettings {
  popupEnabled: boolean;
  popupDelaySeconds: number;
}

export interface PublicOfferDetails {
  hostedCheckoutEnabled?: boolean;
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  artworkSourceUrl?: string | null;
  workshopContent?: WorkshopContent | null;
  bannerImageUrl?: string | null;
  popupImageUrl?: string | null;
  mobileImageUrl?: string | null;
  galleryImages: string[];
  category: string;
  customCategory?: string;
  targetAudience?: string;
  branchLocation?: string;
  pricingType: string;
  originalPrice: number;
  offerPrice: number;
  discountAmount: number;
  discountPercent: number;
  currency: string;
  theme?: 'light' | 'dark';
  primaryColor?: string;
  secondaryColor?: string;
  ctaType?: string;
  ctaText?: string;
  ctaUrl?: string;
  secondaryCtaText?: string;
  secondaryCtaUrl?: string;
  eyebrow?: string;
  headline?: string;
  imagePosition?: string;
  imageFit?: string;
  imageTagline?: string;
  benefits?: string[];
  termsAndConditions?: string;
  supportEmail: string;
  supportPhone: string;
  countdownEnabled: boolean;
  startAt?: string | null;
  expiresAt?: string | null;
  eventDate?: string | null;
  bookingLimit?: number | null;
  currentBookings: number;
  computedStatus: string;
  isBookable: boolean;
  isEnquiryOnly?: boolean;
  course?: {
    id: string;
    title: string;
    subtitle?: string;
    description: string;
    longDescription?: string;
    thumbnailUrl?: string;
    level: string;
    duration?: string;
    category: string;
    rating: number;
    reviewCount: number;
    totalLessons: number;
    instructor: {
      displayName: string;
      title?: string;
      avatarUrl?: string;
      bio?: string;
    };
    modules: Array<{
      id: string;
      title: string;
      description?: string;
      lessonCount: number;
      lessons: Array<{
        id: string;
        title: string;
        duration: string;
        isFreePreview: boolean;
      }>;
    }>;
  } | null;
}

export interface PaidCampaignRegistration {
  id: string;
  status: 'HOLD' | 'CONFIRMED' | 'EXPIRED';
  amountPaise: number;
  seatNumber?: number | null;
  batchName?: string | null;
  batchTime?: string | null;
  registrationNumber?: string | null;
  checkoutUrl?: string | null;
  confirmedAt?: string | null;
  eventDate?: string | null;
  offer?: { slug: string; title: string };
}

export const offerApi = {
  // Public endpoints
  getActiveBannerOffer: async () => {
    return fetchApi('/offers/active-banner');
  },

  getActivePopupOffer: async () => {
    return fetchApi('/offers/active-popup');
  },

  startCampaignCheckout: (slug: string, data: Record<string, unknown>) =>
    fetchApi<{ success: boolean; data: PaidCampaignRegistration }>(`/offers/${encodeURIComponent(slug)}/checkout`, {
      method: 'POST', body: JSON.stringify(data),
    }),

  getCampaignCheckoutStatus: (slug: string, id: string) =>
    fetchApi<{ success: boolean; data: PaidCampaignRegistration }>(
      `/offers/${encodeURIComponent(slug)}/checkout/${encodeURIComponent(id)}/status`, { method: 'POST' },
    ),

  getMyPaidCampaignRegistrations: () =>
    fetchApi<{ success: boolean; data: PaidCampaignRegistration[] }>('/offers/mine/registrations'),

  getOfferBySlug: async (slug: string, preview = false) => {
    return fetchApi(`/offers/${slug}${preview ? '?preview=true' : ''}`);
  },

  submitOfferEnquiry: async (slug: string, payload: {
    name: string;
    email?: string;
    phone: string;
    branchLocation?: string;
    notes?: string;
  }) => {
    return fetchApi(`/offers/${slug}/enquire`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  initiateOfferBooking: async (slug: string) => {
    return fetchApi(`/offers/${slug}/book`, {
      method: 'POST'
    });
  },

  verifyOfferPayment: async (slug: string, payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    return fetchApi(`/offers/${slug}/verify`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Admin endpoints
  getAdminOffers: async () => {
    return fetchApi('/admin/offers');
  },

  getAdminOfferById: async (id: string) => {
    return fetchApi(`/admin/offers/${id}`);
  },

  createOffer: async (data: any) => {
    return fetchApi('/admin/offers', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateOffer: async (id: string, data: any) => {
    return fetchApi(`/admin/offers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  toggleOffer: async (id: string) => {
    return fetchApi(`/admin/offers/${id}/toggle`, {
      method: 'PATCH'
    });
  },

  duplicateOffer: async (id: string) => {
    return fetchApi(`/admin/offers/${id}/duplicate`, {
      method: 'POST'
    });
  },

  deleteOffer: async (id: string) => {
    return fetchApi(`/admin/offers/${id}`, {
      method: 'DELETE'
    });
  },

  getOfferBookings: async (params: { page?: number; limit?: number; offerId?: string; status?: string; search?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.offerId) query.append('offerId', params.offerId);
    if (params.status) query.append('status', params.status);
    if (params.search) query.append('search', params.search);

    const qs = query.toString();
    return fetchApi(`/admin/offers/bookings${qs ? `?${qs}` : ''}`);
  },

  getOfferSettings: async () => {
    return fetchApi('/admin/offers/settings');
  },

  updateOfferSettings: async (settings: Partial<OfferSettings>) => {
    return fetchApi('/admin/offers/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
  }
};

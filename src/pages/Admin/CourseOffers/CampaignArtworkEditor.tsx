import { useState } from 'react';
import { ImageCropModal } from '../../../components/common/ImageCropModal';
import { uploadApi } from '../../../lib/api/uploadApi';
import { CampaignImageUploader } from './CampaignImageUploader';

export type ArtworkFields = {
  artworkSourceUrl: string;
  bannerImageUrl: string;
  mobileImageUrl: string;
  popupImageUrl: string;
};

const placements = [
  { key: 'bannerImageUrl', id: 'desktop', label: 'Desktop Landing Page', ratio: '16:9', shape: 'aspect-video' },
  { key: 'mobileImageUrl', id: 'mobile', label: 'Mobile Landing Page', ratio: '4:5', shape: 'aspect-[4/5]' },
  { key: 'popupImageUrl', id: 'popup', label: 'Popup', ratio: '1:1', shape: 'aspect-square' },
] as const;

export function CampaignArtworkEditor({ value, onChange, onBusyChange }: {
  value: ArtworkFields;
  onChange: (update: (previous: ArtworkFields) => ArtworkFields) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [placement, setPlacement] = useState<typeof placements[number] | null>(null);
  const [busy, setBusy] = useState(false);
  const setArtworkBusy = (next: boolean) => { setBusy(next); onBusyChange(next); };

  return (
    <div className="space-y-4">
      <CampaignImageUploader
        label="Original Campaign Image"
        sublabel="Upload once. Adjust its framing separately below."
        recommendedAspect="Any aspect ratio"
        previewHeightClass="h-40 w-full"
        value={value.artworkSourceUrl}
        allowCrop={false}
        requireStoredUrl
        onBusyChange={setArtworkBusy}
        onChange={(url) => onChange(() => ({
          artworkSourceUrl: url, bannerImageUrl: '', mobileImageUrl: '', popupImageUrl: '',
        }))}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        {placements.map((item) => {
          const image = value[item.key] || value.artworkSourceUrl;
          return (
            <section key={item.key} aria-label={item.label} className="rounded-xl border border-gray-200 bg-white p-3">
              <h3 className="text-xs font-bold text-gray-900">{item.label}</h3>
              <div className={`mt-2 mx-auto max-h-40 overflow-hidden rounded-md bg-gray-100 ${item.shape}`}>
                {image ? <img src={image} alt={`${item.label} image preview`} className="h-full w-full object-contain" />
                  : <p className="p-2 text-xs text-gray-500">Upload an original image first.</p>}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" disabled={!value.artworkSourceUrl || busy} onClick={() => setPlacement(item)}
                  aria-label={`Crop & Adjust ${item.label}`}
                  className="rounded border border-gray-300 px-2 py-1 text-xs font-semibold text-gray-800 disabled:opacity-50">
                  Crop &amp; Adjust
                </button>
                {value[item.key] && value[item.key] !== value.artworkSourceUrl && (
                  <button type="button" disabled={busy} aria-label={`Reset ${item.label} crop`}
                    onClick={() => onChange((prev) => ({ ...prev, [item.key]: '' }))}
                    className="px-1 py-1 text-xs text-red-700">Reset crop</button>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {placement && value.artworkSourceUrl && (
        <ImageCropModal
          isOpen imageUrl={value.artworkSourceUrl} title={`Crop & Adjust: ${placement.label}`}
          aspectRatioPreset={placement.ratio} preserveTransparency
          onClose={() => { if (!busy) setPlacement(null); }}
          onSave={async (image) => {
            setArtworkBusy(true);
            try {
              const url = await uploadApi.uploadImage(image, `campaign-${placement.id}.webp`);
              if (!url || url.startsWith('data:')) throw new Error('Campaign crop could not be saved to storage.');
              onChange((prev) => ({ ...prev, [placement.key]: url }));
              setPlacement(null);
            } finally {
              setArtworkBusy(false);
            }
          }}
        />
      )}
    </div>
  );
}

import { useRef, useState } from 'react';
import { applyBranding, uploadBrandingIcon, type BrandingInfo } from '../../lib/branding';
import { BACKEND_ENABLED } from '../../lib/supabase';

interface BrandingTabProps {
  lecturerId: string | null;
  branding: BrandingInfo | null;
  onChanged: (branding: BrandingInfo) => void;
}

export default function BrandingTab({ lecturerId, branding, onChanged }: BrandingTabProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!lecturerId) {
      setError('Sign in with a real lecturer account to change the app icon (preview mode can\'t save it).');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const result = await uploadBrandingIcon(file, lecturerId);
      await applyBranding(result);
      onChanged(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not upload that image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  if (!BACKEND_ENABLED) {
    return (
      <div className="acard">
        <div className="flabel">App icon</div>
        <div style={{ fontSize: 12, color: '#6b9e70' }}>Connect a Supabase backend to change the installed app icon — see the README.</div>
      </div>
    );
  }

  return (
    <div className="acard">
      <div className="flabel">App icon</div>
      <div style={{ fontSize: 12, color: '#e8f0e0', marginBottom: 12, lineHeight: 1.6 }}>
        This is the icon students see when they install WildWatch to their home screen, and the browser tab favicon. Upload a square image — 512×512px or larger works best.
      </div>

      {branding && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <img src={branding.iconUrl} alt="Current app icon" style={{ width: 64, height: 64, borderRadius: 12, border: '1px solid #2a1a4a', objectFit: 'cover' }} />
          <div style={{ fontSize: 11, color: '#6b9e70' }}>Current icon<br />{branding.iconWidth}×{branding.iconHeight}px</div>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      <button className="adm-btn" style={{ textAlign: 'center', borderColor: '#7c3aed', color: '#c084fc' }} disabled={uploading} onClick={() => fileRef.current?.click()}>
        {uploading ? 'Uploading…' : '🖼 Upload new icon'}
      </button>

      {error && <div style={{ color: '#ef4444', fontSize: 12, marginTop: 10 }}>{error}</div>}

      <div style={{ fontSize: 11, color: '#6b9e70', marginTop: 12, lineHeight: 1.6 }}>
        This updates immediately for anyone opening or newly installing the app. A phone that already has WildWatch on its home screen may keep the old icon until the OS refreshes it on its own — removing and re-adding the home screen icon forces the update there.
      </div>
    </div>
  );
}

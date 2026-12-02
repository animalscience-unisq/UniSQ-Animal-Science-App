import { useEffect, useRef, useState } from 'react';
import { applyBranding, updateAppName, uploadBrandingIcon, type BrandingInfo } from '../../lib/branding';
import { useBrandingStore } from '../../stores/brandingStore';
import { BACKEND_ENABLED } from '../../lib/supabase';

interface BrandingTabProps {
  lecturerId: string | null;
  branding: BrandingInfo | null;
  onChanged: (branding: BrandingInfo) => void;
}

export default function BrandingTab({ lecturerId, branding, onChanged }: BrandingTabProps) {
  const [uploading, setUploading] = useState(false);
  const [iconError, setIconError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [nameInput, setNameInput] = useState(branding?.appName ?? '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  // Keep the input in sync if branding loads in (or changes) after
  // this tab is already mounted, without clobbering mid-edit typing.
  useEffect(() => {
    if (branding) setNameInput((prev) => (prev === '' ? branding.appName : prev));
  }, [branding?.appName]);

  const handleFile = async (file: File) => {
    if (!lecturerId) {
      setIconError("Sign in with a real lecturer account to change the app icon (preview mode can't save it).");
      return;
    }
    setIconError(null);
    setUploading(true);
    try {
      const result = await uploadBrandingIcon(file, lecturerId);
      await applyBranding(result);
      useBrandingStore.getState().setAppName(result.appName);
      onChanged(result);
    } catch (e) {
      setIconError(e instanceof Error ? e.message : 'Could not upload that image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveName = async () => {
    if (!lecturerId) {
      setNameError("Sign in with a real lecturer account to rename the app (preview mode can't save it).");
      return;
    }
    setNameError(null);
    setSavingName(true);
    try {
      const result = await updateAppName(nameInput, lecturerId);
      await applyBranding(result);
      useBrandingStore.getState().setAppName(result.appName);
      onChanged(result);
    } catch (e) {
      setNameError(e instanceof Error ? e.message : 'Could not save that name.');
    } finally {
      setSavingName(false);
    }
  };

  if (!BACKEND_ENABLED) {
    return (
      <div className="acard">
        <div className="flabel">App name &amp; icon</div>
        <div style={{ fontSize: 12, color: '#6b9e70' }}>Connect a Supabase backend to change the app's name or icon — see the README.</div>
      </div>
    );
  }

  return (
    <>
      <div className="acard">
        <div className="flabel">App name</div>
        <div style={{ fontSize: 12, color: '#e8f0e0', marginBottom: 12, lineHeight: 1.6 }}>
          Shown in the browser tab, at the top of the app while it's in use, on the join screen, and as the
          "Add to Home Screen" name. Changes apply immediately for everyone — no redeploy needed.
        </div>
        <input className="finput" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="e.g. UniSQ Animal Science" maxLength={60} />
        {nameError && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 8 }}>{nameError}</div>}
        <button className="adm-btn" style={{ textAlign: 'center', borderColor: '#7c3aed', color: '#c084fc' }} disabled={savingName || !nameInput.trim()} onClick={handleSaveName}>
          {savingName ? 'Saving…' : '💾 Save app name'}
        </button>
      </div>

      <div className="acard">
        <div className="flabel">App icon</div>
        <div style={{ fontSize: 12, color: '#e8f0e0', marginBottom: 12, lineHeight: 1.6 }}>
          This is the icon students see when they install the app to their home screen, and the browser tab favicon. Upload a square image — 512×512px or larger works best.
        </div>

        {branding?.iconUrl && (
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

        {iconError && <div style={{ color: '#ef4444', fontSize: 12, marginTop: 10 }}>{iconError}</div>}

        <div style={{ fontSize: 11, color: '#6b9e70', marginTop: 12, lineHeight: 1.6 }}>
          This updates immediately for anyone opening or newly installing the app. A phone that already has it on its home screen may keep the old icon until the OS refreshes it on its own — removing and re-adding the home screen icon forces the update there.
        </div>
      </div>
    </>
  );
}

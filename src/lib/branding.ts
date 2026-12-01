import { supabase, BACKEND_ENABLED } from './supabase';

export interface BrandingInfo {
  iconUrl: string;
  iconWidth: number;
  iconHeight: number;
}

// Reads natural pixel dimensions from an image file before upload, so
// the dynamically-built manifest below can declare an accurate `sizes`
// value — a mismatched sizes attribute is why some browsers silently
// ignore a custom PWA icon.
function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image file.'));
    };
    img.src = url;
  });
}

export async function fetchBranding(): Promise<BrandingInfo | null> {
  if (!BACKEND_ENABLED) return null;
  const { data } = await supabase!.from('app_branding').select('*').eq('id', 'default').maybeSingle();
  if (!data?.icon_url) return null;
  return { iconUrl: data.icon_url, iconWidth: data.icon_width ?? 512, iconHeight: data.icon_height ?? 512 };
}

// Uploads a lecturer-supplied image to the public `branding` storage
// bucket, records it as the current app icon, and returns it so the
// caller can apply it immediately without a reload.
export async function uploadBrandingIcon(file: File, lecturerId: string): Promise<BrandingInfo> {
  if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to change the app icon.');
  const { width, height } = await readImageDimensions(file);
  const ext = file.name.split('.').pop() || 'png';
  const path = `icon-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase!.storage.from('branding').upload(path, file, {
    upsert: true,
    contentType: file.type || 'image/png',
  });
  if (uploadError) throw uploadError;

  const { data: publicUrlData } = supabase!.storage.from('branding').getPublicUrl(path);
  const iconUrl = publicUrlData.publicUrl;

  const { error: upsertError } = await supabase!.from('app_branding').upsert({
    id: 'default',
    icon_url: iconUrl,
    icon_width: width,
    icon_height: height,
    updated_at: new Date().toISOString(),
    updated_by: lecturerId,
  });
  if (upsertError) throw upsertError;

  return { iconUrl, iconWidth: width, iconHeight: height };
}

function setLinkHref(rel: string, href: string) {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.href = href;
}

// Applies a custom icon live, in the current tab, without a rebuild:
// swaps the favicon and apple-touch-icon <link> tags directly, and
// rebuilds the PWA manifest in memory (as a Blob URL) with the custom
// icon's real dimensions so "Add to Home Screen" picks it up too.
//
// Caveat worth knowing: this changes what every *new* visit and *new*
// install sees immediately. A device that already has WildWatch
// installed on its home screen may keep showing the old icon until
// the OS/browser refreshes its cached copy of the manifest (timing
// varies by platform) — removing and re-adding it guarantees the
// update there.
export async function applyBranding(branding: BrandingInfo | null): Promise<void> {
  if (!branding) return;
  const { iconUrl, iconWidth, iconHeight } = branding;
  setLinkHref('icon', iconUrl);
  setLinkHref('apple-touch-icon', iconUrl);

  try {
    const res = await fetch('/manifest.webmanifest');
    const manifest = await res.json();
    manifest.icons = [
      { src: iconUrl, sizes: `${iconWidth}x${iconHeight}`, type: 'image/png', purpose: 'any' },
    ];
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    setLinkHref('manifest', URL.createObjectURL(blob));
  } catch {
    // Best-effort — the static bundled icons remain as a fallback for
    // the installed-app icon if the manifest patch fails for any reason.
  }
}

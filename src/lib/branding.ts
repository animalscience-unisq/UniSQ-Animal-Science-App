import { supabase, BACKEND_ENABLED } from './supabase';

// Used until a lecturer sets a custom name from the admin panel (or
// when no backend is connected at all), and baked into index.html /
// vite.config.ts's PWA manifest as the build-time default too, so the
// very first paint — before this module's fetch/patch below can run —
// already shows the right name instead of a placeholder.
export const DEFAULT_APP_NAME = 'UniSQ Animal Science';

export interface BrandingInfo {
  appName: string;
  iconUrl: string | null;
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

export async function fetchBranding(): Promise<BrandingInfo> {
  if (!BACKEND_ENABLED) return { appName: DEFAULT_APP_NAME, iconUrl: null, iconWidth: 512, iconHeight: 512 };
  const { data } = await supabase!.from('app_branding').select('*').eq('id', 'default').maybeSingle();
  return {
    appName: (data?.app_name && data.app_name.trim()) || DEFAULT_APP_NAME,
    iconUrl: data?.icon_url ?? null,
    iconWidth: data?.icon_width ?? 512,
    iconHeight: data?.icon_height ?? 512,
  };
}

// Uploads a lecturer-supplied image to the public `branding` storage
// bucket, records it as the current app icon, and returns the full
// current branding (re-fetched, so a previously-set custom app name
// isn't lost) so the caller can apply it immediately without a reload.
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

  return fetchBranding();
}

// Sets the app-wide display name — same re-fetch-after-write pattern
// as the icon upload above, so an existing custom icon isn't lost.
export async function updateAppName(name: string, lecturerId: string): Promise<BrandingInfo> {
  if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to change the app name.');
  const trimmed = name.trim();
  if (!trimmed) throw new Error('App name cannot be empty.');
  const { error } = await supabase!.from('app_branding').upsert({
    id: 'default',
    app_name: trimmed,
    updated_at: new Date().toISOString(),
    updated_by: lecturerId,
  });
  if (error) throw error;
  return fetchBranding();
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

function setMetaContent(name: string, content: string) {
  const meta = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (meta) meta.content = content;
}

// Applies the current name/icon live, in the current tab, without a
// rebuild: swaps the browser tab title, the iOS home-screen-label meta
// tag, the favicon/apple-touch-icon <link> tags, and rebuilds the PWA
// manifest in memory (as a Blob URL) so "Add to Home Screen" picks up
// both the name and (if set) the custom icon's real dimensions.
//
// Caveat worth knowing: this changes what every *new* visit and *new*
// install sees immediately. A device that already has the app
// installed on its home screen may keep showing the old name/icon
// until the OS/browser refreshes its cached copy of the manifest
// (timing varies by platform) — removing and re-adding it guarantees
// the update there.
export async function applyBranding(branding: BrandingInfo): Promise<void> {
  document.title = `${branding.appName} — Field Activity`;
  setMetaContent('apple-mobile-web-app-title', branding.appName);

  if (branding.iconUrl) {
    setLinkHref('icon', branding.iconUrl);
    setLinkHref('apple-touch-icon', branding.iconUrl);
  }

  try {
    const res = await fetch('/manifest.webmanifest');
    const manifest = await res.json();
    manifest.name = `${branding.appName} — Field Activity`;
    // Home-screen labels truncate long names inconsistently across
    // platforms, so short_name gets an explicit, shorter cut rather
    // than leaving it to each OS's own truncation.
    manifest.short_name = branding.appName.length > 14 ? `${branding.appName.slice(0, 13)}…` : branding.appName;
    if (branding.iconUrl) {
      manifest.icons = [
        { src: branding.iconUrl, sizes: `${branding.iconWidth}x${branding.iconHeight}`, type: 'image/png', purpose: 'any' },
      ];
    }
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    setLinkHref('manifest', URL.createObjectURL(blob));
  } catch {
    // Best-effort — the static bundled manifest remains as a fallback
    // if this patch fails for any reason.
  }
}

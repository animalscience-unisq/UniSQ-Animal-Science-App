import { useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { useSessionStore } from '../../stores/sessionStore';
import { useUiStore } from '../../stores/uiStore';
import type { Site } from '../../types';

export default function BoundsEditor() {
  const sites = useSessionStore((s) => s.activity?.sites ?? []);
  const updateSites = useSessionStore((s) => s.updateSites);
  const showMessage = useUiStore((s) => s.showMessage);

  return (
    <>
      {sites.map((site) => (
        <SiteBoundsSection key={site.id} site={site} onSaved={(updated) => {
          updateSites((all) => all.map((s) => (s.id === updated.id ? updated : s)));
          showMessage(`${updated.name} boundary saved!`);
        }} />
      ))}
    </>
  );
}

function SiteBoundsSection({ site, onSaved }: { site: Site; onSaved: (site: Site) => void }) {
  const [swLat, setSwLat] = useState(String(site.sw[0]));
  const [swLng, setSwLng] = useState(String(site.sw[1]));
  const [neLat, setNeLat] = useState(String(site.ne[0]));
  const [neLng, setNeLng] = useState(String(site.ne[1]));
  const [saving, setSaving] = useState(false);

  async function save() {
    const nums = [swLat, swLng, neLat, neLng].map(Number);
    if (nums.some(Number.isNaN)) return;
    setSaving(true);
    const updated: Site = { ...site, sw: [nums[0], nums[1]], ne: [nums[2], nums[3]] };
    try {
      await dataLayer.updateSite(updated);
      onSaved(updated);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 10, letterSpacing: 2, color: site.color, marginBottom: 8, fontWeight: 'bold' }}>{site.name.toUpperCase()} BOUNDARY</div>
      <div style={{ fontSize: 11, color: '#4a7a4e', marginBottom: 12, lineHeight: 1.6 }}>SW = south-west corner, NE = north-east corner.</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
        <Field label="SW Latitude" value={swLat} onChange={setSwLat} />
        <Field label="SW Longitude" value={swLng} onChange={setSwLng} />
        <Field label="NE Latitude" value={neLat} onChange={setNeLat} />
        <Field label="NE Longitude" value={neLng} onChange={setNeLng} />
      </div>
      <button className="adm-btn" style={{ borderColor: '#22c55e', color: '#86efac', marginBottom: 16 }} disabled={saving} onClick={save}>
        {saving ? 'Saving…' : '✅ Save & Redraw'}
      </button>
      <div style={{ height: 1, background: '#1a1a3a' }} />
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label style={{ fontSize: 10, color: '#86efac', letterSpacing: 1, fontWeight: 'bold', display: 'block', marginBottom: 4 }}>{label}</label>
      <input className="finput" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

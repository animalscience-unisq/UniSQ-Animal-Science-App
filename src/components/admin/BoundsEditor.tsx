import { useState } from 'react';
import type { Site } from '../../types';

interface BoundsEditorProps {
  site: Site;
  onSave: (site: Site) => Promise<void>;
  onCancel: () => void;
}

// Simple numeric-field bounds editor (SW/NE corners) — deliberately
// not a draggable-rectangle map tool, since lecturers in the field
// are more likely to paste coordinates from a GPS app than drag
// corners precisely on a small phone screen.
export default function BoundsEditor({ site, onSave, onCancel }: BoundsEditorProps) {
  const [swLat, setSwLat] = useState(String(site.sw[0]));
  const [swLng, setSwLng] = useState(String(site.sw[1]));
  const [neLat, setNeLat] = useState(String(site.ne[0]));
  const [neLng, setNeLng] = useState(String(site.ne[1]));
  const [color, setColor] = useState(site.color);
  const [name, setName] = useState(site.name);
  const [saving, setSaving] = useState(false);

  const valid = [swLat, swLng, neLat, neLng].every((v) => v.trim() !== '' && !Number.isNaN(Number(v)));

  const save = async () => {
    setSaving(true);
    try {
      await onSave({
        ...site,
        name,
        color,
        sw: [Number(swLat), Number(swLng)],
        ne: [Number(neLat), Number(neLng)],
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="acard">
      <label className="flabel">Site name</label>
      <input className="finput" value={name} onChange={(e) => setName(e.target.value)} />
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <label className="flabel">SW latitude</label>
          <input className="finput" value={swLat} onChange={(e) => setSwLat(e.target.value)} />
        </div>
        <div style={{ flex: 1 }}>
          <label className="flabel">SW longitude</label>
          <input className="finput" value={swLng} onChange={(e) => setSwLng(e.target.value)} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <label className="flabel">NE latitude</label>
          <input className="finput" value={neLat} onChange={(e) => setNeLat(e.target.value)} />
        </div>
        <div style={{ flex: 1 }}>
          <label className="flabel">NE longitude</label>
          <input className="finput" value={neLng} onChange={(e) => setNeLng(e.target.value)} />
        </div>
      </div>
      <label className="flabel">Boundary colour</label>
      <input className="finput" type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ padding: 4, height: 40 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="adm-btn" style={{ flex: 1, textAlign: 'center' }} disabled={!valid || saving} onClick={save}>
          {saving ? 'Saving…' : '💾 Save bounds'}
        </button>
        <button className="adm-btn" style={{ flex: 1, textAlign: 'center' }} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

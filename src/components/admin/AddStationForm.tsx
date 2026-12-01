import { useState } from 'react';
import type { ObservationStation, RescueStation, Site, Station, StationType } from '../../types';

interface AddStationFormProps {
  sites: Site[];
  stationCount: number;
  onCreate: (station: Omit<Station, 'id' | 'activitySetId'>) => Promise<void>;
}

// Minimal viable "add station" form — enough fields to get a working
// pin on the map immediately; a lecturer fleshes out quiz questions,
// treatments, or extra observation fields afterwards in the Edit tab.
export default function AddStationForm({ sites, stationCount, onCreate }: AddStationFormProps) {
  const [type, setType] = useState<StationType>('observation');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [siteId, setSiteId] = useState<string>(sites[0]?.id ?? '');
  const [zone, setZone] = useState(sites[0]?.name.toUpperCase() ?? '');
  const [emoji, setEmoji] = useState(type === 'observation' ? '👁' : '🚨');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latNum = Number(lat);
  const lngNum = Number(lng);
  const valid = !Number.isNaN(latNum) && !Number.isNaN(lngNum) && lat.trim() !== '' && lng.trim() !== '' && title.trim() !== '';

  const create = async () => {
    setError(null);
    setCreating(true);
    try {
      const base = {
        siteId: siteId || null,
        lat: latNum,
        lng: lngNum,
        zone,
        emoji,
        order: stationCount + 1,
        custom: true,
      };
      if (type === 'observation') {
        const station: Omit<ObservationStation, 'id' | 'activitySetId'> = {
          ...base,
          type: 'observation',
          title,
          colour: '#0ea5e9',
          activityCode: 'CUSTOM',
          activityLabel: 'Observation',
          description,
          behaviourTags: [],
          fields: [{ id: 'notes', label: 'Field notes', type: 'area', placeholder: 'Record your observations here' }],
          unlockMessage: 'Observation logged!',
        };
        await onCreate(station);
      } else {
        const station: Omit<RescueStation, 'id' | 'activitySetId'> = {
          ...base,
          type: 'rescue',
          animal: title,
          severity: 'MEDIUM',
          locationLabel: zone,
          description,
          fieldNotes: '',
          conservationStatus: '',
          referral: '',
          quiz: [],
          treatments: [],
        };
        await onCreate(station);
      }
      setLat(''); setLng(''); setTitle(''); setDescription('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the station.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="acard">
      <div className="flabel">New station type</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <button className={`atab${type === 'observation' ? ' on' : ''}`} onClick={() => { setType('observation'); setEmoji('👁'); }}>👁 Observation</button>
        <button className={`atab${type === 'rescue' ? ' on' : ''}`} onClick={() => { setType('rescue'); setEmoji('🚨'); }}>🚨 Rescue</button>
      </div>

      <label className="flabel">{type === 'observation' ? 'Title' : 'Animal name'}</label>
      <input className="finput" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={type === 'observation' ? 'e.g. Pond edge' : 'e.g. Grey-headed flying fox'} />

      <label className="flabel">Description</label>
      <textarea className="finput" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />

      {sites.length > 0 && (
        <>
          <label className="flabel">Site</label>
          <select className="finput" value={siteId} onChange={(e) => { setSiteId(e.target.value); const s = sites.find((x) => x.id === e.target.value); if (s) setZone(s.name.toUpperCase()); }}>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </>
      )}

      <label className="flabel">Zone label</label>
      <input className="finput" value={zone} onChange={(e) => setZone(e.target.value)} />

      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <label className="flabel">Latitude</label>
          <input className="finput" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="-27.6001" />
        </div>
        <div style={{ flex: 1 }}>
          <label className="flabel">Longitude</label>
          <input className="finput" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="151.9315" />
        </div>
        <div style={{ width: 70 }}>
          <label className="flabel">Emoji</label>
          <input className="finput" value={emoji} onChange={(e) => setEmoji(e.target.value)} />
        </div>
      </div>

      <div style={{ fontSize: 11, color: '#6b9e70', marginBottom: 10 }}>
        Tip: open your phone's maps app, drop a pin at the spot, and copy the coordinates shown there.
      </div>

      {error && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 10 }}>{error}</div>}

      <button className="adm-btn" style={{ textAlign: 'center', borderColor: '#7c3aed', color: '#c084fc' }} disabled={!valid || creating} onClick={create}>
        {creating ? 'Creating…' : `➕ Add ${type} station`}
      </button>
    </div>
  );
}

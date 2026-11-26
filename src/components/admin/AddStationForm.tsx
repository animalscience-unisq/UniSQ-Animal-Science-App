import { useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { useSessionStore } from '../../stores/sessionStore';
import { useUiStore } from '../../stores/uiStore';
import type { ObservationStation } from '../../types';

export default function AddStationForm({ onDone }: { onDone: () => void }) {
  const activity = useSessionStore((s) => s.activity);
  const updateStations = useSessionStore((s) => s.updateStations);
  const showMessage = useUiStore((s) => s.showMessage);

  const [title, setTitle] = useState('');
  const [videoId, setVideoId] = useState('');
  const [description, setDescription] = useState('');
  const [activityCode, setActivityCode] = useState('');
  const [zone, setZone] = useState(activity?.sites[0]?.name ?? 'CAMPUS');
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!title.trim() || !activity) {
      showMessage('Please enter a station title.');
      return;
    }
    setSaving(true);
    const newStation: Omit<ObservationStation, 'id' | 'activitySetId'> = {
      siteId: activity.sites.find((s) => s.name === zone)?.id ?? null,
      lat: activity.set.centre[0],
      lng: activity.set.centre[1],
      zone,
      emoji: '🔍',
      order: activity.stations.length + 1,
      custom: true,
      type: 'observation',
      title: title.trim(),
      colour: '#a855f7',
      activityCode: activityCode.trim() || 'B1',
      activityLabel: 'Observation',
      videoId: videoId.trim() || undefined,
      description: description.trim(),
      behaviourTags: tags.split('\n').map((s) => s.trim()).filter(Boolean),
      fields: [{ id: 'notes', label: 'Field notes', type: 'area', placeholder: 'Record your observations here' }],
      unlockMessage: 'Observation logged! Transfer to your worksheet.',
    };
    try {
      const created = await dataLayer.createStation(activity.set.id, newStation);
      updateStations((stations) => [...stations, created]);
      showMessage(`${title} added! Use Drag mode to position it on the map.`);
      onDone();
    } catch (e) {
      showMessage(e instanceof Error ? e.message : 'Could not add station.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div style={{ fontSize: 10, letterSpacing: 2, color: '#22c55e', marginBottom: 12 }}>ADD NEW OBSERVATION STATION</div>
      <div style={{ fontSize: 12, color: '#4a7a4e', marginBottom: 14 }}>New stations are added as observation activities.</div>

      <label className="flabel">STATION TITLE</label>
      <input className="finput" placeholder="e.g. Library Pond" value={title} onChange={(e) => setTitle(e.target.value)} />
      <label className="flabel">YOUTUBE VIDEO ID</label>
      <input className="finput" placeholder="e.g. dQw4w9WgXcQ" value={videoId} onChange={(e) => setVideoId(e.target.value)} />
      <label className="flabel">DESCRIPTION</label>
      <textarea className="finput" rows={3} placeholder="What students will observe here" value={description} onChange={(e) => setDescription(e.target.value)} />

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <label className="flabel">WORKSHEET CODE</label>
          <input className="finput" style={{ marginBottom: 0 }} placeholder="e.g. B3" value={activityCode} onChange={(e) => setActivityCode(e.target.value)} />
        </div>
        <div style={{ flex: 1 }}>
          <label className="flabel">SITE / ZONE</label>
          <select className="finput" style={{ marginBottom: 0 }} value={zone} onChange={(e) => setZone(e.target.value)}>
            {(activity?.sites ?? []).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <label className="flabel">BEHAVIOUR TAGS (one per line)</label>
      <textarea className="finput" rows={4} placeholder={'Foraging\nResting\nAlert'} value={tags} onChange={(e) => setTags(e.target.value)} />

      <div style={{ background: '#0d1a10', border: '1px solid #1a4a22', borderRadius: 8, padding: 10, marginBottom: 14, fontSize: 11, color: '#6b9e70' }}>
        Station is placed at the activity centre. Use Drag mode in Overview to reposition it.
      </div>

      <button className="btn-p" style={{ textAlign: 'center' }} disabled={saving} onClick={submit}>{saving ? 'Adding…' : '+ Add Station to Map'}</button>
    </>
  );
}

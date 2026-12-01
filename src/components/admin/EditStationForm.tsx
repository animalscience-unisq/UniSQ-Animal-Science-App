import { useState } from 'react';
import type { ObservationStation, RescueStation, Station } from '../../types';

interface EditStationFormProps {
  station: Station;
  onSave: (station: Station) => Promise<void>;
  onDelete: (station: Station) => Promise<void>;
  onCancel: () => void;
}

// Generic JSON-ish editor for the parts of a station that vary by type
// (fields/behaviourTags for observations, quiz/treatments for rescues).
// Lecturers comfortable editing a worksheet can edit these as plain
// text; the shape is validated with JSON.parse before saving.
export default function EditStationForm({ station, onSave, onDelete, onCancel }: EditStationFormProps) {
  const [lat, setLat] = useState(String(station.lat));
  const [lng, setLng] = useState(String(station.lng));
  const [zone, setZone] = useState(station.zone);
  const [emoji, setEmoji] = useState(station.emoji);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [obsTitle, setObsTitle] = useState(station.type === 'observation' ? station.title : '');
  const [obsDescription, setObsDescription] = useState(station.type === 'observation' ? station.description : '');
  const [obsTagsText, setObsTagsText] = useState(station.type === 'observation' ? station.behaviourTags.join(', ') : '');
  const [obsFieldsJson, setObsFieldsJson] = useState(station.type === 'observation' ? JSON.stringify(station.fields, null, 2) : '');
  const [obsUnlock, setObsUnlock] = useState(station.type === 'observation' ? station.unlockMessage : '');
  const [obsColour, setObsColour] = useState(station.type === 'observation' ? station.colour : '#0ea5e9');
  const [obsActivityCode, setObsActivityCode] = useState(station.type === 'observation' ? station.activityCode : '');
  const [obsActivityLabel, setObsActivityLabel] = useState(station.type === 'observation' ? station.activityLabel : '');
  const [obsVideoId, setObsVideoId] = useState(station.type === 'observation' ? (station.videoId ?? '') : '');

  const [resAnimal, setResAnimal] = useState(station.type === 'rescue' ? station.animal : '');
  const [resDescription, setResDescription] = useState(station.type === 'rescue' ? station.description : '');
  const [resLocation, setResLocation] = useState(station.type === 'rescue' ? station.locationLabel : '');
  const [resQuizJson, setResQuizJson] = useState(station.type === 'rescue' ? JSON.stringify(station.quiz, null, 2) : '');
  const [resTreatmentsJson, setResTreatmentsJson] = useState(station.type === 'rescue' ? JSON.stringify(station.treatments, null, 2) : '');
  const [resFieldNotes, setResFieldNotes] = useState(station.type === 'rescue' ? station.fieldNotes : '');
  const [resConservation, setResConservation] = useState(station.type === 'rescue' ? station.conservationStatus : '');
  const [resReferral, setResReferral] = useState(station.type === 'rescue' ? station.referral : '');
  const [resVideoId, setResVideoId] = useState(station.type === 'rescue' ? (station.videoId ?? '') : '');

  const latNum = Number(lat);
  const lngNum = Number(lng);
  const coordsValid = !Number.isNaN(latNum) && !Number.isNaN(lngNum);

  const save = async () => {
    setJsonError(null);
    try {
      let updated: Station;
      if (station.type === 'observation') {
        const fields = JSON.parse(obsFieldsJson || '[]');
        const base: ObservationStation = {
          ...station,
          lat: latNum, lng: lngNum, zone, emoji,
          title: obsTitle, description: obsDescription, unlockMessage: obsUnlock,
          colour: obsColour, activityCode: obsActivityCode, activityLabel: obsActivityLabel,
          videoId: obsVideoId.trim() || undefined,
          behaviourTags: obsTagsText.split(',').map((t) => t.trim()).filter(Boolean),
          fields,
        };
        updated = base;
      } else {
        const quiz = JSON.parse(resQuizJson || '[]');
        const treatments = JSON.parse(resTreatmentsJson || '[]');
        const base: RescueStation = {
          ...station,
          lat: latNum, lng: lngNum, zone, emoji,
          animal: resAnimal, description: resDescription, locationLabel: resLocation,
          fieldNotes: resFieldNotes, conservationStatus: resConservation, referral: resReferral,
          videoId: resVideoId.trim() || undefined,
          quiz, treatments,
        };
        updated = base;
      }
      setSaving(true);
      await onSave(updated);
    } catch (e) {
      setJsonError(e instanceof Error ? `Invalid JSON: ${e.message}` : 'Invalid JSON in one of the fields above.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="acard">
      <div className="flabel">{station.type === 'observation' ? '👁 Observation station' : '🚨 Rescue station'}</div>

      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <label className="flabel">Latitude</label>
          <input className="finput" value={lat} onChange={(e) => setLat(e.target.value)} />
        </div>
        <div style={{ flex: 1 }}>
          <label className="flabel">Longitude</label>
          <input className="finput" value={lng} onChange={(e) => setLng(e.target.value)} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <label className="flabel">Zone label</label>
          <input className="finput" value={zone} onChange={(e) => setZone(e.target.value)} />
        </div>
        <div style={{ width: 80 }}>
          <label className="flabel">Emoji</label>
          <input className="finput" value={emoji} onChange={(e) => setEmoji(e.target.value)} />
        </div>
      </div>

      {station.type === 'observation' ? (
        <>
          <label className="flabel">Title</label>
          <input className="finput" value={obsTitle} onChange={(e) => setObsTitle(e.target.value)} />
          <label className="flabel">Description</label>
          <textarea className="finput" rows={3} value={obsDescription} onChange={(e) => setObsDescription(e.target.value)} />
          <label className="flabel">Behaviour tags (comma-separated)</label>
          <input className="finput" value={obsTagsText} onChange={(e) => setObsTagsText(e.target.value)} />
          <label className="flabel">Unlock message</label>
          <input className="finput" value={obsUnlock} onChange={(e) => setObsUnlock(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <label className="flabel">Activity code</label>
              <input className="finput" value={obsActivityCode} onChange={(e) => setObsActivityCode(e.target.value)} placeholder="e.g. B2" />
            </div>
            <div style={{ flex: 2 }}>
              <label className="flabel">Activity label</label>
              <input className="finput" value={obsActivityLabel} onChange={(e) => setObsActivityLabel(e.target.value)} placeholder="e.g. Scan Sampling" />
            </div>
            <div style={{ width: 70 }}>
              <label className="flabel">Colour</label>
              <input className="finput" type="color" value={obsColour} onChange={(e) => setObsColour(e.target.value)} style={{ padding: 4, height: 40 }} />
            </div>
          </div>
          <label className="flabel">Briefing video — YouTube ID (optional)</label>
          <input className="finput" value={obsVideoId} onChange={(e) => setObsVideoId(e.target.value)} placeholder="e.g. nDk_jKI4FNo (from youtube.com/watch?v=...)" />
          <label className="flabel">Fields (JSON)</label>
          <textarea className="finput" rows={8} style={{ fontFamily: 'monospace', fontSize: 11 }} value={obsFieldsJson} onChange={(e) => setObsFieldsJson(e.target.value)} />
        </>
      ) : (
        <>
          <label className="flabel">Animal</label>
          <input className="finput" value={resAnimal} onChange={(e) => setResAnimal(e.target.value)} />
          <label className="flabel">Location label</label>
          <input className="finput" value={resLocation} onChange={(e) => setResLocation(e.target.value)} />
          <label className="flabel">Description</label>
          <textarea className="finput" rows={3} value={resDescription} onChange={(e) => setResDescription(e.target.value)} />
          <label className="flabel">Field notes (shown to students)</label>
          <textarea className="finput" rows={3} value={resFieldNotes} onChange={(e) => setResFieldNotes(e.target.value)} />
          <label className="flabel">Conservation status</label>
          <input className="finput" value={resConservation} onChange={(e) => setResConservation(e.target.value)} />
          <label className="flabel">Referral contact</label>
          <input className="finput" value={resReferral} onChange={(e) => setResReferral(e.target.value)} placeholder="e.g. West Toowoomba Vet · (07) 4636 2027" />
          <label className="flabel">Briefing video — YouTube ID (optional)</label>
          <input className="finput" value={resVideoId} onChange={(e) => setResVideoId(e.target.value)} placeholder="e.g. j4luE_VBVeE (from youtube.com/watch?v=...)" />
          <label className="flabel">Quiz (JSON)</label>
          <textarea className="finput" rows={8} style={{ fontFamily: 'monospace', fontSize: 11 }} value={resQuizJson} onChange={(e) => setResQuizJson(e.target.value)} />
          <label className="flabel">Treatments (JSON)</label>
          <textarea className="finput" rows={6} style={{ fontFamily: 'monospace', fontSize: 11 }} value={resTreatmentsJson} onChange={(e) => setResTreatmentsJson(e.target.value)} />
        </>
      )}

      {jsonError && <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 10 }}>{jsonError}</div>}

      <div style={{ display: 'flex', gap: 8 }}>
        <button className="adm-btn" style={{ flex: 1, textAlign: 'center', borderColor: '#7c3aed', color: '#c084fc' }} disabled={!coordsValid || saving} onClick={save}>
          {saving ? 'Saving…' : '💾 Save changes'}
        </button>
        <button className="adm-btn" style={{ flex: 1, textAlign: 'center' }} onClick={onCancel}>Cancel</button>
      </div>
      {!confirmDelete ? (
        <button className="adm-btn" style={{ marginTop: 10, borderColor: '#7c2d12', color: '#fca5a5' }} onClick={() => setConfirmDelete(true)}>🗑 Delete station</button>
      ) : (
        <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
          <button className="adm-btn" style={{ flex: 1, textAlign: 'center', borderColor: '#ea580c', color: '#fed7aa' }} onClick={() => onDelete(station)}>Confirm delete</button>
          <button className="adm-btn" style={{ flex: 1, textAlign: 'center' }} onClick={() => setConfirmDelete(false)}>Keep it</button>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { dataLayer } from '../../lib/dataLayer';
import { useSessionStore } from '../../stores/sessionStore';
import { useUiStore } from '../../stores/uiStore';
import type { ObservationStation, QuizQuestion, RescueStation, Severity, Station, TreatmentAction } from '../../types';

interface Props {
  station: Station;
  onBack: () => void;
}

export default function EditStationForm({ station, onBack }: Props) {
  const updateStations = useSessionStore((s) => s.updateStations);
  const showMessage = useUiStore((s) => s.showMessage);
  const [draft, setDraft] = useState<Station>(structuredClone(station));
  const [saving, setSaving] = useState(false);

  const isObs = draft.type === 'observation';

  async function save() {
    setSaving(true);
    try {
      await dataLayer.updateStation(draft);
      updateStations((stations) => stations.map((s) => (s.id === draft.id ? draft : s)));
      showMessage(`${isObs ? (draft as ObservationStation).title : (draft as RescueStation).animal} saved!`);
      onBack();
    } catch (e) {
      showMessage(e instanceof Error ? e.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm('Delete this station? This cannot be undone.')) return;
    try {
      await dataLayer.deleteStation(draft.id);
      updateStations((stations) => stations.filter((s) => s.id !== draft.id));
      showMessage('Station deleted');
      onBack();
    } catch (e) {
      showMessage(e instanceof Error ? e.message : 'Could not delete.');
    }
  }

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <button className="adm-btn" style={{ width: 'auto', padding: '6px 12px', margin: 0 }} onClick={onBack}>← Back</button>
        <div style={{ fontSize: 14, fontWeight: 'bold', color: '#f0fdf4' }}>{draft.emoji} {isObs ? (draft as ObservationStation).title : (draft as RescueStation).animal}</div>
      </div>

      <label className="flabel">{isObs ? 'STATION TITLE' : 'ANIMAL NAME'}</label>
      <input
        className="finput"
        value={isObs ? (draft as ObservationStation).title : (draft as RescueStation).animal}
        onChange={(e) => setDraft((d) => (d.type === 'observation' ? { ...d, title: e.target.value } : { ...d, animal: e.target.value }))}
      />

      <label className="flabel">YOUTUBE VIDEO ID</label>
      <input className="finput" placeholder="e.g. dQw4w9WgXcQ" value={draft.videoId ?? ''} onChange={(e) => setDraft((d) => ({ ...d, videoId: e.target.value.trim() }))} />
      <div style={{ fontSize: 10, color: '#4a7a4e', margin: '-8px 0 8px' }}>The part after ?v= in the YouTube URL</div>
      {draft.videoId && (
        <div className="yt">
          <iframe src={`https://www.youtube.com/embed/${draft.videoId}?rel=0&modestbranding=1`} allowFullScreen />
        </div>
      )}

      <label className="flabel">DESCRIPTION</label>
      <textarea className="finput" rows={3} value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} />

      {isObs ? (
        <ObservationFields draft={draft as ObservationStation} setDraft={setDraft as any} />
      ) : (
        <RescueFields draft={draft as RescueStation} setDraft={setDraft as any} />
      )}

      <div style={{ height: 1, background: '#1a1a3a', margin: '14px 0' }} />
      <button className="btn-p" style={{ textAlign: 'center' }} disabled={saving} onClick={save}>{saving ? 'Saving…' : '✅ Save Changes'}</button>
      {draft.custom && (
        <button className="adm-btn" style={{ borderColor: '#ef444444', color: '#fca5a5', marginTop: 6 }} onClick={remove}>Delete This Station</button>
      )}
    </>
  );
}

function ObservationFields({ draft, setDraft }: { draft: ObservationStation; setDraft: (fn: (d: ObservationStation) => ObservationStation) => void }) {
  return (
    <>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <label className="flabel">WORKSHEET CODE</label>
          <input className="finput" style={{ marginBottom: 0 }} value={draft.activityCode} onChange={(e) => setDraft((d) => ({ ...d, activityCode: e.target.value }))} />
        </div>
        <div style={{ flex: 1 }}>
          <label className="flabel">ACTIVITY LABEL</label>
          <input className="finput" style={{ marginBottom: 0 }} value={draft.activityLabel} onChange={(e) => setDraft((d) => ({ ...d, activityLabel: e.target.value }))} />
        </div>
      </div>
      <label className="flabel">BEHAVIOUR TAGS (one per line)</label>
      <textarea
        className="finput"
        rows={4}
        value={draft.behaviourTags.join('\n')}
        onChange={(e) => setDraft((d) => ({ ...d, behaviourTags: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) }))}
      />
    </>
  );
}

function RescueFields({ draft, setDraft }: { draft: RescueStation; setDraft: (fn: (d: RescueStation) => RescueStation) => void }) {
  function updateQuiz(qi: number, patch: Partial<QuizQuestion>) {
    setDraft((d) => ({ ...d, quiz: d.quiz.map((q, i) => (i === qi ? { ...q, ...patch } : q)) }));
  }
  function updateOpt(qi: number, oi: number, val: string) {
    setDraft((d) => ({ ...d, quiz: d.quiz.map((q, i) => (i === qi ? { ...q, opts: q.opts.map((o, j) => (j === oi ? val : o)) } : q)) }));
  }
  function addQuiz() {
    setDraft((d) => ({ ...d, quiz: [...d.quiz, { q: '', opts: ['', '', '', ''], ans: 0, expl: '' }] }));
  }
  function updateTreat(ti: number, patch: Partial<TreatmentAction>) {
    setDraft((d) => ({ ...d, treatments: d.treatments.map((t, i) => (i === ti ? { ...t, ...patch } : t)) }));
  }
  function addTreat() {
    setDraft((d) => ({ ...d, treatments: [...d.treatments, { label: '', ok: true }] }));
  }
  function removeTreat(ti: number) {
    setDraft((d) => ({ ...d, treatments: d.treatments.filter((_, i) => i !== ti) }));
  }

  return (
    <>
      <label className="flabel">SEVERITY</label>
      <select className="finput" value={draft.severity} onChange={(e) => setDraft((d) => ({ ...d, severity: e.target.value as Severity }))}>
        {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as Severity[]).map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <label className="flabel">FIELD NOTES</label>
      <textarea className="finput" rows={3} value={draft.fieldNotes} onChange={(e) => setDraft((d) => ({ ...d, fieldNotes: e.target.value }))} />
      <label className="flabel">REFERRAL</label>
      <input className="finput" value={draft.referral} onChange={(e) => setDraft((d) => ({ ...d, referral: e.target.value }))} />

      <div style={{ borderTop: '1px solid #1a1a3a', paddingTop: 12, marginTop: 4 }}>
        <div style={{ fontSize: 10, letterSpacing: 2, color: '#a855f7', marginBottom: 10 }}>QUIZ QUESTIONS</div>
        {draft.quiz.map((q, qi) => (
          <div key={qi} style={{ background: '#0a0a16', border: '1px solid #2a1a4a', borderRadius: 10, padding: 12, marginBottom: 10 }}>
            <div style={{ fontSize: 10, color: '#a855f7', marginBottom: 6, fontWeight: 'bold' }}>Q{qi + 1}</div>
            <label style={{ fontSize: 10, color: '#6a4a9a', display: 'block', marginBottom: 3 }}>Question text</label>
            <textarea className="finput" rows={2} value={q.q} onChange={(e) => updateQuiz(qi, { q: e.target.value })} />
            <label style={{ fontSize: 10, color: '#6a4a9a', display: 'block', margin: '6px 0 3px' }}>Options — tap the letter to mark correct</label>
            {q.opts.map((opt, oi) => (
              <div key={oi} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                <button
                  onClick={() => updateQuiz(qi, { ans: oi })}
                  style={{
                    flexShrink: 0, width: 28, height: 28, borderRadius: 6, cursor: 'pointer', fontSize: 12,
                    background: q.ans === oi ? '#14532d' : '#0d0d1a', border: `1px solid ${q.ans === oi ? '#22c55e' : '#2a2a4a'}`,
                    color: q.ans === oi ? '#86efac' : '#4a4a6a',
                  }}
                >
                  {q.ans === oi ? '✓' : String.fromCharCode(65 + oi)}
                </button>
                <input className="finput" style={{ flex: 1, marginBottom: 0 }} value={opt} onChange={(e) => updateOpt(qi, oi, e.target.value)} />
              </div>
            ))}
            <label style={{ fontSize: 10, color: '#6a4a9a', display: 'block', margin: '6px 0 3px' }}>Explanation</label>
            <textarea className="finput" rows={2} value={q.expl} onChange={(e) => updateQuiz(qi, { expl: e.target.value })} />
          </div>
        ))}
        <button className="adm-btn" style={{ marginBottom: 12 }} onClick={addQuiz}>+ Add Question</button>
      </div>

      <div style={{ borderTop: '1px solid #1a1a3a', paddingTop: 12, marginTop: 4 }}>
        <div style={{ fontSize: 10, letterSpacing: 2, color: '#f97316', marginBottom: 10 }}>TREATMENT ACTIONS</div>
        {draft.treatments.map((t, ti) => (
          <div key={ti} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
            <button
              onClick={() => updateTreat(ti, { ok: !t.ok })}
              style={{ flexShrink: 0, width: 32, height: 32, borderRadius: 8, cursor: 'pointer', fontSize: 14, background: t.ok ? '#14532d' : '#450a0a', border: `1px solid ${t.ok ? '#22c55e' : '#ef4444'}`, color: t.ok ? '#86efac' : '#fca5a5' }}
            >
              {t.ok ? '✓' : '✗'}
            </button>
            <input className="finput" style={{ flex: 1, marginBottom: 0 }} value={t.label} onChange={(e) => updateTreat(ti, { label: e.target.value })} />
            <button onClick={() => removeTreat(ti)} style={{ background: 'transparent', border: 'none', color: '#ef444488', fontSize: 18, cursor: 'pointer', flexShrink: 0 }}>×</button>
          </div>
        ))}
        <button className="adm-btn" onClick={addTreat}>+ Add Treatment Action</button>
      </div>
    </>
  );
}

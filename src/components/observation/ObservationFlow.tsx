import { useState } from 'react';
import Panel, { CenteredResult } from '../Panel';
import { dataLayer } from '../../lib/dataLayer';
import { isObservationComplete, POINTS_OBSERVATION_COMPLETE, requiredFields } from '../../lib/scoring';
import { useActivityStore } from '../../stores/activityStore';
import { useUiStore } from '../../stores/uiStore';
import type { ObservationStation } from '../../types';
import type { Participant } from '../../types';

type Step = 'intro' | 'video' | 'record' | 'complete';

interface Props {
  station: ObservationStation;
  participant: Participant | null;
}

export default function ObservationFlow({ station, participant }: Props) {
  const progress = useActivityStore((s) => s.progress[station.id]);
  const applyProgress = useActivityStore((s) => s.applyProgress);
  const totalScore = useActivityStore((s) => s.score);
  const closePanel = useUiStore((s) => s.closePanel);
  const showMessage = useUiStore((s) => s.showMessage);

  const [step, setStep] = useState<Step>('intro');
  const [answers, setAnswers] = useState<Record<string, string>>(progress?.answers ?? {});
  const [submitting, setSubmitting] = useState(false);

  const done = progress?.status === 'completed';
  const req = requiredFields(station.fields);
  const filled = req.filter((f) => (answers[f.id] ?? '').trim()).length;
  const pct = req.length ? Math.round((filled / req.length) * 100) : 100;
  const canSave = isObservationComplete(station.fields, answers);

  const tags = station.behaviourTags.map((tag) => (
    <span key={tag} className="tag2" style={{ background: `${station.colour}18`, color: station.colour, border: `1px solid ${station.colour}33` }}>{tag}</span>
  ));

  async function handleSubmit() {
    if (!canSave || !participant || submitting) return;
    setSubmitting(true);
    try {
      await dataLayer.submitObservation(participant, station.id, answers, POINTS_OBSERVATION_COMPLETE);
      applyProgress(
        { stationId: station.id, status: 'completed', scoreEarned: (progress?.scoreEarned ?? 0) + POINTS_OBSERVATION_COMPLETE, answers, updatedAt: new Date().toISOString() },
        POINTS_OBSERVATION_COMPLETE,
      );
      setStep('complete');
    } catch {
      showMessage('Could not save — will retry when back online.');
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'intro') {
    return (
      <Panel
        headerBg="linear-gradient(135deg,#0a0a1a,#0a1a0d)"
        headerBorder={station.colour}
        onBack={closePanel}
        backLabel="← Back to map"
        header={
          <>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
              <span className="tag2" style={{ background: `${station.colour}22`, color: station.colour, border: `1px solid ${station.colour}44` }}>👁 OBSERVATION</span>
              <span className="tag2" style={{ background: '#1a1a0a', color: '#fde68a' }}>📋 Worksheet {station.activityCode}</span>
            </div>
            <div style={{ fontSize: 30, marginBottom: 4 }}>{station.emoji}</div>
            <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4' }}>{station.title}</div>
            <div style={{ fontSize: 11, color: station.colour }}>{station.activityLabel}</div>
          </>
        }
      >
        <div className="pan-body">
          <div className="sbox">{station.description}</div>
          <div style={{ background: '#0a0a12', border: `1px solid ${station.colour}33`, borderRadius: 10, padding: 12, marginBottom: 14 }}>
            <div style={{ fontSize: 10, letterSpacing: 2, color: station.colour, marginBottom: 8 }}>🎯 WATCH FOR</div>
            {tags}
          </div>
          <button className="btn-p" style={{ borderColor: station.colour, background: `linear-gradient(135deg,${station.colour}22,#0d1a10)`, textAlign: 'center' }} onClick={() => setStep('video')}>
            ▶️ Watch Behaviour Video
            <span style={{ fontSize: 11, color: station.colour, fontWeight: 'normal', display: 'block', marginTop: 3 }}>then record your field observations</span>
          </button>
          {done && (
            <div style={{ background: '#0d2a14', border: '1px solid #22c55e', borderRadius: 10, padding: 10, fontSize: 12, color: '#86efac', textAlign: 'center', marginTop: 10 }}>
              ✅ This station is complete
            </div>
          )}
        </div>
      </Panel>
    );
  }

  if (step === 'video') {
    return (
      <Panel headerBorder={`${station.colour}44`} onBack={() => setStep('intro')} header={
        <>
          <div style={{ fontSize: 14, fontWeight: 'bold', color: '#f0fdf4' }}>{station.emoji} {station.title}</div>
          <div style={{ fontSize: 11, color: station.colour }}>Watch the video, then record your observations</div>
        </>
      }>
        {station.videoId && (
          <div className="yt">
            <iframe src={`https://www.youtube.com/embed/${station.videoId}?rel=0&modestbranding=1`} allowFullScreen />
          </div>
        )}
        <div className="pan-body">
          <div style={{ background: '#0a0a12', border: `1px solid ${station.colour}33`, borderRadius: 10, padding: 12, marginBottom: 14 }}>
            <div style={{ fontSize: 10, letterSpacing: 2, color: station.colour, marginBottom: 8 }}>👁 WATCH FOR</div>
            {tags}
          </div>
          <button className="btn-p" onClick={() => setStep('record')}>📋 Record My Observations →</button>
        </div>
      </Panel>
    );
  }

  if (step === 'record') {
    const time = new Date().toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });
    return (
      <Panel headerBorder={`${station.colour}44`} onBack={() => setStep('video')} backLabel="← Back to video" header={
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 'bold', color: '#f0fdf4' }}>{station.emoji} {station.title}</div>
              <div style={{ fontSize: 10, color: station.colour }}>Worksheet {station.activityCode}</div>
            </div>
            <div style={{ fontSize: 10, color: '#4a7a4e' }}>{filled}/{req.length} fields</div>
          </div>
          <div className="prog"><div className="prog-fill" style={{ width: `${pct}%`, background: station.colour }} /></div>
        </>
      }>
        <div className="pan-body">
          <div style={{ background: '#0d1a10', border: `1px solid ${station.colour}33`, borderRadius: 10, padding: 10, marginBottom: 12 }}>
            <div style={{ fontSize: 10, color: station.colour, letterSpacing: 2, marginBottom: 4 }}>AUTO-LOGGED</div>
            <div style={{ fontSize: 12, color: '#86efac' }}>📍 {station.title} · 🕐 {time}</div>
          </div>
          {station.fields.map((f) => (
            <div key={f.id}>
              <label className="flabel">{f.label}</label>
              {f.type === 'select' ? (
                <select className="finput" value={answers[f.id] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))}>
                  <option value="">— Select —</option>
                  {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : f.type === 'area' ? (
                <textarea className="finput" rows={3} placeholder={f.placeholder} value={answers[f.id] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))} />
              ) : (
                <input className="finput" type="text" placeholder={f.placeholder} value={answers[f.id] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))} />
              )}
            </div>
          ))}
          <button className="btn-p" disabled={!canSave || submitting} onClick={handleSubmit}>
            {canSave ? (submitting ? 'Saving…' : '✅ Submit & Unlock Next Location') : `Complete all fields to submit (${req.length - filled} remaining)`}
          </button>
          <div style={{ fontSize: 11, color: '#4a7a4e', textAlign: 'center', marginTop: 10, fontStyle: 'italic' }}>
            Transfer these to Activity {station.activityCode} in your paper worksheet.
          </div>
        </div>
      </Panel>
    );
  }

  // complete
  const rows = station.fields.slice(0, 5).filter((f) => answers[f.id]);
  return (
    <div className="panel-scrim">
      <CenteredResult>
        <div style={{ fontSize: 52, marginBottom: 8 }}>🔭</div>
        <div style={{ fontSize: 10, letterSpacing: 4, color: station.colour, textTransform: 'uppercase', marginBottom: 6 }}>Observation Logged</div>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4', marginBottom: 4 }}>{station.title}</div>
        <div style={{ fontSize: 13, color: '#86efac', marginBottom: 18 }}>{station.unlockMessage}</div>
        <div style={{ background: '#0d1a10', border: `1px solid ${station.colour}44`, borderRadius: 12, padding: 14, marginBottom: 14, width: '100%', textAlign: 'left' }}>
          <div style={{ fontSize: 10, color: '#4a7a4e', letterSpacing: 2, marginBottom: 8 }}>FIELD LOG</div>
          {rows.map((f, i) => (
            <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: i < rows.length - 1 ? '1px solid #1a4a2244' : 'none' }}>
              <span style={{ fontSize: 10, color: '#4a7a4e', flex: '0 0 42%' }}>{f.label.slice(0, 24)}</span>
              <span style={{ fontSize: 10, color: '#d4f0d4', textAlign: 'right', flex: '0 0 56%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(answers[f.id] ?? '').slice(0, 30)}</span>
            </div>
          ))}
        </div>
        <div style={{ background: `${station.colour}22`, border: `1px solid ${station.colour}44`, borderRadius: 10, padding: 10, marginBottom: 14, width: '100%', fontSize: 12, color: station.colour, fontStyle: 'italic' }}>
          📋 Transfer these to Activity {station.activityCode} in your paper worksheet.
        </div>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f59e0b', marginBottom: 6 }}>+{POINTS_OBSERVATION_COMPLETE} pts · Total: {totalScore}</div>
        <button className="btn-p" style={{ textAlign: 'center', maxWidth: 240 }} onClick={closePanel}>🗺 Back to Map</button>
      </CenteredResult>
    </div>
  );
}

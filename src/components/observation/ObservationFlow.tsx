import { useState } from 'react';
import Panel, { CenteredResult } from '../Panel';
import { isObservationComplete, POINTS_OBSERVATION_COMPLETE } from '../../lib/scoring';
import { useActivityStore } from '../../stores/activityStore';
import type { ObservationStation } from '../../types';

type Step = 'intro' | 'video' | 'record' | 'complete';

interface ObservationFlowProps {
  station: ObservationStation;
  onComplete: (answers: Record<string, string>, scoreDelta: number) => Promise<void>;
  onClose: () => void;
}

export default function ObservationFlow({ station, onComplete, onClose }: ObservationFlowProps) {
  const [step, setStep] = useState<Step>('intro');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const totalScore = useActivityStore((s) => s.score);

  const setField = (id: string, value: string) => setAnswers((a) => ({ ...a, [id]: value }));
  const complete = isObservationComplete(station.fields, answers);

  const handleSubmit = async () => {
    setSubmitting(true);
    await onComplete(answers, POINTS_OBSERVATION_COMPLETE);
    setSubmitting(false);
    setStep('complete');
  };

  const header = (
    <>
      <div style={{ fontSize: 11, letterSpacing: 2, color: '#0ea5e9', textTransform: 'uppercase' }}>
        {station.activityLabel} · {station.activityCode}
      </div>
      <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4' }}>{station.title}</div>
    </>
  );

  if (step === 'intro') {
    return (
      <Panel onBack={onClose} header={header} headerBorder="#0ea5e9">
        <div className="pan-body">
          <div style={{ fontSize: 40, textAlign: 'center', margin: '10px 0 16px' }}>{station.emoji}</div>
          <div className="sbox">{station.description}</div>
          <div className="flabel">Behaviours to watch for</div>
          <div style={{ marginBottom: 14 }}>
            {station.behaviourTags.map((tag) => (
              <span key={tag} className="tag2" style={{ background: '#0c2a3a', color: '#7dd3fc' }}>{tag}</span>
            ))}
          </div>
          <button className="btn-p" onClick={() => setStep(station.videoId ? 'video' : 'record')}>
            {station.videoId ? 'Watch briefing →' : 'Begin recording →'}
          </button>
        </div>
      </Panel>
    );
  }

  if (step === 'video') {
    return (
      <Panel onBack={() => setStep('intro')} header={header} headerBorder="#0ea5e9">
        <div className="pan-body">
          <div className="yt">
            <iframe src={`https://www.youtube.com/embed/${station.videoId}`} title="Briefing video" allowFullScreen />
          </div>
          <button className="btn-p" onClick={() => setStep('record')}>Continue to recording →</button>
        </div>
      </Panel>
    );
  }

  if (step === 'record') {
    return (
      <Panel onBack={() => setStep('intro')} header={header} headerBorder="#0ea5e9">
        <div className="pan-body">
          {station.fields.map((field) => (
            <div key={field.id}>
              <label className="flabel">{field.label}</label>
              {field.type === 'area' ? (
                <textarea className="finput" rows={3} placeholder={field.placeholder} value={answers[field.id] ?? ''} onChange={(e) => setField(field.id, e.target.value)} />
              ) : field.type === 'select' ? (
                <select className="finput" value={answers[field.id] ?? ''} onChange={(e) => setField(field.id, e.target.value)}>
                  <option value="">Select…</option>
                  {field.options?.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input className="finput" placeholder={field.placeholder} value={answers[field.id] ?? ''} onChange={(e) => setField(field.id, e.target.value)} />
              )}
            </div>
          ))}
          <button className="btn-p" disabled={!complete || submitting} onClick={handleSubmit}>
            {submitting ? 'Saving…' : complete ? `Submit observation (+${POINTS_OBSERVATION_COMPLETE} pts) →` : 'Fill in required fields to continue'}
          </button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel header={header} headerBorder="#22c55e">
      <CenteredResult>
        <div style={{ fontSize: 56, marginBottom: 14 }}>✅</div>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4', marginBottom: 6 }}>{station.unlockMessage}</div>
        <div style={{ fontSize: 13, color: '#86efac', marginBottom: 20 }}>+{POINTS_OBSERVATION_COMPLETE} points · total score {totalScore}</div>
        <button className="btn-p" style={{ maxWidth: 280, textAlign: 'center' }} onClick={onClose}>Back to map</button>
      </CenteredResult>
    </Panel>
  );
}

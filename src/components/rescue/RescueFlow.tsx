import { useState } from 'react';
import Panel, { CenteredResult } from '../Panel';
import { dataLayer } from '../../lib/dataLayer';
import { POINTS_PER_CORRECT_QUIZ_ANSWER, POINTS_RESCUE_COMPLETE, treatmentScore } from '../../lib/scoring';
import { SEVERITY_COLORS, zoneStyle } from '../../lib/stationHelpers';
import { useActivityStore } from '../../stores/activityStore';
import { useUiStore } from '../../stores/uiStore';
import type { Participant, RescueStation, Site } from '../../types';

type Step = 'encounter' | 'notes' | 'quiz' | 'treatment' | 'complete';

interface Props {
  station: RescueStation;
  participant: Participant | null;
  sites: Site[];
}

export default function RescueFlow({ station, participant, sites }: Props) {
  const progress = useActivityStore((s) => s.progress[station.id]);
  const applyProgress = useActivityStore((s) => s.applyProgress);
  const totalScore = useActivityStore((s) => s.score);
  const closePanel = useUiStore((s) => s.closePanel);
  const showMessage = useUiStore((s) => s.showMessage);

  const [step, setStep] = useState<Step>('encounter');
  const [quizStep, setQuizStep] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [treatSel, setTreatSel] = useState<number[]>([]);
  const [treatDone, setTreatDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const sc = SEVERITY_COLORS[station.severity];
  const site = sites.find((s) => s.name === station.zone || s.name.toUpperCase().includes(station.zone));
  const zc = zoneStyle(station.zone, site?.color, site?.name);

  function answerQuiz(i: number) {
    if (quizSelected !== null) return;
    setQuizSelected(i);
    if (i === station.quiz[quizStep].ans) setQuizCorrect((c) => c + 1);
  }

  function toggleTreat(i: number) {
    if (treatDone) return;
    setTreatSel((sel) => (sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]));
  }

  async function completeRescue() {
    if (!participant || submitting) return;
    setSubmitting(true);
    const scoreDelta = quizCorrect * POINTS_PER_CORRECT_QUIZ_ANSWER + treatmentScore(station.treatments, treatSel) + POINTS_RESCUE_COMPLETE;
    try {
      await dataLayer.submitRescueCompletion(participant, station.id, { quizCorrect, treatmentSelected: treatSel }, scoreDelta);
      applyProgress(
        { stationId: station.id, status: 'completed', scoreEarned: (progress?.scoreEarned ?? 0) + scoreDelta, quizCorrect, treatmentSelected: treatSel, updatedAt: new Date().toISOString() },
        scoreDelta,
      );
      setStep('complete');
    } catch {
      showMessage('Could not save — will retry when back online.');
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'encounter') {
    return (
      <Panel headerBg={`linear-gradient(135deg,${sc.bg},#0a1a0d)`} headerBorder={sc.border} onBack={closePanel} backLabel="← Back to map" header={
        <>
          <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="tag2" style={{ background: sc.bg, color: sc.text, border: `1px solid ${sc.border}` }}>{station.severity}</span>
            <span className="tag2" style={{ background: zc.bg, color: zc.text }}>{zc.label}</span>
          </div>
          <div style={{ fontSize: 30, marginBottom: 4 }}>{station.emoji}</div>
          <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4' }}>{station.animal}</div>
          <div style={{ fontSize: 11, color: '#6b9e70' }}>📍 {station.locationLabel}</div>
        </>
      }>
        <div className="pan-body">
          <div className="sbox">🚨 <strong>Incident:</strong><br />{station.description}</div>
          <div style={{ background: '#1a0a0a', border: '1px solid #f97316', borderRadius: 8, padding: 10, marginBottom: 14, fontSize: 11, color: '#fdba74' }}>
            🏥 <strong>Referral:</strong> {station.referral}
          </div>
          <button className="btn-p" onClick={() => setStep('quiz')}>
            🧠 Start Assessment Quiz
            <span style={{ fontSize: 11, color: '#86efac', fontWeight: 'normal', display: 'block', marginTop: 3 }}>Answer {station.quiz.length} clinical questions</span>
          </button>
          <button className="btn-g" onClick={() => setStep('notes')}>📔 View Field Notes &amp; Species Info</button>
        </div>
      </Panel>
    );
  }

  if (step === 'notes') {
    return (
      <Panel headerBorder="#1a4a22" onBack={() => setStep('encounter')} header={
        <>
          <div style={{ fontSize: 26 }}>{station.emoji}</div>
          <div style={{ fontSize: 18, fontWeight: 'bold', color: '#f0fdf4' }}>{station.animal}</div>
        </>
      }>
        <div className="pan-body">
          <div className="sbox"><div style={{ fontSize: 11, fontWeight: 'bold', color: '#86efac', marginBottom: 6 }}>📋 Field Observation Notes</div>{station.fieldNotes}</div>
          <div className="sbox"><div style={{ fontSize: 11, fontWeight: 'bold', color: '#86efac', marginBottom: 6 }}>🌿 Conservation Status</div>{station.conservationStatus}</div>
          <div className="sbox"><div style={{ fontSize: 11, fontWeight: 'bold', color: '#86efac', marginBottom: 6 }}>🏥 Referral</div>{station.referral}</div>
          {station.videoId && (
            <>
              <div style={{ fontSize: 11, fontWeight: 'bold', color: '#86efac', marginBottom: 6, marginTop: 14 }}>▶ Species Video</div>
              <div className="yt" style={{ marginBottom: 14 }}>
                <iframe src={`https://www.youtube.com/embed/${station.videoId}?rel=0&modestbranding=1`} allowFullScreen />
              </div>
            </>
          )}
          <button className="btn-p" onClick={() => setStep('quiz')}>🧠 Begin Assessment Quiz →</button>
        </div>
      </Panel>
    );
  }

  if (step === 'quiz') {
    const q = station.quiz[quizStep];
    return (
      <Panel headerBg="#0a1a1a" headerBorder="#1a4a44" header={
        <>
          <div style={{ fontSize: 10, letterSpacing: 3, color: '#4aa4a0', textTransform: 'uppercase', marginBottom: 6 }}>Q{quizStep + 1} of {station.quiz.length}</div>
          <div style={{ display: 'flex', gap: 5 }}>
            {station.quiz.map((_, i) => (
              <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < quizStep ? '#22c55e' : i === quizStep ? '#60a5fa' : '#1a3a3a' }} />
            ))}
          </div>
        </>
      }>
        <div className="pan-body">
          <div style={{ fontSize: 10, color: '#6b9e70', marginBottom: 8 }}>{station.emoji} {station.animal}</div>
          <div className="sbox" style={{ fontSize: 14, fontWeight: 'bold', color: '#f0fdf4', lineHeight: 1.6, marginBottom: 16 }}>{q.q}</div>
          {q.opts.map((opt, i) => {
            let bg = '#0d1a10', border = '#1a4a22', col = '#d4f0d4';
            if (quizSelected !== null) {
              if (i === q.ans) { bg = '#14532d'; border = '#22c55e'; col = '#f0fdf4'; }
              else if (i === quizSelected) { bg = '#450a0a'; border = '#ef4444'; col = '#fca5a5'; }
            }
            const mark = quizSelected !== null && i === q.ans ? ' ✓' : quizSelected !== null && i === quizSelected ? ' ✗' : '';
            return (
              <button key={i} onClick={() => answerQuiz(i)} style={{ display: 'block', width: '100%', background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: '12px 14px', color: col, fontFamily: 'inherit', fontSize: 13, cursor: quizSelected === null ? 'pointer' : 'default', textAlign: 'left', marginBottom: 8 }}>
                <span style={{ color: '#4a7a4e', marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>{opt}{mark}
              </button>
            );
          })}
          {quizSelected !== null && (
            <>
              <div style={{ background: '#0d1f0a', border: '1px solid #22c55e44', borderRadius: 10, padding: 12, marginBottom: 12 }}>
                <div style={{ fontSize: 10, letterSpacing: 2, color: '#4aa44a', marginBottom: 5 }}>💡 EXPLANATION</div>
                <div style={{ fontSize: 13, color: '#d4f0d4', lineHeight: 1.6 }}>{q.expl}</div>
              </div>
              <button className="btn-p" style={{ textAlign: 'center' }} onClick={() => {
                if (quizStep + 1 < station.quiz.length) { setQuizStep((s) => s + 1); setQuizSelected(null); }
                else setStep('treatment');
              }}>
                {quizStep + 1 < station.quiz.length ? 'Next Question →' : 'Proceed to Treatment →'}
              </button>
            </>
          )}
        </div>
      </Panel>
    );
  }

  if (step === 'treatment') {
    return (
      <Panel headerBg="#1a0a00" headerBorder="#ea580c44" header={
        <>
          <div style={{ fontSize: 10, letterSpacing: 3, color: '#fb923c', textTransform: 'uppercase', marginBottom: 4 }}>Treatment Plan</div>
          <div style={{ fontSize: 17, fontWeight: 'bold', color: '#f0fdf4' }}>Select all correct actions</div>
          <div style={{ fontSize: 11, color: '#9a6a44' }}>Incorrect choices affect your score</div>
        </>
      }>
        <div className="pan-body">
          <div style={{ fontSize: 11, color: '#6b9e70', marginBottom: 12 }}>{station.emoji} {station.animal}</div>
          {station.treatments.map((t, i) => {
            const sel = treatSel.includes(i);
            let bg = '#0d1a10', border = '#1a4a22', col = '#d4f0d4', badge: string | null = null;
            if (!treatDone) {
              if (sel) { bg = '#0d2a40'; border = '#3b82f6'; col = '#f0fdf4'; badge = '✓'; }
            } else if (t.ok && sel) { bg = '#14532d'; border = '#22c55e'; col = '#f0fdf4'; badge = '✓ Correct'; }
            else if (t.ok && !sel) { bg = '#1a2a14'; border = '#22c55e88'; col = '#86efac'; badge = 'Should include'; }
            else if (!t.ok && sel) { bg = '#450a0a'; border = '#ef4444'; col = '#fca5a5'; badge = '✗ Wrong'; }
            return (
              <button key={i} onClick={() => toggleTreat(i)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: '12px 14px', color: col, fontFamily: 'inherit', fontSize: 13, cursor: treatDone ? 'default' : 'pointer', textAlign: 'left', marginBottom: 8 }}>
                <span>{t.label}</span>{badge && <span style={{ fontSize: 11 }}>{badge}</span>}
              </button>
            );
          })}
          {treatDone ? (
            <button className="btn-p" style={{ textAlign: 'center' }} disabled={submitting} onClick={completeRescue}>🏆 {submitting ? 'Saving…' : 'Complete Rescue! →'}</button>
          ) : (
            <button className="btn-r" style={{ textAlign: 'center' }} onClick={() => setTreatDone(true)}>Submit Treatment Plan</button>
          )}
        </div>
      </Panel>
    );
  }

  // complete
  const rows: [string, string][] = [
    ['Species:', station.animal],
    ['Location:', station.locationLabel],
    ['Referral:', station.referral],
    ['Status:', 'Referred ✓'],
  ];
  return (
    <div className="panel-scrim">
      <CenteredResult>
        <div style={{ fontSize: 52, marginBottom: 8 }}>🏆</div>
        <div style={{ fontSize: 10, letterSpacing: 4, color: '#f59e0b', textTransform: 'uppercase', marginBottom: 6 }}>Rescue Complete</div>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4', marginBottom: 4 }}>{station.animal}</div>
        <div style={{ fontSize: 13, color: '#86efac', marginBottom: 18 }}>Successfully assessed and referred</div>
        <div style={{ background: '#0d2a14', border: '1px solid #22c55e44', borderRadius: 12, padding: 14, marginBottom: 14, width: '100%', textAlign: 'left' }}>
          <div style={{ fontSize: 10, color: '#4a7a4e', letterSpacing: 2, marginBottom: 8 }}>FIELD LOG</div>
          {rows.map(([label, val], i) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: i < rows.length - 1 ? '1px solid #1a4a2244' : 'none' }}>
              <span style={{ fontSize: 11, color: '#4a7a4e' }}>{label}</span>
              <span style={{ fontSize: 11, color: '#d4f0d4', textAlign: 'right', maxWidth: '60%' }}>{val}</span>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f59e0b', marginBottom: 6 }}>Total: {totalScore}</div>
        <button className="btn-p" style={{ textAlign: 'center', maxWidth: 240 }} onClick={closePanel}>🗺 Back to Map</button>
      </CenteredResult>
    </div>
  );
}

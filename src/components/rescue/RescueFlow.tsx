import { useState } from 'react';
import Panel, { CenteredResult } from '../Panel';
import { SEVERITY_COLORS } from '../../lib/stationHelpers';
import { POINTS_PER_CORRECT_QUIZ_ANSWER, POINTS_RESCUE_COMPLETE, treatmentScore } from '../../lib/scoring';
import { useActivityStore } from '../../stores/activityStore';
import type { RescueStation } from '../../types';

type Step = 'encounter' | 'notes' | 'quiz' | 'treatment' | 'complete';

interface RescueFlowProps {
  station: RescueStation;
  onComplete: (payload: { quizCorrect: number; treatmentSelected: number[] }, scoreDelta: number) => Promise<void>;
  onClose: () => void;
}

export default function RescueFlow({ station, onComplete, onClose }: RescueFlowProps) {
  const [step, setStep] = useState<Step>('encounter');
  const [quizStep, setQuizStep] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [showExpl, setShowExpl] = useState(false);
  const [treatSel, setTreatSel] = useState<number[]>([]);
  const [treatDone, setTreatDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const totalScore = useActivityStore((s) => s.score);

  const sev = SEVERITY_COLORS[station.severity];
  const question = station.quiz[quizStep];

  const header = (
    <>
      <div style={{ fontSize: 11, letterSpacing: 2, color: sev.text, textTransform: 'uppercase' }}>
        {station.severity} · {station.locationLabel}
      </div>
      <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4' }}>{station.animal}</div>
    </>
  );

  const toggleTreatment = (i: number) => {
    if (treatDone) return;
    setTreatSel((sel) => (sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]));
  };

  const finishTreatment = async () => {
    setTreatDone(true);
    setSubmitting(true);
    const tScore = treatmentScore(station.treatments, treatSel);
    const quizScore = quizCorrect * POINTS_PER_CORRECT_QUIZ_ANSWER;
    await onComplete({ quizCorrect, treatmentSelected: treatSel }, tScore + quizScore + POINTS_RESCUE_COMPLETE);
    setSubmitting(false);
    setStep('complete');
  };

  if (step === 'encounter') {
    return (
      <Panel onBack={onClose} header={header} headerBorder={sev.border}>
        <div className="pan-body">
          <div style={{ fontSize: 40, textAlign: 'center', margin: '10px 0 16px' }}>{station.emoji}</div>
          <div className="sbox" style={{ borderColor: sev.border }}>{station.description}</div>
          <button className="btn-r" onClick={() => setStep('notes')}>🚨 Respond to this callout →</button>
        </div>
      </Panel>
    );
  }

  if (step === 'notes') {
    return (
      <Panel onBack={() => setStep('encounter')} header={header} headerBorder={sev.border}>
        <div className="pan-body">
          <div className="flabel">Species field notes</div>
          <div className="sbox">{station.fieldNotes}</div>
          <div className="flabel">Conservation status</div>
          <div className="sbox">{station.conservationStatus}</div>
          {station.videoId && (
            <div className="yt">
              <iframe src={`https://www.youtube.com/embed/${station.videoId}`} title="Briefing video" allowFullScreen />
            </div>
          )}
          <button className="btn-p" onClick={() => { setStep('quiz'); setQuizStep(0); setQuizSelected(null); setShowExpl(false); }}>
            Continue to assessment →
          </button>
        </div>
      </Panel>
    );
  }

  if (step === 'quiz') {
    if (!question) {
      return (
        <Panel header={header} headerBorder={sev.border}>
          <div className="pan-body">
            <button className="btn-r" onClick={() => setStep('treatment')}>Proceed to treatment →</button>
          </div>
        </Panel>
      );
    }
    return (
      <Panel header={header} headerBorder={sev.border}>
        <div className="pan-body">
          <div className="flabel">Question {quizStep + 1} of {station.quiz.length}</div>
          <div style={{ fontSize: 15, color: '#f0fdf4', fontWeight: 'bold', marginBottom: 14 }}>{question.q}</div>
          {question.opts.map((opt, i) => {
            const isAns = i === question.ans;
            const picked = quizSelected === i;
            let bg = '#0d1a10';
            let border = '#1a4a22';
            if (showExpl && isAns) { bg = '#0d2a14'; border = '#22c55e'; }
            else if (showExpl && picked && !isAns) { bg = '#2a0d0d'; border = '#ef4444'; }
            return (
              <button
                key={opt}
                className="adm-btn"
                style={{ background: bg, borderColor: border, color: '#e8f0e0', marginBottom: 8 }}
                disabled={showExpl}
                onClick={() => {
                  setQuizSelected(i);
                  setShowExpl(true);
                  if (isAns) setQuizCorrect((c) => c + 1);
                }}
              >
                {opt}
              </button>
            );
          })}
          {showExpl && (
            <>
              <div className="sbox" style={{ marginTop: 10 }}>{question.expl}</div>
              <button
                className="btn-p"
                onClick={() => {
                  setQuizStep((s) => s + 1);
                  setQuizSelected(null);
                  setShowExpl(false);
                }}
              >
                {quizStep + 1 < station.quiz.length ? 'Next question →' : 'Proceed to treatment →'}
              </button>
            </>
          )}
        </div>
      </Panel>
    );
  }

  if (step === 'treatment') {
    return (
      <Panel header={header} headerBorder={sev.border}>
        <div className="pan-body">
          <div className="flabel">Select every action you would take (multi-select)</div>
          {station.treatments.map((t, i) => {
            const sel = treatSel.includes(i);
            let border = '#1a4a22';
            let bg = '#0d1a10';
            if (treatDone) { border = t.ok ? '#22c55e' : sel ? '#ef4444' : '#1a4a22'; bg = t.ok ? '#0d2a14' : sel ? '#2a0d0d' : '#0d1a10'; }
            else if (sel) { border = '#f59e0b'; bg = '#2a1a0d'; }
            return (
              <button key={t.label} className="adm-btn" style={{ background: bg, borderColor: border, color: '#e8f0e0', marginBottom: 8 }} onClick={() => toggleTreatment(i)} disabled={treatDone}>
                {t.label}
              </button>
            );
          })}
          {!treatDone && (
            <button className="btn-r" disabled={treatSel.length === 0 || submitting} onClick={finishTreatment}>
              {submitting ? 'Saving…' : 'Confirm treatment plan →'}
            </button>
          )}
        </div>
      </Panel>
    );
  }

  return (
    <Panel header={header} headerBorder="#22c55e">
      <CenteredResult>
        <div style={{ fontSize: 56, marginBottom: 14 }}>🚑</div>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#f0fdf4', marginBottom: 6 }}>Rescue logged</div>
        <div className="sbox" style={{ textAlign: 'left', marginBottom: 14 }}>
          <strong>Referral:</strong> {station.referral}
        </div>
        <div style={{ fontSize: 13, color: '#86efac', marginBottom: 20 }}>total score {totalScore}</div>
        <button className="btn-p" style={{ maxWidth: 280, textAlign: 'center' }} onClick={onClose}>Back to map</button>
      </CenteredResult>
    </Panel>
  );
}

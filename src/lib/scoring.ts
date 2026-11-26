import type { FieldDef, TreatmentAction } from '../types';

// Centralised scoring rules — kept in one place so the demo backend
// and the Supabase backend always agree on point values, and so a
// lecturer editing a station's field list doesn't need to touch any
// scoring code.

export const POINTS_OBSERVATION_COMPLETE = 20;
export const POINTS_PER_TREATMENT_MATCH = 5;
export const POINTS_RESCUE_COMPLETE = 25;
export const POINTS_PER_CORRECT_QUIZ_ANSWER = 10;

export function requiredFields(fields: FieldDef[]): FieldDef[] {
  return fields.filter((f) => f.id !== 'notes');
}

export function isObservationComplete(fields: FieldDef[], answers: Record<string, string>): boolean {
  const req = requiredFields(fields);
  const filled = req.filter((f) => (answers[f.id] ?? '').trim().length > 0);
  return filled.length >= req.length;
}

export function treatmentScore(treatments: TreatmentAction[], selected: number[]): number {
  const matches = treatments.filter((t, i) => t.ok === selected.includes(i)).length;
  return matches * POINTS_PER_TREATMENT_MATCH;
}

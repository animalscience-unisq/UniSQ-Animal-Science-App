// Registry of bundled, self-contained non-GPS activity pages (each a
// single static HTML file under public/simulators/, embedded in an
// iframe for 'simulator'-kind activity sets). To add another one
// later: drop its HTML file in public/simulators/ and add an entry
// here with a new `key` — that key is what gets stored on the
// activity_sets row (`simulator_key`) and looked up at join time.
export interface SimulatorDef {
  key: string;
  label: string;
  path: string;
}

export const SIMULATORS: SimulatorDef[] = [
  {
    key: 'yards-loading',
    label: 'Yards, Race & Loading Simulator',
    path: '/simulators/yards-loading.html',
  },
];

export function findSimulator(key: string | undefined): SimulatorDef | null {
  if (!key) return null;
  return SIMULATORS.find((s) => s.key === key) ?? null;
}

import type { ActivitySet, ObservationStation, RescueStation, Site, Station } from '../types';

// ============================================================
// Bundled demo/seed content — a direct port of the original
// WildWatch field activity (Ju Raku En Japanese Garden + UniSQ
// Toowoomba Campus). This is what the app runs on out of the box
// with zero configuration, and it's also the exact dataset the
// Supabase seed migration (supabase/migrations/0002_seed.sql)
// loads for a fresh real deployment.
// ============================================================

export const DEMO_ACTIVITY_SET: ActivitySet = {
  id: 'demo-wildwatch',
  name: 'WildWatch — UniSQ Animal Science Field Activity',
  description: 'University of Southern Queensland · Animal Science field activity across Ju Raku En Japanese Garden and the Toowoomba campus.',
  joinCode: 'WILD26',
  centre: [-27.6012, 151.9312],
  defaultZoom: 18,
  proximityMetres: 40,
  isActive: true,
};

export const DEMO_SITES: Site[] = [
  {
    id: 'garden',
    activitySetId: 'demo-wildwatch',
    name: 'Ju Raku En Japanese Garden',
    sw: [-27.60193, 151.92945],
    ne: [-27.59825, 151.93237],
    color: '#22c55e',
  },
  {
    id: 'campus',
    activitySetId: 'demo-wildwatch',
    name: 'UniSQ Toowoomba Campus',
    sw: [-27.60546, 151.93058],
    ne: [-27.60132, 151.93605],
    color: '#3b82f6',
  },
];

const obs: ObservationStation[] = [
  {
    id: 'o1', activitySetId: 'demo-wildwatch', siteId: 'garden', type: 'observation',
    lat: -27.600023, lng: 151.931477, zone: 'GARDEN', emoji: '🐉', colour: '#0ea5e9', order: 1,
    title: 'Ju Raku En Lake', activityCode: 'B2', activityLabel: 'Scan Sampling', videoId: 'nDk_jKI4FNo',
    description: 'Observe the resident water dragon population basking and moving around the lake edge. Use scan sampling to build a time budget.',
    behaviourTags: ['Basking', 'Foraging', 'Alert / head raise', 'Locomotion — walking', 'Locomotion — swimming', 'Fleeing'],
    fields: [
      { id: 'species', label: 'Focal species confirmed', type: 'text', placeholder: 'e.g. Eastern water dragon' },
      { id: 'count', label: 'Number of individuals visible', type: 'text', placeholder: 'e.g. 3 adults, 1 juvenile' },
      { id: 'dominant', label: 'Most common behaviour observed', type: 'text', placeholder: 'e.g. Basking' },
      { id: 'scan1', label: 'Scan 1 — behaviour code', type: 'text', placeholder: 'e.g. BSK' },
      { id: 'scan2', label: 'Scan 2 — behaviour code', type: 'text' },
      { id: 'scan3', label: 'Scan 3 — behaviour code', type: 'text' },
      { id: 'scan4', label: 'Scan 4 — behaviour code', type: 'text' },
      { id: 'scan5', label: 'Scan 5 — behaviour code', type: 'text' },
      { id: 'welfare', label: 'Welfare concerns?', type: 'select', options: ['None observed', 'Possible — see notes', 'Yes — intervention needed'] },
      { id: 'notes', label: 'Field notes', type: 'area', placeholder: 'Additional observations…' },
    ],
    unlockMessage: 'Scan data recorded! Transfer to Activity B2 in your worksheet.',
  },
  {
    id: 'o2', activitySetId: 'demo-wildwatch', siteId: 'garden', type: 'observation',
    lat: -27.599491, lng: 151.929824, zone: 'GARDEN', emoji: '🐦', colour: '#f59e0b', order: 2,
    title: 'Azalea Hill — Bird Calls', activityCode: 'B4', activityLabel: 'Vocalisation Logging', videoId: 'wv9RajY7T6Q',
    description: 'Azalea Hill is a great vantage point for bird activity. Listen carefully and log vocalisations.',
    behaviourTags: ['Singing / calling', 'Alarm call', 'Contact call', 'Foraging — ground', 'Foraging — foliage', 'Preening', 'Resting'],
    fields: [
      { id: 'sp1', label: 'Species 1 identified', type: 'text', placeholder: 'e.g. Noisy miner' },
      { id: 'call1', label: 'Vocalisation description — Species 1', type: 'area', placeholder: 'Pitch, rhythm, duration, context…' },
      { id: 'sp2', label: 'Species 2 (if present)', type: 'text' },
      { id: 'call2', label: 'Vocalisation description — Species 2', type: 'area' },
      { id: 'event', label: 'Most frequent event behaviour', type: 'text', placeholder: 'e.g. Alarm call' },
      { id: 'state', label: 'Most frequent state behaviour', type: 'text', placeholder: 'e.g. Foraging' },
      { id: 'notes', label: 'Field notes', type: 'area' },
    ],
    unlockMessage: 'Vocalisation log saved! Transfer to Activity B4 in your worksheet.',
  },
  {
    id: 'o3', activitySetId: 'demo-wildwatch', siteId: 'campus', type: 'observation',
    lat: -27.600442, lng: 151.930425, zone: 'CAMPUS', emoji: '🦎', colour: '#8b5cf6', order: 3,
    title: 'West Carpark Verge', activityCode: 'B3', activityLabel: 'Locomotion Recording', videoId: '0Xm_a_KBIZY',
    description: 'The vegetated verge along West Street is prime blue-tongue lizard habitat. Record detailed locomotion data.',
    behaviourTags: ['Walking — all four limbs', 'Running', 'Tongue flicking', 'Basking', 'Defensive display', 'Hiding'],
    fields: [
      { id: 'species', label: 'Species observed', type: 'text', placeholder: 'e.g. Eastern blue-tongue lizard' },
      { id: 'gait', label: 'Gait description', type: 'area', placeholder: 'Stride pattern, limb sequence, body posture…' },
      { id: 'speed', label: 'Estimated speed', type: 'select', options: ['Very slow', 'Slow — foraging', 'Moderate', 'Fast — fleeing'] },
      { id: 'sym', label: 'Movement symmetry', type: 'select', options: ['Symmetrical', 'Slight asymmetry — monitor', 'Clear asymmetry — clinical concern'] },
      { id: 'escape', label: 'Escape distance before it fled', type: 'text', placeholder: 'e.g. approx 1.5 metres' },
      { id: 'clinical', label: 'Clinical assessment', type: 'select', options: ['Healthy', 'Monitor — minor concern', 'Intervene — refer to vet'] },
      { id: 'notes', label: 'Field notes', type: 'area' },
    ],
    unlockMessage: 'Locomotion data saved! Transfer to Activity B3 in your worksheet.',
  },
  {
    id: 'o4', activitySetId: 'demo-wildwatch', siteId: 'campus', type: 'observation',
    lat: -27.602876, lng: 151.933751, zone: 'CAMPUS', emoji: '🦅', colour: '#22c55e', order: 4,
    title: 'No. 1 Oval — Foraging Birds', activityCode: 'B1', activityLabel: 'Ethogram Construction', videoId: '_KTdzkhDtoM',
    description: 'The oval and surrounds attract ibis, magpies, corellas and miners. Build an ethogram here.',
    behaviourTags: ['Probing — bill into ground', 'Surface pecking', 'Vigilance — head up', 'Walking', 'Chasing', 'Allopreening', 'Taking flight'],
    fields: [
      { id: 'species', label: 'Primary species for ethogram', type: 'text', placeholder: 'e.g. Australian White Ibis' },
      { id: 'b1', label: 'Behaviour 1 — name + definition', type: 'area', placeholder: 'Name: Probing\nDef: Bill inserted vertically…' },
      { id: 'b2', label: 'Behaviour 2 — name + definition', type: 'area' },
      { id: 'b3', label: 'Behaviour 3 — name + definition', type: 'area' },
      { id: 'b4', label: 'Behaviour 4 — name + definition', type: 'area' },
      { id: 'events', label: 'List your EVENT behaviours', type: 'text', placeholder: 'e.g. Taking flight, Landing, Chase' },
      { id: 'states', label: 'List your STATE behaviours', type: 'text', placeholder: 'e.g. Probing, Vigilance' },
      { id: 'notes', label: 'Field notes', type: 'area' },
    ],
    unlockMessage: 'Ethogram saved! Transfer to Activity B1 in your worksheet.',
  },
  {
    id: 'o5', activitySetId: 'demo-wildwatch', siteId: 'campus', type: 'observation',
    lat: -27.600765, lng: 151.931841, zone: 'CAMPUS', emoji: '🦉', colour: '#ec4899', order: 5,
    title: 'Campus Trees — Roost Site', activityCode: 'B5', activityLabel: 'Field Sketch', videoId: 'tqNYsNPzMBk',
    description: 'Large trees along the campus-garden boundary are known roost sites for tawny frogmouths and brushtail possums. Look carefully.',
    behaviourTags: ['Roosting — cryptic posture', 'Roosting — open perch', 'Alert — eye tracking', 'Alarm — wing spread', 'Sleeping'],
    fields: [
      { id: 'found', label: 'Did you locate an animal?', type: 'select', options: ['Yes — animal present', 'Roost site found, animal absent', 'No roost located'] },
      { id: 'species', label: 'Species identified or suspected', type: 'text', placeholder: 'e.g. Tawny frogmouth' },
      { id: 'height', label: 'Roost height (estimated)', type: 'text', placeholder: 'e.g. approx 4 metres' },
      { id: 'posture', label: 'Posture / cryptic behaviour', type: 'area', placeholder: 'How does the animal conceal itself?' },
      { id: 'sketch', label: 'Sketch completed in worksheet?', type: 'select', options: ['Yes — done', 'Partially complete', 'No — animal not visible'] },
      { id: 'notes', label: 'Field notes', type: 'area' },
    ],
    unlockMessage: 'Roost site logged! Complete your field sketch in Activity B5.',
  },
];

const res: RescueStation[] = [
  {
    id: 'r1', activitySetId: 'demo-wildwatch', siteId: 'campus', type: 'rescue',
    lat: -27.604017, lng: 151.933386, zone: 'CAMPUS', emoji: '🦎', order: 1,
    animal: 'Eastern Blue-tongue Lizard', severity: 'HIGH', locationLabel: 'West Carpark — Entrance Road', videoId: 'j4luE_VBVeE',
    description: 'A blue-tongue lizard has been struck by a slow-moving vehicle near the carpark entrance. It is conscious but unable to move its hindquarters.',
    fieldNotes: 'Tiliqua scincoides. Spinal injuries from vehicle strikes require immediate immobilisation. Do NOT pick up by the tail.',
    conservationStatus: 'Least Concern — but urban road mortality is a significant local pressure.',
    referral: 'West Toowoomba Vet Surgery · (07) 4636 2027 · 357 West St',
    quiz: [
      { q: 'What is your FIRST action at the scene?', opts: ['Pick it up immediately', 'Assess scene for ongoing traffic danger first', 'Pour water on it', 'Leave it — lizards self-heal'], ans: 1, expl: 'Scene safety always comes first. Ensure no further vehicles can strike the animal or you before approaching.' },
      { q: 'How should you contain this lizard for transport?', opts: ['Pillowcase tied at top', 'Ventilated cardboard box lined with a towel', 'Plastic bag with water', 'Open tray'], ans: 1, expl: 'A ventilated dark box reduces stress. Towel lining prevents sliding on hard surfaces.' },
      { q: 'Where do you take a suspected spinal injury reptile?', opts: ['Release in nearby bushland', 'West Toowoomba Vet Surgery or RSPCA', 'The Japanese Garden pond', 'Leave overnight'], ans: 1, expl: 'Suspected spinal injuries need radiography. West Toowoomba Vet Surgery on West St handles wildlife.' },
    ],
    treatments: [
      { label: '🚗 Clear traffic from the area', ok: true },
      { label: '📦 Ventilated dark box with towel', ok: true },
      { label: '💊 Administer human pain relief', ok: false },
      { label: '📞 Call West Toowoomba Vet or RSPCA', ok: true },
      { label: '🏃 Move it quickly to nearby grass', ok: false },
    ],
  },
  {
    id: 'r2', activitySetId: 'demo-wildwatch', siteId: 'garden', type: 'rescue',
    lat: -27.599681, lng: 151.930575, zone: 'GARDEN', emoji: '🐉', order: 2,
    animal: 'Australian Water Dragon', severity: 'MEDIUM', locationLabel: 'Ju Raku En — Central Lake Bridge', videoId: 's5EVhy_1KUI',
    description: 'Heavy overnight rain has flooded the low path near the lake. A water dragon is stranded on an isolated rock, surrounded by fast-flowing water. It appears exhausted.',
    fieldNotes: 'Intellagama lesueurii. Water dragons can exhaust and drown in sustained flood conditions. The lake hosts a known resident population.',
    conservationStatus: 'Least Concern — population stable in Toowoomba riparian zones.',
    referral: 'RSPCA Toowoomba · 1300 ANIMAL',
    quiz: [
      { q: 'Should you wade across the shallow-looking flood path immediately?', opts: ['Yes — the animal needs help now', 'No — assess depth and current; use a pole or net', 'Only if wearing thongs', 'Yes, run quickly'], ans: 1, expl: 'Floodwater depth is deceptive. Fast-moving water at knee height can knock an adult over.' },
      { q: 'The dragon is lethargic and cold. What condition should you suspect?', opts: ['Dehydration', 'Hypothermia / cold stunning', 'Sunstroke', 'Hibernation'], ans: 1, expl: 'Reptiles are ectothermic — cold floodwater causes cold-stunning, which mimics death.' },
      { q: 'How do you warm a cold-stunned reptile?', opts: ['Heat lamp directly on the animal', 'Place box on warm surface, allow gradual warming 1–2 hrs', 'Hot water bath', 'Wrap in electric blanket'], ans: 1, expl: 'Gradual ambient warming prevents thermal shock.' },
    ],
    treatments: [
      { label: '🌊 Wait for safe water access', ok: true },
      { label: '📦 Contain in warm dark box', ok: true },
      { label: '🔥 Apply direct heat immediately', ok: false },
      { label: '🌡 Allow slow warming over 1–2 hrs', ok: true },
      { label: '🐠 Return to lake immediately', ok: false },
    ],
  },
  {
    id: 'r3', activitySetId: 'demo-wildwatch', siteId: 'campus', type: 'rescue',
    lat: -27.602857, lng: 151.934695, zone: 'CAMPUS', emoji: '🐨', order: 3,
    animal: 'Brushtail Possum (with joey)', severity: 'CRITICAL', locationLabel: 'No. 1 Oval — Northern Fence Line', videoId: 'G9YhMTiMkLY',
    description: 'A brushtail possum has been found at the base of the oval fence, likely struck by a vehicle on West Street. Unconscious but breathing. Visible pouch — she may be a mother.',
    fieldNotes: 'Trichosurus vulpecula. Struck possums must always be checked for pouch young. Joeys found alive must be kept warm and transferred to a licensed carer urgently.',
    conservationStatus: 'Least Concern nationally — but local urban populations face significant road strike pressure.',
    referral: 'West Toowoomba Vet Surgery · (07) 4636 2027 OR REDVETS · (07) 4602 0652 after hours',
    quiz: [
      { q: 'The possum is unconscious but breathing. What is your priority check?', opts: ['Check for broken bones', 'Check the pouch for live joeys', 'Give it water', 'Wait for it to wake up'], ans: 1, expl: 'Pouch young are your immediate priority — a joey can survive even if the mother does not.' },
      { q: 'You find a hairless joey in the pouch. What do you do?', opts: ['Leave it attached to the teat', 'Remove gently and place in a warm beanie or sock', 'Leave it outside', 'Give it water with a syringe'], ans: 1, expl: 'The joey should be placed in a warm soft container mimicking pouch conditions.' },
      { q: 'An unconscious possum may recover and bite. How do you handle it?', opts: ['Bare hands — fur is clean', 'Thick leather gloves and a towel wrap', 'Tongs', 'Do not touch it'], ans: 1, expl: 'Possums have sharp teeth and claws. Thick gloves and a towel wrap protect you.' },
    ],
    treatments: [
      { label: '🧤 Put on thick protective gloves', ok: true },
      { label: '👶 Check pouch for live joeys', ok: true },
      { label: '💉 Attempt to give fluids orally', ok: false },
      { label: '🧦 Wrap joey in warm sock or beanie', ok: true },
      { label: '📞 Contact licensed wildlife carer', ok: true },
      { label: '🏠 Take possum home as a pet', ok: false },
    ],
  },
  {
    id: 'r4', activitySetId: 'demo-wildwatch', siteId: 'garden', type: 'rescue',
    lat: -27.598825, lng: 151.930232, zone: 'GARDEN', emoji: '🦅', order: 4,
    animal: 'Tawny Frogmouth', severity: 'MEDIUM', locationLabel: 'Ju Raku En — Azalea Hill Path', videoId: '6ZyL31nVHhM',
    description: 'A tawny frogmouth is sitting motionless on the path near Azalea Hill. It is not flying away as you approach. One wing appears held at an abnormal angle.',
    fieldNotes: 'Podargus strigoides. Daytime grounding with loss of flight response almost always indicates injury or illness. Secondary rodenticide poisoning from rat bait is a growing local threat.',
    conservationStatus: 'Least Concern — but rodenticide poisoning is increasingly documented in Toowoomba urban raptors.',
    referral: 'RSPCA Toowoomba · 1300 ANIMAL · OR West Toowoomba Vet (07) 4636 2027',
    quiz: [
      { q: 'A tawny frogmouth does not fly as you approach. What does this tell you?', opts: ['It is tame and used to people', 'It is almost certainly injured, ill or poisoned — healthy birds always flee', 'It is sleeping', 'It is guarding a nest'], ans: 1, expl: 'Loss of flight response in a wild bird is a strong clinical sign. Assume injury or illness.' },
      { q: 'You suspect rat bait poisoning. What do you document for the vet?', opts: ['Nothing', 'Location found, behaviour observed, any bait stations nearby', 'Species name only', 'The weather'], ans: 1, expl: 'Rodenticide toxicosis is treatable if caught early. Your field notes are clinical data.' },
      { q: 'How do you contain a frogmouth with a suspected wing fracture?', opts: ["Wrap whole bird snugly in towel — 'burrito technique'", 'Splint the wing with a stick', 'Place in an open box', 'Hold by the wing'], ans: 0, expl: "The 'burrito wrap' immobilises the wing naturally and prevents further fracture displacement." },
    ],
    treatments: [
      { label: "🌯 'Burrito wrap' in soft towel", ok: true },
      { label: '📦 Dark, ventilated transport box', ok: true },
      { label: '🍖 Offer food immediately', ok: false },
      { label: '📝 Document location and bait stations', ok: true },
      { label: '🌿 Release in garden — it will recover', ok: false },
    ],
  },
];

export const DEMO_STATIONS: Station[] = [...obs, ...res];

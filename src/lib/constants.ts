export const TRIGGER_OPTIONS = [
  'Reels / TikTok',
  'In the Shower',
  'Retail Store',
  'Random Memory',
  'Commute',
  'Before Bed',
  'Playlist',
  'Other',
] as const;

export type EarwormTrigger =
  | (typeof TRIGGER_OPTIONS)[number]
  | 'Shower'
  | 'Short Video'
  | 'Cafe';

export const CURE_OPTIONS = [
  'Played full song',
  'Chewed gum',
  'Word puzzle',
  'Rhythm tap',
  'Faded naturally',
] as const;

export type EarwormCure = (typeof CURE_OPTIONS)[number];

// Easy-to-edit Staff Pick footer note
export const STAFF_PICK_NOTE = {
  heading: 'Staff Pick · Behind the Counter',
  author: 'Arya · Shopkeeper',
  shelfTag: 'Obsessions / Memory',
  message:
    "Everyone gets a song stuck on repeat, and for the longest time I thought nothing of it. After falling down a rabbit hole learning the real reason behind it (and how to actually break the loop), I wanted to build a space where anyone else curious could discover it too.",
};

// Synchronized verbatim with firebase-blueprint.json validation limits
export const FIELD_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  SONG_TITLE_MAX: 100,
  ARTIST_MAX: 100,
  NOTE_MAX: 240,
  AUTHOR_LABEL_MAX: 40,
  DURATION_MINUTES_MAX: 525600,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  puzzleSolved: number;
  puzzleStreak: number;
  bestRhythmScore: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StuckSong {
  id: string;
  ownerId: string;
  title: string;
  artist: string;
  trigger: EarwormTrigger;
  status: 'active' | 'cured';
  cureUsed: '' | EarwormCure;
  note: string;
  durationMinutes: number;
  meTooCount: number;
  pinnedAtMs: number;
  curedAtMs: number | null;
}

export interface CommunitySong {
  id: string;
  authorId: string;
  authorLabel: string;
  title: string;
  artist: string;
  trigger: EarwormTrigger;
  meTooCount: number;
  createdAtMs: number;
}

export interface ScienceSleeve {
  id: string;
  catalog: string;
  title: string;
  subtitle: string;
  colorClass: string;
  labelColorClass: string;
  inkClass: string;
  mechanism: string;
  finding: string;
  actionTip: string;
}

export const SCIENCE_SLEEVES: ScienceSleeve[] = [
  {
    id: 'zeigarnik',
    catalog: 'EW-001',
    title: 'The Zeigarnik Effect',
    subtitle: 'Unfinished songs loop like an open browser tab.',
    colorClass: 'bg-[#e1602a]',
    labelColorClass: 'bg-[#f4c652]',
    inkClass: 'text-[#1c120d]',
    mechanism:
      'Your brain remembers incomplete tasks better than finished ones. Catching only the chorus leaves an open cognitive loop.',
    finding:
      'Research on musical memory shows listeners who finish a song all the way through experience significantly fewer phantom replays.',
    actionTip: 'Listen from intro to fade-out — no skipping the ending.',
  },
  {
    id: 'phonological',
    catalog: 'EW-002',
    title: 'The Phonological Loop',
    subtitle: "Your brain's built-in two-second cassette.",
    colorClass: 'bg-[#b2bc52]',
    labelColorClass: 'bg-[#e45c27]',
    inkClass: 'text-[#1b1f0f]',
    mechanism:
      'Working memory stores verbal and melodic sounds in a short inner tape loop that refreshes itself quietly via silent rehearsal.',
    finding:
      'Psychologists call the interruption trick articulatory suppression: keeping your jaw moving jams that inner replay channel.',
    actionTip: 'Chew gum or read an unfamiliar paragraph aloud for 60 seconds.',
  },
  {
    id: 'melodies',
    catalog: 'EW-003',
    title: 'Simple + Surprising Melodies',
    subtitle: 'Familiar shape, one odd jump.',
    colorClass: 'bg-[#f3be4e]',
    labelColorClass: 'bg-[#a6b042]',
    inkClass: 'text-[#20160a]',
    mechanism:
      'Songs with an easy rising-and-falling contour paired with one unexpected interval hit the sweet spot between predictable and catchy.',
    finding:
      'In a 2016 study of 3,000 listeners, faster tempo and common melodic shapes with quirky leaps dominated the earworm charts.',
    actionTip: 'Swap the hook for a deliberately slow, unfamiliar ballad.',
  },
  {
    id: 'cognitive-load',
    catalog: 'EW-004',
    title: 'Low Cognitive Load Triggers',
    subtitle: 'Why it strikes in the shower.',
    colorClass: 'bg-[#f1e8d6]',
    labelColorClass: 'bg-[#e35f2b]',
    inkClass: 'text-[#1b130e]',
    mechanism:
      'When your mind runs on autopilot — showering, walking, doing dishes — spare working memory gets hijacked by the most recent hook.',
    finding:
      'Over 90% of people report earworms at least once a week, most often during repetitive low-focus routines.',
    actionTip: 'Give working memory a crisp puzzle (like Unscramble the Loop).',
  },
];

export const WORD_PUZZLE_BANK = [
  { word: 'MELODY', hint: 'A sequence of notes that stays stuck' },
  { word: 'CHORUS', hint: 'The part you cannot stop humming' },
  { word: 'VINYL', hint: 'Grooved black wax spun at 33 RPM' },
  { word: 'GROOVE', hint: 'Where the needle rides' },
  { word: 'NEEDLE', hint: 'Stylus that wakes up the record' },
  { word: 'TEMPO', hint: 'Speed measured in beats per minute' },
  { word: 'RHYTHM', hint: 'Pulse that carries a song forward' },
  { word: 'BRIDGE', hint: 'Section that contrasts the verse' },
  { word: 'TREBLE', hint: 'High crystalline frequencies' },
  { word: 'STEREO', hint: 'Left and right audio channels' },
  { word: 'ENCORE', hint: 'One more song before lights up' },
  { word: 'REVERB', hint: 'Warm echo lingering in a room' },
  { word: 'REFRAIN', hint: 'Repeated line anchoring the hook' },
  { word: 'RECORD', hint: 'Stored in a cardboard crate sleeve' },
] as const;

export const CLASSIC_DEMO_SONGS: Array<{
  id: string;
  title: string;
  artist: string;
  trigger: EarwormTrigger;
  tilt: string;
  paper: string;
  baseVotes: number;
}> = [
  {
    id: 'demo-1',
    title: "Can't Get You Out of My Head",
    artist: 'Kylie Minogue',
    trigger: 'Retail Store',
    tilt: '-rotate-2',
    paper: 'bg-[#efe6d2]',
    baseVotes: 14,
  },
  {
    id: 'demo-2',
    title: 'Baby Shark',
    artist: 'Pinkfong',
    trigger: 'Reels / TikTok',
    tilt: 'rotate-1',
    paper: 'bg-[#c5a77b]',
    baseVotes: 23,
  },
  {
    id: 'demo-3',
    title: 'Bad Romance',
    artist: 'Lady Gaga',
    trigger: 'In the Shower',
    tilt: '-rotate-1',
    paper: 'bg-[#f4ebd8]',
    baseVotes: 18,
  },
  {
    id: 'demo-4',
    title: "Don't Stop Believin'",
    artist: 'Journey',
    trigger: 'Random Memory',
    tilt: 'rotate-2',
    paper: 'bg-[#e8dec7]',
    baseVotes: 11,
  },
];

export const ARCHIVE_ITEMS = [
  {
    id: 'ted-ed',
    kind: 'Watch · TED-Ed',
    title: 'Earworms: Those songs that get stuck in your head',
    meta: 'Elizabeth Hellmuth Margulis · 4:46',
    summary:
      'A crisp visual breakdown of involuntary musical imagery — why repetition breeds familiarity, why our brains simulate singing silently, and how cultural memory shapes which hooks refuse to leave.',
    takeaways: [
      'Earworms trigger the auditory cortex even when the room is completely silent.',
      'Familiarity and repetition lower the effort needed for the brain to keep looping a phrase.',
      'Simple physical movement or verbal puzzles compete for the same mental workspace.',
    ],
    url: 'https://www.youtube.com/results?search_query=TED-Ed+Earworms+Elizabeth+Hellmuth+Margulis',
    linkLabel: 'Search on YouTube',
  },
  {
    id: 'harvard-gazette',
    kind: 'Read · Clipping',
    title: 'Why that song is stuck in your head',
    meta: 'The Harvard Gazette · 4 min read',
    summary:
      'Researchers unpack the link between unfinished melodies, stress levels, and working memory capacity — explaining why tunes tend to surface when you are tired or daydreaming.',
    takeaways: [
      'Mood shifts and idle time sharply increase spontaneous musical recall.',
      'Replacing the hook with a short, well-known song often breaks the loop faster than silence.',
      'Writing down the song title helps externalize an open cognitive task.',
    ],
    url: 'https://news.harvard.edu/gazette/?s=song+stuck+in+head+earworm',
    linkLabel: 'Open archive search',
  },
  {
    id: 'brain-on-music',
    kind: 'Read · Book',
    title: 'This Is Your Brain on Music: The Science of a Human Obsession',
    meta: 'Daniel J. Levitin · Local bookshop',
    summary:
      'Neuroscientist and former record producer Daniel Levitin maps how rhythm, timbre, expectation, and emotional memory turn fleeting vibrations into lifelong mental recordings.',
    takeaways: [
      'Anticipation — not just payoff — drives dopamine release during familiar choruses.',
      'Your hippocampus stores musical contours alongside vivid spatial memories.',
      'Explores why a three-second riff can snap you back years in an instant.',
    ],
    url: 'https://openlibrary.org/search?q=This+Is+Your+Brain+on+Music+Daniel+Levitin',
    linkLabel: 'Look up on Open Library',
  },
] as const;

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 1) return '< 1m';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (hours < 24) return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

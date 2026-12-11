export interface ProblemCard {
  id: string;
  title: string;
  summary: string;
  detail: string;
}

export interface LoopStage {
  step: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface FeatureItem {
  id: string;
  index: string;
  title: string;
  description: string;
  priority: 'Core MVP' | 'Phase 2';
}

export interface MissionItem {
  id: string;
  title: string;
  domain: string;
  duration: string;
  difficulty: 'Starter' | 'Light Stretch';
  firstStep: string;
  whyTry: string;
}

export interface ChatScenario {
  id: string;
  promptLabel: string;
  studentMessage: string;
  sparkReply: string;
  suggestedMission: string;
  detectedInterests: string[];
}

export interface MvpStep {
  number: string;
  title: string;
  description: string;
}

export interface StackNode {
  layer: string;
  tech: string;
  purpose: string;
}

export interface BusinessTier {
  id: string;
  name: string;
  audience: string;
  summary: string;
  included: string[];
}

export const HERO_PILLARS = [
  {
    label: 'The Problem',
    text: 'Students have curiosity and potential, but often lack direction, confidence, and a clear first step.',
  },
  {
    label: 'The Approach',
    text: 'Turn vague curiosity into practical, low-pressure exploration missions designed for busy campus schedules.',
  },
  {
    label: 'The Experience',
    text: 'A continuous loop of natural conversation, small activities, honest reflection, and smarter next steps.',
  },
  {
    label: 'The Outcome',
    text: 'Help students understand what they genuinely enjoy exploring — without assigning them a fixed identity.',
  },
];

export const HANDSHAKE_BEATS = [
  {
    id: 'approach',
    index: '01 / 04',
    label: 'Approach',
    eyebrow: 'Before the first step',
    headline: 'Curiosity meets hesitation.',
    body: 'College students face endless clubs, skills, and generic career advice. Without a safe starting point, even a small first attempt feels intimidating.',
  },
  {
    id: 'handshake',
    index: '02 / 04',
    label: 'Handshake',
    eyebrow: 'Human + AI alignment',
    headline: 'A companion, never a prescription.',
    body: 'SPARK meets students where they are. Instead of predicting their future or boxing them into a career test, it listens, asks thoughtful questions, and bridges curiosity to action.',
  },
  {
    id: 'ignite',
    index: '03 / 04',
    label: 'Spark',
    eyebrow: 'Curiosity into motion',
    headline: 'Small 20-minute missions.',
    body: 'Together, you pick one realistic micro-experiment matched to your available time and comfort level — small enough to try between classes.',
  },
  {
    id: 'loop',
    index: '04 / 04',
    label: 'Loop',
    eyebrow: 'Reflect and adapt',
    headline: 'Discover more by trying.',
    body: 'Each quick reflection teaches SPARK what felt energizing or difficult, updating your editable Interest Map and shaping a clearer next step.',
  },
];

export const PROBLEM_ITEMS: ProblemCard[] = [
  {
    id: 'choices',
    title: 'Too many choices',
    summary: 'Overwhelming starting landscape',
    detail: 'Countless fields, skills, clubs, and opportunities compete for attention, making choosing where to begin feel paralyzing.',
  },
  {
    id: 'generic',
    title: 'Generic guidance',
    summary: 'One-size-fits-all advice',
    detail: 'Students receive broad recommendations that ignore their personal pace, schedule, and real constraints.',
  },
  {
    id: 'fear',
    title: 'Fear of starting',
    summary: 'Confidence barrier on day one',
    detail: 'A lack of prior experience makes even a small first attempt feel risky or intimidating.',
  },
  {
    id: 'support',
    title: 'No continuous support',
    summary: 'Static tests stop too early',
    detail: 'A single quiz or conversation rarely stays with a student as they try things, reflect, and adjust over time.',
  },
];

export const FOUR_STAGES: LoopStage[] = [
  {
    step: '01',
    title: 'Understand',
    subtitle: 'Natural conversation',
    description: 'Explore interests, curiosities, goals, available time, and what makes starting feel difficult.',
  },
  {
    step: '02',
    title: 'Suggest',
    subtitle: 'Matched micro-mission',
    description: 'Recommend one small, realistic activity and clearly explain why it is worth trying right now.',
  },
  {
    step: '03',
    title: 'Experiment',
    subtitle: 'Low-pressure action',
    description: 'Try a mini-project, challenge, or hands-on experience at your own pace without public pressure.',
  },
  {
    step: '04',
    title: 'Learn & Adapt',
    subtitle: 'Feedback shapes the next step',
    description: 'Share what you enjoyed or found challenging so future suggestions become sharper and more personal.',
  },
];

export const WORKING_FEATURES: FeatureItem[] = [
  {
    id: 'companion',
    index: '01',
    title: 'AI Companion',
    description: 'A friendly conversational guide that asks relevant follow-up questions instead of forcing a rigid questionnaire.',
    priority: 'Core MVP',
  },
  {
    id: 'map',
    index: '02',
    title: 'Discovery Profile',
    description: 'An editable Interest Map showing emerging interests, fields explored, activities tried, and possible next steps.',
    priority: 'Core MVP',
  },
  {
    id: 'missions',
    index: '03',
    title: 'Exploration Missions',
    description: 'Personalised mini-projects and starter challenges calibrated to the student’s curiosity, free time, and skill level.',
    priority: 'Core MVP',
  },
  {
    id: 'reflection',
    index: '04',
    title: 'Reflection Tracker',
    description: 'Short post-activity check-ins capturing enjoyment, difficulty, key takeaways, and whether to continue.',
    priority: 'Core MVP',
  },
  {
    id: 'confidence',
    index: '05',
    title: 'Confidence Support',
    description: 'Breaks intimidating goals into clear, manageable first steps and encourages steady progress without judgement.',
    priority: 'Phase 2',
  },
  {
    id: 'opportunity',
    index: '06',
    title: 'Opportunity Discovery',
    description: 'Later-stage matching for campus clubs, workshops, student competitions, and local learning events.',
    priority: 'Phase 2',
  },
];

export const AI_BOUNDARIES = {
  does: [
    {
      title: 'Natural-language understanding',
      text: 'Interprets open-ended student thoughts and spots emerging threads of curiosity from conversation.',
    },
    {
      title: 'Thoughtful follow-up questions',
      text: 'Asks adaptive questions to understand context, energy, and time constraints instead of fixed forms.',
    },
    {
      title: 'Curated activity matching',
      text: 'Pairs interests, available minutes, and past feedback with beginner-friendly missions.',
    },
    {
      title: 'Consented personalisation',
      text: 'Uses student-approved reflections over time to refine future suggestions transparently.',
    },
  ],
  doesNot: [
    'Does not diagnose mental health or read hidden emotions.',
    'Does not claim to predict a student’s future or declare one true passion.',
    'Does not lock or hide user data — students view, edit, or clear their Interest Map anytime.',
  ],
};

export const CHAT_SCENARIOS: ChatScenario[] = [
  {
    id: 'space-design',
    promptLabel: 'Technology & Space',
    studentMessage: 'I like technology, space, and designing things, but I have never tried building anything.',
    sparkReply: 'That is a great starting point. You do not need coding experience yet — want to try a 20-minute mini mission designing a one-screen rover status card?',
    suggestedMission: 'Sketch a Mission Control Card (20 min)',
    detectedInterests: ['Space Systems', 'Interface Design', 'Visual Prototyping'],
  },
  {
    id: 'story-audio',
    promptLabel: 'Media & Psychology',
    studentMessage: 'I enjoy documentaries and understanding why people make decisions, though I feel awkward speaking on camera.',
    sparkReply: 'Storytelling does not require being on camera. How about scripting a 90-second audio story explaining one everyday cognitive bias?',
    suggestedMission: '90-Second Audio Script (25 min)',
    detectedInterests: ['Behavioral Science', 'Audio Storytelling', 'Research'],
  },
  {
    id: 'climate-data',
    promptLabel: 'Campus Sustainability',
    studentMessage: 'I care about climate and urban life, and I have 30 minutes free between lectures today.',
    sparkReply: 'Let us keep it concrete and local. Try auditing one campus building’s waste or energy habits and sketching one small improvement.',
    suggestedMission: 'Campus Micro-Audit (20 min)',
    detectedInterests: ['Sustainability', 'Systems Thinking', 'Field Observation'],
  },
];

export const SAMPLE_MISSIONS: MissionItem[] = [
  {
    id: 'rover-ui',
    title: 'Sketch a Mars Rover Telemetry Card',
    domain: 'Design & Space',
    duration: '20 min',
    difficulty: 'Starter',
    firstStep: 'Draw 3 boxes on paper: battery level, signal delay, and today’s terrain photo.',
    whyTry: 'Tests whether organizing complex tech info visually feels energizing without writing code.',
  },
  {
    id: 'bias-audio',
    title: 'Draft a 90-Second Audio Explainer',
    domain: 'Psychology & Media',
    duration: '25 min',
    difficulty: 'Starter',
    firstStep: 'Pick one relatable college habit (like procrastination) and write a 5-sentence voice memo.',
    whyTry: 'Explores science communication and storytelling with zero camera pressure.',
  },
  {
    id: 'campus-audit',
    title: 'Map One Campus Friction Point',
    domain: 'Product & Sustainability',
    duration: '20 min',
    difficulty: 'Starter',
    firstStep: 'Observe how students use a busy library printer or recycling bin for 5 minutes and note 2 bottlenecks.',
    whyTry: 'Builds practical observation skills used in product design and urban planning.',
  },
  {
    id: 'tiny-api',
    title: 'Fetch Live ISS Coordinates in Browser',
    domain: 'Technology',
    duration: '30 min',
    difficulty: 'Light Stretch',
    firstStep: 'Open a sandbox snippet and display the space station’s latitude and longitude in plain text.',
    whyTry: 'Turns abstract programming curiosity into an immediate, tangible result.',
  },
];

export const DEFAULT_INTEREST_NODES = [
  { id: 'design', label: 'Interface Design', status: 'Explored · Enjoyed' },
  { id: 'space', label: 'Space Systems', status: 'Curious · Active' },
  { id: 'research', label: 'User Observation', status: 'Tried once' },
  { id: 'audio', label: 'Audio Storytelling', status: 'Queued next' },
];

export const MVP_STEPS: MvpStep[] = [
  {
    number: '01',
    title: 'Onboarding',
    description: 'Short welcome, transparent consent explanation, and basic context like curiosities and weekly free time.',
  },
  {
    number: '02',
    title: 'Discovery Chat',
    description: 'An AI conversation that asks a few focused follow-up questions and summarizes emerging areas of curiosity.',
  },
  {
    number: '03',
    title: 'Editable Interest Map',
    description: 'A living visual profile that the student can inspect, correct, update, or clear at any moment.',
  },
  {
    number: '04',
    title: 'Mission Library',
    description: 'A curated set of beginner-friendly 20–30 minute activities across distinct creative, technical, and research domains.',
  },
  {
    number: '05',
    title: 'Reflection Form',
    description: 'A 30-second check-in after each activity capturing enjoyment, difficulty, and willingness to continue.',
  },
  {
    number: '06',
    title: 'Next Recommendation',
    description: 'Uses the reflection signal to suggest one sensible next mission with a plain-language reason.',
  },
];

export const TECH_STACK: StackNode[] = [
  {
    layer: 'Frontend',
    tech: 'Next.js + Tailwind CSS',
    purpose: 'Student dashboard, discovery chat interface, editable Interest Map, and mission screens.',
  },
  {
    layer: 'Backend API',
    tech: 'Next.js API Routes',
    purpose: 'Handles validation, orchestration, and keeps secret LLM keys strictly server-side.',
  },
  {
    layer: 'Database & Auth',
    tech: 'Supabase',
    purpose: 'Stores student accounts, consent settings, Interest Maps, mission progress, and reflections with row-level security.',
  },
  {
    layer: 'AI Layer',
    tech: 'LLM API + Curated Rules',
    purpose: 'Powers natural discovery chat, follow-up prompts, and transparent mission matching from day one.',
  },
  {
    layer: 'Hosting',
    tech: 'Vercel',
    purpose: 'Fast continuous deployment and shareable preview links for campus pilot testing.',
  },
  {
    layer: 'Later ML',
    tech: 'Python / scikit-learn',
    purpose: 'Introduced only after collecting sufficient consented pilot feedback to refine matching accuracy.',
  },
];

export const BUSINESS_TIERS: BusinessTier[] = [
  {
    id: 'free',
    name: 'SPARK Free',
    audience: 'Individual college students',
    summary: 'Accessible core discovery loop so every student can start without financial friction.',
    included: [
      'Guided AI discovery conversations',
      'Editable personal Interest Map',
      'Starter library of 20-minute missions',
      'Post-activity reflection tracker',
    ],
  },
  {
    id: 'plus',
    name: 'SPARK Plus',
    audience: 'Students seeking deeper continuity',
    summary: 'Optional student tier tested only after validating real repeat engagement.',
    included: [
      'Extended longitudinal discovery history',
      'Deeper cross-domain mission pathways',
      'Richer reflection & growth summaries',
      'Custom semester exploration goals',
    ],
  },
  {
    id: 'campus',
    name: 'SPARK Campus',
    audience: 'Colleges & student affairs',
    summary: 'Institutional license connecting campus clubs, workshops, and first-year discovery.',
    included: [
      'Campus club & workshop opportunity feed',
      'Anonymized cohort engagement insights',
      'Orientation & first-year exploration tracks',
      'Privacy-preserving student consent controls',
    ],
  },
  {
    id: 'partners',
    name: 'Learning Partnerships',
    audience: 'Workshops & learning programs',
    summary: 'Clearly disclosed, student-first learning links kept strictly independent of recommendations.',
    included: [
      'Transparently labeled external workshops',
      'Zero hidden sponsored rankings',
      'Aligned to verified student curiosity signals',
      'Opt-in discovery only',
    ],
  },
];

import type { AssessmentConfig, CollegeDomain, Course, LectureVideo, QuestionItem } from '../types';

export const DEFAULT_APPROVED_DOMAINS: CollegeDomain[] = [
  {
    id: 'domain-act-edu-in',
    domain: 'act.edu.in',
    collegeName: 'Agni College of Technology',
    autoApprove: true,
    active: true,
    createdAt: '2026-01-10T08:00:00.000Z',
  },
];

export const DEFAULT_COURSES: Course[] = [
  {
    id: 'ph2101',
    code: 'PH2101',
    title: 'Engineering Physics',
    department: 'Applied Sciences',
    description:
      'Foundational wave optics, interference, laser physics, optical fibers, and introductory quantum mechanics aligned with undergraduate engineering laboratory modules.',
    instructor: 'Dr. S. Sundramoorthy',
    thumbnailUrl: '/src/assets/images/course_physics_thumb_1798558592001.jpg',
    signatoryName: 'Dr. S. Sundramoorthy',
    signatoryDesignation: 'Head of Department & Coordinator, AGNI Academy',
    videoCompletionThreshold: 95,
    passingMarksPercent: 50,
    published: true,
    createdAt: '2026-01-15T09:00:00.000Z',
    updatedAt: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'ec2204',
    code: 'EC2204',
    title: 'Digital Electronics & Circuits',
    department: 'ECE',
    description:
      'Boolean minimization, universal gate synthesis, Karnaugh mapping, flip-flop timing, synchronous counters, and practical combinational systems.',
    instructor: 'Prof. K. Revathi',
    thumbnailUrl: '/src/assets/images/course_ece_thumb_1798558592184.jpg',
    signatoryName: 'Dr. S. Sundramoorthy',
    signatoryDesignation: 'Head of Department & Coordinator, AGNI Academy',
    videoCompletionThreshold: 95,
    passingMarksPercent: 50,
    published: true,
    createdAt: '2026-01-16T09:00:00.000Z',
    updatedAt: '2026-01-16T09:00:00.000Z',
  },
  {
    id: 'cs2102',
    code: 'CS2102',
    title: 'Structured Programming in C',
    department: 'CSE',
    description:
      'Memory-safe C programming fundamentals covering control structures, pointers, dynamic heap allocation, null-terminated strings, and algorithmic complexity.',
    instructor: 'Prof. M. Karthikeyan',
    thumbnailUrl: '/src/assets/images/course_computing_thumb_1798558590926.jpg',
    signatoryName: 'Dr. S. Sundramoorthy',
    signatoryDesignation: 'Head of Department & Coordinator, AGNI Academy',
    videoCompletionThreshold: 95,
    passingMarksPercent: 50,
    published: true,
    createdAt: '2026-01-17T09:00:00.000Z',
    updatedAt: '2026-01-17T09:00:00.000Z',
  },
];

export const DEFAULT_VIDEOS: LectureVideo[] = [
  {
    id: 'ph-v1',
    courseId: 'ph2101',
    title: '01. Interference & Young’s Double-Slit Optics',
    description: 'Coherence conditions, path difference derivation, and fringe width measurement on the optical bench.',
    provider: 'interactive',
    videoUrl: '',
    durationSeconds: 30,
    orderIndex: 1,
    mandatory: true,
    createdAt: '2026-01-15T09:00:00.000Z',
    updatedAt: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'ph-v2',
    courseId: 'ph2101',
    title: '02. Laser Principles & Optical Fiber Waveguides',
    description: 'Population inversion, stimulated emission, acceptance angle, and total internal reflection in step-index fibers.',
    provider: 'interactive',
    videoUrl: '',
    durationSeconds: 30,
    orderIndex: 2,
    mandatory: true,
    createdAt: '2026-01-15T09:00:00.000Z',
    updatedAt: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'ec-v1',
    courseId: 'ec2204',
    title: '01. Boolean Algebra, De Morgan Laws & Universal Gates',
    description: 'Implementing arbitrary switching functions with NAND/NOR topologies and 4-variable K-map simplification.',
    provider: 'interactive',
    videoUrl: '',
    durationSeconds: 30,
    orderIndex: 1,
    mandatory: true,
    createdAt: '2026-01-16T09:00:00.000Z',
    updatedAt: '2026-01-16T09:00:00.000Z',
  },
  {
    id: 'ec-v2',
    courseId: 'ec2204',
    title: '02. Sequential Logic, JK Flip-Flops & Counters',
    description: 'Edge-triggered state transitions, toggle operation, and designing synchronous MOD-10 decade counters.',
    provider: 'interactive',
    videoUrl: '',
    durationSeconds: 30,
    orderIndex: 2,
    mandatory: true,
    createdAt: '2026-01-16T09:00:00.000Z',
    updatedAt: '2026-01-16T09:00:00.000Z',
  },
  {
    id: 'cs-v1',
    courseId: 'cs2102',
    title: '01. Control Structures, Functions & Complexity Basics',
    description: 'Structured flow, entry vs exit controlled loops, and analyzing binary search logarithmic behavior.',
    provider: 'interactive',
    videoUrl: '',
    durationSeconds: 30,
    orderIndex: 1,
    mandatory: true,
    createdAt: '2026-01-17T09:00:00.000Z',
    updatedAt: '2026-01-17T09:00:00.000Z',
  },
  {
    id: 'cs-v2',
    courseId: 'cs2102',
    title: '02. Pointers, Heap Memory & String Termination',
    description: 'Address-of semantics, calloc vs malloc initialization, static storage duration, and null-terminated arrays.',
    provider: 'interactive',
    videoUrl: '',
    durationSeconds: 30,
    orderIndex: 2,
    mandatory: true,
    createdAt: '2026-01-17T09:00:00.000Z',
    updatedAt: '2026-01-17T09:00:00.000Z',
  },
];

export const DEFAULT_ASSESSMENTS: AssessmentConfig[] = [
  {
    id: 'assess-ph2101',
    courseId: 'ph2101',
    title: 'Engineering Physics — Final Certification Exam',
    durationMinutes: 15,
    passingPercent: 50,
    questionCount: 6,
    shuffleQuestions: true,
    maxAttempts: 3,
    updatedAt: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'assess-ec2204',
    courseId: 'ec2204',
    title: 'Digital Electronics — Final Certification Exam',
    durationMinutes: 15,
    passingPercent: 50,
    questionCount: 6,
    shuffleQuestions: true,
    maxAttempts: 3,
    updatedAt: '2026-01-16T09:00:00.000Z',
  },
  {
    id: 'assess-cs2102',
    courseId: 'cs2102',
    title: 'Structured Programming in C — Final Certification Exam',
    durationMinutes: 15,
    passingPercent: 50,
    questionCount: 6,
    shuffleQuestions: true,
    maxAttempts: 3,
    updatedAt: '2026-01-17T09:00:00.000Z',
  },
];

export const DEFAULT_QUESTION_TEMPLATES: Omit<QuestionItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'ph-q1',
    courseId: 'ph2101',
    prompt: 'In Young’s double-slit experiment, what happens to the fringe width if the distance between the slits and the screen is doubled?',
    options: ['It becomes half', 'It doubles', 'It becomes four times', 'It remains unchanged'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'Fringe width β = λD/d, so it is directly proportional to screen distance D.',
  },
  {
    id: 'ph-q2',
    courseId: 'ph2101',
    prompt: 'Which phenomenon directly confirms the transverse wave nature of light?',
    options: ['Interference', 'Diffraction', 'Polarization', 'Photoelectric effect'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: 'Only transverse waves can be polarized.',
  },
  {
    id: 'ph-q3',
    courseId: 'ph2101',
    prompt: 'What is the fundamental physical condition required for laser action in an optical cavity?',
    options: ['Spontaneous decay', 'Population inversion', 'Thermal equilibrium', 'Total absorption'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'Stimulated emission requires population inversion.',
  },
  {
    id: 'ec-q1',
    courseId: 'ec2204',
    prompt: 'Which logic gates are universally sufficient to implement any Boolean function?',
    options: ['AND and OR', 'XOR and XNOR', 'NAND or NOR', 'NOT and Buffer'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: 'Both NAND and NOR are functionally complete.',
  },
  {
    id: 'ec-q2',
    courseId: 'ec2204',
    prompt: 'How many cells are contained in a Karnaugh map for a 4-variable Boolean expression?',
    options: ['8 cells', '12 cells', '16 cells', '32 cells'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: '2^4 = 16 cells.',
  },
  {
    id: 'cs-q1',
    courseId: 'cs2102',
    prompt: 'Which operator returns the memory address of a variable in C?',
    options: ['*', '&', '->', '::'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'The address-of operator (&) yields the memory address.',
  },
  {
    id: 'cs-q2',
    courseId: 'cs2102',
    prompt: 'What is the time complexity of binary search on a sorted array of n elements?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'Binary search halves the interval at each step.',
  },
];

export const HERO_CAMPUS_IMAGE = '/src/assets/images/hero_engineering_campus_1798558591940.jpg';
export const CERTIFICATE_CREST_IMAGE = '/src/assets/images/certificate_crest_1798558591122.jpg';

export const DEPARTMENTS = ['ECE', 'CSE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI & DS', 'Applied Sciences', 'Other'];
export const YEARS = ['I Year', 'II Year', 'III Year', 'IV Year', 'PG'] as const;

export const LECTURE_SLIDES: Record<string, { title: string; points: string[]; formula: string }[]> = {
  'ph-v1': [
    {
      title: 'Optical Coherence & Interference',
      points: [
        'Two sources are coherent when they maintain a constant phase difference.',
        'Constructive maxima occur when path difference Δ = nλ.',
        'Destructive minima occur when Δ = (2n + 1)λ/2.',
      ],
      formula: 'β = (λ · D) / d',
    },
    {
      title: 'Fringe Width Scaling Behavior',
      points: [
        'Doubling screen distance D doubles the measured fringe width β.',
        'Decreasing slit separation d spreads interference fringes wider.',
        'Measured monochromatic wavelength validates laboratory bench calibration.',
      ],
      formula: 'I = I₁ + I₂ + 2√(I₁I₂) cos(φ)',
    },
  ],
  'ph-v2': [
    {
      title: 'Stimulated Emission & Population Inversion',
      points: [
        'Optical pumping raises atoms to a metastable upper energy level.',
        'Population inversion means N₂ > N₁, enabling net amplification.',
        'Mirror cavities provide coherent feedback along the optical axis.',
      ],
      formula: 'ΔE = E₂ − E₁ = h · ν',
    },
    {
      title: 'Optical Fiber Waveguide Physics',
      points: [
        'Core refractive index n₁ must strictly exceed cladding index n₂.',
        'Rays entering within acceptance angle θₐ undergo total internal reflection.',
        'Planck’s constant h carries SI unit Joule-second (J·s).',
      ],
      formula: 'NA = sin(θₐ) = √(n₁² − n₂²)',
    },
  ],
  'ec-v1': [
    {
      title: 'Universal Logic Synthesis',
      points: [
        'NAND and NOR gates are each functionally complete.',
        'De Morgan’s first law converts complemented products into sums of complements.',
        'Minimized SOP forms reduce gate propagation delay and silicon area.',
      ],
      formula: '(A · B)′ = A′ + B′',
    },
    {
      title: 'Karnaugh Map Grouping Rules',
      points: [
        'A 4-variable K-map organizes 2⁴ = 16 minterms using Gray-code adjacency.',
        'Groups must contain powers of two cells (1, 2, 4, 8, 16).',
        'Wrap-around adjacency joins outermost rows and columns.',
      ],
      formula: 'Cells = 2ⁿ  (n = 4 ⇒ 16)',
    },
  ],
  'ec-v2': [
    {
      title: 'JK Flip-Flop State Transitions',
      points: [
        'J = 0, K = 0 retains the previous latched output state.',
        'J = 1, K = 0 sets Q = 1; J = 0, K = 1 resets Q = 0.',
        'J = 1, K = 1 cleanly toggles the output on each active clock edge.',
      ],
      formula: 'Q(next) = J·Q′ + K′·Q',
    },
    {
      title: 'Synchronous MOD-10 Decade Counters',
      points: [
        'Representing 10 states (0–9) requires ⌈log₂(10)⌉ = 4 flip-flops.',
        'State decoding clears unused counts 1010–1111 synchronously.',
        'Demultiplexers route single serial lines to 2ⁿ destination outputs.',
      ],
      formula: '2³ = 8 < 10 ≤ 16 = 2⁴',
    },
  ],
  'cs-v1': [
    {
      title: 'Structured Control Flow in C',
      points: [
        'for and while loops evaluate conditions before entering the loop body.',
        'do-while guarantees at least one execution prior to testing the predicate.',
        'Early return guards reduce deeply nested conditional branches.',
      ],
      formula: 'do { body(); } while (cond);',
    },
    {
      title: 'Algorithmic Time Complexity',
      points: [
        'Binary search halves the sorted candidate array on every comparison.',
        'Halving n iteratively completes in at most ⌊log₂(n)⌋ + 1 checks.',
        'Predictable O(log n) lookup outperforms linear scans for large tables.',
      ],
      formula: 'T(n) = T(n/2) + O(1) ⇒ O(log n)',
    },
  ],
  'cs-v2': [
    {
      title: 'Pointers & Dynamic Heap Allocation',
      points: [
        'The address-of operator (&) returns the memory address of a variable.',
        'malloc() reserves uninitialized bytes; calloc() zero-initializes every byte.',
        'Always verify non-NULL returns and pair allocations with free().',
      ],
      formula: 'int *p = calloc(n, sizeof(int));',
    },
    {
      title: 'Storage Duration & Null Termination',
      points: [
        'static local variables retain state across calls within block scope.',
        'Every valid C string ends with the sentinel null character \\0.',
        'Bounds-checked string handling prevents buffer over-reads.',
      ],
      formula: 'char s[] = { \'A\', \'G\', \'N\', \'I\', \'\\0\' };',
    },
  ],
};

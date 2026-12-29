export interface ServerQuestion {
  id: string;
  courseId: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  marks: number;
  explanation: string;
}

export interface ServerCourseMeta {
  id: string;
  code: string;
  title: string;
  department: string;
  passingMarksPercent: number;
  videoCompletionThreshold: number;
  signatoryName: string;
  signatoryDesignation: string;
}

export const SERVER_COURSES: Record<string, ServerCourseMeta> = {
  ph2101: {
    id: 'ph2101',
    code: 'PH2101',
    title: 'Engineering Physics',
    department: 'Applied Sciences',
    passingMarksPercent: 50,
    videoCompletionThreshold: 95,
    signatoryName: 'Dr. S. Sundramoorthy',
    signatoryDesignation: 'Head of Department & Coordinator, AGNI Academy',
  },
  ec2204: {
    id: 'ec2204',
    code: 'EC2204',
    title: 'Digital Electronics & Circuits',
    department: 'ECE',
    passingMarksPercent: 50,
    videoCompletionThreshold: 95,
    signatoryName: 'Dr. S. Sundramoorthy',
    signatoryDesignation: 'Head of Department & Coordinator, AGNI Academy',
  },
  cs2102: {
    id: 'cs2102',
    code: 'CS2102',
    title: 'Structured Programming in C',
    department: 'CSE',
    passingMarksPercent: 50,
    videoCompletionThreshold: 95,
    signatoryName: 'Dr. S. Sundramoorthy',
    signatoryDesignation: 'Head of Department & Coordinator, AGNI Academy',
  },
};

export const SERVER_QUESTIONS: ServerQuestion[] = [
  // Engineering Physics (PH2101)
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
    explanation: 'Only transverse waves can be polarized because oscillations occur perpendicular to propagation.',
  },
  {
    id: 'ph-q3',
    courseId: 'ph2101',
    prompt: 'What is the fundamental physical condition required for laser action in an optical cavity?',
    options: ['Spontaneous decay', 'Population inversion', 'Thermal equilibrium', 'Total absorption'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'Stimulated emission dominates absorption only when population inversion is achieved.',
  },
  {
    id: 'ph-q4',
    courseId: 'ph2101',
    prompt: 'The de Broglie wavelength of a moving particle is inversely proportional to its:',
    options: ['Linear momentum', 'Kinetic energy', 'Acceleration', 'Rest mass alone'],
    correctOptionIndex: 0,
    marks: 10,
    explanation: 'By de Broglie’s relation λ = h / p, wavelength is inversely proportional to momentum p.',
  },
  {
    id: 'ph-q5',
    courseId: 'ph2101',
    prompt: 'In an optical fiber, light remains guided inside the core primarily due to:',
    options: ['Dispersion', 'Total internal reflection', 'Brewster refraction', 'Compton scattering'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'Light travels from a higher-index core toward a lower-index cladding above the critical angle.',
  },
  {
    id: 'ph-q6',
    courseId: 'ph2101',
    prompt: 'Which unit expresses Planck’s constant h in the SI system?',
    options: ['Joule per second', 'Joule-second', 'Newton-meter', 'Watt-second'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'From E = hν, h = E/ν has units of J / s⁻¹ = J·s.',
  },

  // Digital Electronics & Circuits (EC2204)
  {
    id: 'ec-q1',
    courseId: 'ec2204',
    prompt: 'Which logic gates are universally sufficient to implement any Boolean function?',
    options: ['AND and OR', 'XOR and XNOR', 'NAND or NOR', 'NOT and Buffer'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: 'Both NAND and NOR gates are functionally complete universal gates.',
  },
  {
    id: 'ec-q2',
    courseId: 'ec2204',
    prompt: 'How many cells are contained in a Karnaugh map for a 4-variable Boolean expression?',
    options: ['8 cells', '12 cells', '16 cells', '32 cells'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: 'An n-variable K-map requires 2^n cells; for n = 4, 2^4 = 16 cells.',
  },
  {
    id: 'ec-q3',
    courseId: 'ec2204',
    prompt: 'In a JK flip-flop, when both inputs J = 1 and K = 1 at the active clock edge, the output:',
    options: ['Resets to 0', 'Sets to 1', 'Holds previous state', 'Toggles to its complement'],
    correctOptionIndex: 3,
    marks: 10,
    explanation: 'J = K = 1 eliminates the invalid SR state and toggles Q to Q′.',
  },
  {
    id: 'ec-q4',
    courseId: 'ec2204',
    prompt: 'What is the minimum number of flip-flops required to construct a decade (MOD-10) counter?',
    options: ['2', '3', '4', '5'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: '2^3 = 8 < 10 while 2^4 = 16 ≥ 10, so four flip-flops are required.',
  },
  {
    id: 'ec-q5',
    courseId: 'ec2204',
    prompt: 'Which combinational circuit routes a single data input to one of several output lines?',
    options: ['Multiplexer', 'Demultiplexer', 'Priority encoder', 'Full adder'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'A demultiplexer performs the inverse of multiplexing, directing 1 input to 2^n outputs.',
  },
  {
    id: 'ec-q6',
    courseId: 'ec2204',
    prompt: 'According to De Morgan’s theorem, the complement (A · B)′ is equivalent to:',
    options: ['A′ · B′', 'A′ + B′', 'A + B′', '(A + B)′'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'De Morgan’s first theorem states (A · B)′ = A′ + B′.',
  },

  // Structured Programming in C (CS2102)
  {
    id: 'cs-q1',
    courseId: 'cs2102',
    prompt: 'Which operator returns the memory address of a variable in C?',
    options: ['*', '&', '->', '::'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'The address-of operator (&) returns a pointer to its operand’s memory address.',
  },
  {
    id: 'cs-q2',
    courseId: 'cs2102',
    prompt: 'Which standard library function allocates a block of heap memory and initializes every byte to zero?',
    options: ['malloc()', 'calloc()', 'realloc()', 'sizeof()'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'calloc(n, size) allocates n elements and zero-initializes all allocated bytes.',
  },
  {
    id: 'cs-q3',
    courseId: 'cs2102',
    prompt: 'What is the time complexity of binary search on a sorted array of n elements?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'Each comparison halves the remaining search interval, yielding O(log n) complexity.',
  },
  {
    id: 'cs-q4',
    courseId: 'cs2102',
    prompt: 'Which loop construct in C guarantees that its body executes at least once?',
    options: ['for loop', 'while loop', 'do-while loop', 'switch statement'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: 'A do-while loop evaluates its continuation condition after executing the body.',
  },
  {
    id: 'cs-q5',
    courseId: 'cs2102',
    prompt: 'What character always terminates a valid C string stored in a character array?',
    options: ['\\n', '\\0', 'EOF', '\\t'],
    correctOptionIndex: 1,
    marks: 10,
    explanation: 'The null terminator \\0 marks the end of a C string for standard library functions.',
  },
  {
    id: 'cs-q6',
    courseId: 'cs2102',
    prompt: 'Which storage class gives a local variable lifetime for the entire program while keeping block scope?',
    options: ['auto', 'register', 'static', 'extern'],
    correctOptionIndex: 2,
    marks: 10,
    explanation: 'A static local variable persists across function calls while remaining scoped to the block.',
  },
];

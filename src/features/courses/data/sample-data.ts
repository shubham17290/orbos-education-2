import type { Id } from '@/types';
import { deriveStatusFromProgress, summarizeTopics } from '../lib/progress';
import type {
  Course,
  CourseCategory,
  CourseIcon,
  CourseSection,
  CoursesState,
  CourseTone,
  LearningActivity,
  LearningResource,
  ResourceType,
  Topic,
} from '../types';

/**
 * ILLUSTRATIVE SAMPLE DATA — not real user records.
 *
 * Seeds the in-memory store for the current browser session. The first four
 * courses share ids and topic counts with the Phase 01 dashboard
 * (`src/data/dashboard.ts`); a unit test keeps them in sync.
 *
 * Every timestamp is fixed, so server and client render identical markup.
 */

interface SeedSection {
  title: string;
  description: string;
  topics: string[];
  /** The first `done` topics are completed. */
  done?: number;
  /** The topic right after the completed ones is in progress. */
  inProgress?: boolean;
}

interface SeedResource {
  title: string;
  type: ResourceType;
  reference: string;
  description: string;
  /** Title of the associated topic, if any. */
  topic?: string;
}

interface SeedCourse {
  id: Id;
  title: string;
  description: string;
  category: CourseCategory;
  instructor: string | null;
  tone: CourseTone;
  icon: CourseIcon;
  startDate: string | null;
  targetDate: string | null;
  createdAt: string;
  lastStudiedAt: string | null;
  archived?: boolean;
  minutesPerTopic: number;
  sections: SeedSection[];
  resources: SeedResource[];
}

const seedCourses: SeedCourse[] = [
  {
    id: 'btech-cs',
    title: 'B.Tech Computer Science',
    description:
      'Core undergraduate computer science subjects — from programming and data structures to operating systems, databases and networks.',
    category: 'computer-science',
    instructor: 'University curriculum',
    tone: 'green',
    icon: 'cpu',
    startDate: '2026-07-20',
    targetDate: '2027-05-31',
    createdAt: '2026-07-18T09:00:00.000Z',
    lastStudiedAt: '2026-12-04T11:40:00.000Z',
    minutesPerTopic: 90,
    sections: [
      {
        title: 'Programming Fundamentals',
        description: 'Core programming constructs in C.',
        topics: [
          'Variables, data types & operators',
          'Control flow & loops',
          'Functions & recursion',
          'Arrays & strings',
          'Pointers & memory',
        ],
        done: 5,
      },
      {
        title: 'Data Structures',
        description: 'Linear and non-linear data structures.',
        topics: [
          'Linked lists',
          'Stacks & queues',
          'Trees & binary search trees',
          'Heaps & priority queues',
          'Hashing',
          'Graph representations',
        ],
        done: 6,
      },
      {
        title: 'Algorithms',
        description: 'Design and analysis of algorithms.',
        topics: [
          'Asymptotic analysis',
          'Sorting algorithms',
          'Divide & conquer',
          'Greedy algorithms',
          'Dynamic programming',
        ],
        done: 5,
      },
      {
        title: 'Computer Organization',
        description: 'How hardware executes programs.',
        topics: [
          'Number systems & logic gates',
          'Combinational & sequential circuits',
          'Instruction set architecture',
          'Memory hierarchy & caches',
        ],
        done: 4,
      },
      {
        title: 'Operating Systems',
        description: 'Processes, scheduling, memory and storage management.',
        topics: [
          'Processes & threads',
          'CPU / Process scheduling',
          'Synchronization & semaphores',
          'Deadlocks',
          'Memory management & paging',
          'Virtual memory',
          'File systems',
        ],
        done: 4,
        inProgress: true,
      },
      {
        title: 'Database Management Systems',
        description: 'Relational modelling, SQL and transactions.',
        topics: [
          'ER modelling',
          'Relational model & algebra',
          'SQL queries',
          'Normalization',
          'Transactions & concurrency',
          'Indexing & B+ trees',
          'Query processing',
        ],
      },
      {
        title: 'Computer Networks',
        description: 'Layered network architecture and protocols.',
        topics: [
          'OSI & TCP/IP models',
          'Data link layer',
          'IP addressing & subnetting',
          'Routing algorithms',
          'TCP & UDP',
          'Application layer protocols',
        ],
      },
    ],
    resources: [
      {
        title: 'Operating Systems: Three Easy Pieces',
        type: 'book',
        reference: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
        description: 'Free online textbook by Remzi and Andrea Arpaci-Dusseau.',
        topic: 'Memory management & paging',
      },
      {
        title: 'MIT 6.006 Introduction to Algorithms',
        type: 'video',
        reference: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/',
        description: 'Lecture videos and notes from MIT OpenCourseWare.',
      },
      {
        title: 'PostgreSQL Documentation',
        type: 'documentation',
        reference: 'https://www.postgresql.org/docs/',
        description: 'Official reference for SQL syntax and database concepts.',
        topic: 'SQL queries',
      },
      {
        title: 'Operating Systems revision notes',
        type: 'notes',
        reference: 'Notebook 2, pages 14–22',
        description: 'Handwritten summary of deadlock conditions and prevention.',
        topic: 'Deadlocks',
      },
    ],
  },
  {
    id: 'gate-cs',
    title: 'GATE CS Preparation',
    description:
      'Structured preparation for the GATE Computer Science & Information Technology paper, following the official syllabus.',
    category: 'competitive-examinations',
    instructor: 'Self-paced',
    tone: 'purple',
    icon: 'trophy',
    startDate: '2026-06-01',
    targetDate: '2027-01-31',
    createdAt: '2026-05-28T08:30:00.000Z',
    lastStudiedAt: '2026-12-03T16:10:00.000Z',
    minutesPerTopic: 75,
    sections: [
      {
        title: 'Engineering Mathematics',
        description: 'Discrete mathematics, linear algebra and probability.',
        topics: [
          'Propositional & first-order logic',
          'Sets, relations & functions',
          'Combinatorics',
          'Graph theory',
          'Linear algebra',
          'Probability',
        ],
        done: 6,
      },
      {
        title: 'Digital Logic',
        description: 'Boolean algebra and circuit design.',
        topics: [
          'Boolean algebra',
          'Combinational circuits',
          'Sequential circuits',
          'Number representation',
        ],
        done: 4,
      },
      {
        title: 'Programming & Data Structures',
        description: 'Programming in C and fundamental data structures.',
        topics: [
          'Programming in C',
          'Recursion',
          'Arrays, stacks & queues',
          'Trees & binary search trees',
          'Binary heaps',
        ],
        done: 5,
      },
      {
        title: 'Computer Networks',
        description: 'Layering, addressing, routing and transport.',
        topics: [
          'Layering concepts',
          'Flow & error control',
          'IPv4 & subnetting',
          'Routing — distance vector & link state',
          'TCP congestion control',
          'DNS, HTTP & email',
        ],
        done: 3,
        inProgress: true,
      },
      {
        title: 'Algorithms',
        description: 'Searching, sorting, design techniques and graph algorithms.',
        topics: [
          'Searching & sorting',
          'Hashing',
          'Asymptotic complexity',
          'Greedy algorithms',
          'Dynamic programming',
          'Graph algorithms',
        ],
      },
      {
        title: 'Theory of Computation',
        description: 'Automata, grammars and computability.',
        topics: [
          'Regular languages & finite automata',
          'Context-free grammars & PDA',
          'Turing machines',
          'Undecidability',
          'Pumping lemma',
        ],
      },
      {
        title: 'Compiler Design',
        description: 'From lexical analysis to runtime environments.',
        topics: [
          'Lexical analysis',
          'Parsing (LL & LR)',
          'Syntax-directed translation',
          'Intermediate code generation',
          'Runtime environments',
        ],
      },
      {
        title: 'Operating Systems',
        description: 'Processes, synchronization and memory.',
        topics: [
          'Processes & threads',
          'Scheduling',
          'Synchronization',
          'Deadlock',
          'Memory management & virtual memory',
        ],
      },
      {
        title: 'Databases',
        description: 'Relational theory, SQL and transactions.',
        topics: [
          'ER model & relational algebra',
          'SQL',
          'Normal forms',
          'Transactions & concurrency control',
          'File organization & indexing',
        ],
      },
      {
        title: 'Computer Organization & Architecture',
        description: 'Instructions, pipelining and memory.',
        topics: ['Machine instructions & addressing modes', 'Pipelining', 'Cache & main memory'],
      },
    ],
    resources: [
      {
        title: 'RFC 9293 — Transmission Control Protocol',
        type: 'documentation',
        reference: 'https://www.rfc-editor.org/rfc/rfc9293',
        description: 'The current TCP specification.',
        topic: 'TCP congestion control',
      },
      {
        title: 'Computer Networks: A Top-Down Approach',
        type: 'book',
        reference: 'Kurose & Ross, 8th edition — chapters 4 and 5',
        description: 'Network layer and routing algorithms.',
        topic: 'Routing — distance vector & link state',
      },
    ],
  },
  {
    id: 'gate-da',
    title: 'GATE DA Preparation',
    description:
      'Preparation for the GATE Data Science & Artificial Intelligence paper — mathematics, programming, databases and machine learning.',
    category: 'competitive-examinations',
    instructor: 'Self-paced',
    tone: 'orange',
    icon: 'sigma',
    startDate: '2026-08-01',
    targetDate: '2027-01-31',
    createdAt: '2026-07-29T10:15:00.000Z',
    lastStudiedAt: '2026-12-02T18:30:00.000Z',
    minutesPerTopic: 60,
    sections: [
      {
        title: 'Linear Algebra',
        description: 'Vector spaces, matrices and decompositions.',
        topics: [
          'Vector spaces & subspaces',
          'Linear dependence & independence',
          'Matrices & determinants',
          'Eigenvalues & eigenvectors',
          'Projections & orthogonality',
          'Singular value decomposition',
        ],
        done: 6,
      },
      {
        title: 'Calculus & Optimization',
        description: 'Single-variable calculus for optimization.',
        topics: [
          'Limits, continuity & differentiability',
          'Taylor series',
          'Maxima & minima',
          'Single-variable optimization',
        ],
        done: 4,
      },
      {
        title: 'Probability & Statistics',
        description: 'Probability theory, distributions and inference.',
        topics: [
          'Counting & axioms of probability',
          "Conditional probability & Bayes' theorem",
          'Random variables',
          'Discrete distributions',
          'Continuous distributions',
          'Central limit theorem',
          'Confidence intervals',
          'Hypothesis testing',
        ],
        done: 2,
        inProgress: true,
      },
      {
        title: 'Programming, Data Structures & Algorithms',
        description: 'Python programming and core algorithms.',
        topics: [
          'Python programming',
          'Stacks, queues & linked lists',
          'Trees & hash tables',
          'Search algorithms',
          'Sorting algorithms',
          'Graph traversal',
        ],
      },
      {
        title: 'Database Management & Warehousing',
        description: 'Relational databases and data warehousing.',
        topics: [
          'ER model & relational algebra',
          'SQL',
          'Normalization',
          'Data transformation',
          'Data warehouse modelling',
        ],
      },
      {
        title: 'Machine Learning',
        description: 'Supervised and unsupervised learning.',
        topics: [
          'Regression',
          'Logistic regression & k-NN',
          'Naive Bayes & LDA',
          'SVM & decision trees',
          'Bias-variance & cross-validation',
          'Clustering',
          'PCA & dimensionality reduction',
        ],
      },
      {
        title: 'Artificial Intelligence',
        description: 'Search, logic and reasoning under uncertainty.',
        topics: [
          'Uninformed & informed search',
          'Adversarial search',
          'Logic & reasoning',
          'Reasoning under uncertainty',
        ],
      },
    ],
    resources: [
      {
        title: 'Seeing Theory',
        type: 'website',
        reference: 'https://seeing-theory.brown.edu/',
        description: 'Visual introduction to probability and statistics from Brown University.',
        topic: 'Random variables',
      },
      {
        title: 'scikit-learn User Guide',
        type: 'documentation',
        reference: 'https://scikit-learn.org/stable/user_guide.html',
        description: 'Reference for common machine learning algorithms.',
      },
      {
        title: 'The Python Tutorial',
        type: 'documentation',
        reference: 'https://docs.python.org/3/tutorial/',
        description: 'Official Python language tutorial.',
        topic: 'Python programming',
      },
    ],
  },
  {
    id: 'mern-stack',
    title: 'MERN Stack Development',
    description:
      'Build full-stack JavaScript applications with MongoDB, Express, React and Node.js.',
    category: 'web-development',
    instructor: 'Online course',
    tone: 'blue',
    icon: 'code',
    startDate: '2026-09-01',
    targetDate: '2027-02-28',
    createdAt: '2026-08-30T12:00:00.000Z',
    lastStudiedAt: '2026-12-03T08:45:00.000Z',
    minutesPerTopic: 60,
    sections: [
      {
        title: 'Web Foundations',
        description: 'HTML, CSS and the browser.',
        topics: [
          'HTML semantics',
          'CSS layout — Flexbox & Grid',
          'Responsive design',
          'JavaScript fundamentals',
          'DOM & events',
        ],
        done: 5,
      },
      {
        title: 'Modern JavaScript',
        description: 'Language features used across the stack.',
        topics: [
          'ES modules',
          'Promises & async/await',
          'Fetch API & JSON',
          'Array methods & destructuring',
          'Error handling',
        ],
        done: 5,
      },
      {
        title: 'Node.js & Express',
        description: 'Server-side JavaScript and REST APIs.',
        topics: [
          'Node.js runtime & npm',
          'Express routing',
          'Middleware',
          'REST API design',
          'Authentication with JWT',
          'Validation & error responses',
        ],
        done: 6,
      },
      {
        title: 'MongoDB',
        description: 'Document databases with Mongoose.',
        topics: [
          'Documents & collections',
          'CRUD operations',
          'Mongoose schemas & models',
          'Aggregation pipeline',
        ],
        done: 4,
      },
      {
        title: 'React Fundamentals',
        description: 'Components, state and effects.',
        topics: [
          'JSX & components',
          'Props & state',
          'Event handling',
          'Lists & keys',
          'Effects with useEffect',
          'Forms & controlled inputs',
        ],
        done: 1,
        inProgress: true,
      },
      {
        title: 'Full-Stack Integration',
        description: 'Connecting the pieces and shipping.',
        topics: [
          'Client-side routing',
          'Connecting React to an Express API',
          'State management with Context',
          'Deployment',
        ],
      },
    ],
    resources: [
      {
        title: 'React — Learn',
        type: 'documentation',
        reference: 'https://react.dev/learn',
        description: 'Official React documentation and tutorials.',
        topic: 'Props & state',
      },
      {
        title: 'MDN JavaScript Guide',
        type: 'documentation',
        reference: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
        description: 'Comprehensive JavaScript guide from MDN Web Docs.',
      },
      {
        title: 'Express Routing Guide',
        type: 'documentation',
        reference: 'https://expressjs.com/en/guide/routing.html',
        description: 'Route methods, paths and handlers.',
        topic: 'Express routing',
      },
      {
        title: 'MongoDB aggregation cheat sheet',
        type: 'pdf',
        reference: 'Saved locally — Study/MongoDB/aggregation.pdf',
        description: 'One-page summary of pipeline stages.',
        topic: 'Aggregation pipeline',
      },
    ],
  },
  {
    id: 'linear-algebra',
    title: 'Linear Algebra Essentials',
    description: 'A focused refresher on vectors, matrices, vector spaces and eigenvalues.',
    category: 'mathematics',
    instructor: 'Khan Academy',
    tone: 'purple',
    icon: 'sigma',
    startDate: '2026-09-15',
    targetDate: '2026-11-30',
    createdAt: '2026-09-14T07:45:00.000Z',
    lastStudiedAt: '2026-11-30T15:00:00.000Z',
    minutesPerTopic: 45,
    sections: [
      {
        title: 'Vectors & Matrices',
        description: 'Operations and linear systems.',
        topics: [
          'Vectors & vector operations',
          'Matrix operations',
          'Systems of linear equations',
          'Gaussian elimination',
        ],
        done: 4,
      },
      {
        title: 'Vector Spaces',
        description: 'Span, basis and transformations.',
        topics: ['Span & basis', 'Rank & nullity', 'Linear transformations', 'Change of basis'],
        done: 4,
      },
      {
        title: 'Eigen Theory',
        description: 'Determinants and diagonalization.',
        topics: [
          'Determinants',
          'Eigenvalues & eigenvectors',
          'Diagonalization',
          'Symmetric matrices',
        ],
        done: 4,
      },
    ],
    resources: [
      {
        title: 'Essence of Linear Algebra',
        type: 'video',
        reference: 'https://www.3blue1brown.com/topics/linear-algebra',
        description: 'Visual video series by 3Blue1Brown.',
      },
      {
        title: 'Khan Academy — Linear Algebra',
        type: 'website',
        reference: 'https://www.khanacademy.org/math/linear-algebra',
        description: 'Lessons and practice exercises.',
      },
    ],
  },
  {
    id: 'ml-foundations',
    title: 'Machine Learning Foundations',
    description:
      'An introduction to machine learning concepts, core models and the end-to-end workflow.',
    category: 'artificial-intelligence',
    instructor: null,
    tone: 'green',
    icon: 'brain',
    startDate: '2027-01-05',
    targetDate: '2027-04-30',
    createdAt: '2026-11-28T10:00:00.000Z',
    lastStudiedAt: null,
    minutesPerTopic: 60,
    sections: [
      {
        title: 'Getting Started',
        description: 'What machine learning is and how projects are run.',
        topics: ['What is machine learning?', 'Types of learning', 'The machine learning workflow'],
      },
      {
        title: 'Core Models',
        description: 'Foundational supervised learning models.',
        topics: [
          'Linear regression',
          'Logistic regression',
          'Decision trees',
          'Model evaluation metrics',
        ],
      },
      {
        title: 'Practice',
        description: 'Applying concepts to real data.',
        topics: ['Feature engineering', 'Overfitting & regularization', 'End-to-end mini project'],
      },
    ],
    resources: [
      {
        title: 'Machine Learning Crash Course',
        type: 'website',
        reference: 'https://developers.google.com/machine-learning/crash-course',
        description: 'Free introductory course from Google.',
      },
    ],
  },
  {
    id: 'c-programming',
    title: 'C Programming Refresher',
    description: 'A short refresher on C syntax, pointers and memory management.',
    category: 'programming',
    instructor: 'Self-paced',
    tone: 'blue',
    icon: 'terminal',
    startDate: '2026-08-10',
    targetDate: '2026-10-31',
    createdAt: '2026-08-09T09:30:00.000Z',
    lastStudiedAt: '2026-10-18T12:00:00.000Z',
    archived: true,
    minutesPerTopic: 45,
    sections: [
      {
        title: 'Basics',
        description: 'Syntax and program structure.',
        topics: ['Syntax & compilation', 'Data types', 'Control structures', 'Functions'],
        done: 4,
      },
      {
        title: 'Memory',
        description: 'Pointers and dynamic memory.',
        topics: [
          'Pointers',
          'Dynamic memory allocation',
          'Structures & unions',
          'File input & output',
        ],
        done: 2,
      },
    ],
    resources: [],
  },
];

const sampleActivitySeed: Array<Omit<LearningActivity, 'origin'>> = [
  {
    id: 'sample-act-01',
    courseId: 'btech-cs',
    type: 'topic-completed',
    description: 'Completed “CPU / Process scheduling”',
    occurredAt: '2026-12-04T11:40:00.000Z',
  },
  {
    id: 'sample-act-02',
    courseId: 'gate-cs',
    type: 'topic-completed',
    description: 'Completed “IPv4 & subnetting”',
    occurredAt: '2026-12-03T16:10:00.000Z',
  },
  {
    id: 'sample-act-03',
    courseId: 'mern-stack',
    type: 'resource-added',
    description: 'Added documentation “React — Learn”',
    occurredAt: '2026-12-03T08:45:00.000Z',
  },
  {
    id: 'sample-act-04',
    courseId: 'gate-da',
    type: 'topic-completed',
    description: "Completed “Conditional probability & Bayes' theorem”",
    occurredAt: '2026-12-02T18:30:00.000Z',
  },
  {
    id: 'sample-act-05',
    courseId: 'btech-cs',
    type: 'topic-completed',
    description: 'Completed “Deadlocks”',
    occurredAt: '2026-12-01T17:05:00.000Z',
  },
  {
    id: 'sample-act-06',
    courseId: 'linear-algebra',
    type: 'course-completed',
    description: 'Completed all 12 topics in “Linear Algebra Essentials”',
    occurredAt: '2026-11-30T15:00:00.000Z',
  },
  {
    id: 'sample-act-07',
    courseId: 'ml-foundations',
    type: 'section-added',
    description: 'Added section “Core Models” to “Machine Learning Foundations”',
    occurredAt: '2026-11-28T10:05:00.000Z',
  },
  {
    id: 'sample-act-08',
    courseId: 'ml-foundations',
    type: 'course-created',
    description: 'Created “Machine Learning Foundations”',
    occurredAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'sample-act-09',
    courseId: 'btech-cs',
    type: 'topic-reopened',
    description: 'Reopened “Deadlocks”',
    occurredAt: '2026-11-27T19:20:00.000Z',
  },
  {
    id: 'sample-act-10',
    courseId: 'c-programming',
    type: 'course-archived',
    description: 'Archived “C Programming Refresher”',
    occurredAt: '2026-11-22T13:00:00.000Z',
  },
];

function buildSampleState(): CoursesState {
  const courses: Course[] = [];
  const sections: CourseSection[] = [];
  const topics: Topic[] = [];
  const resources: LearningResource[] = [];

  for (const seed of seedCourses) {
    const courseTopics: Topic[] = [];
    let focusTopicId: Id | null = null;

    seed.sections.forEach((seedSection, sectionIndex) => {
      const sectionId = `${seed.id}-s${sectionIndex + 1}`;
      sections.push({
        id: sectionId,
        courseId: seed.id,
        title: seedSection.title,
        description: seedSection.description,
        order: sectionIndex,
        createdAt: seed.createdAt,
        updatedAt: seed.createdAt,
      });
      seedSection.topics.forEach((title, topicIndex) => {
        const done = seedSection.done ?? 0;
        const status =
          topicIndex < done
            ? 'completed'
            : seedSection.inProgress && topicIndex === done
              ? 'in-progress'
              : 'not-started';
        const id = `${sectionId}-t${topicIndex + 1}`;
        if (status === 'in-progress') focusTopicId = id;
        courseTopics.push({
          id,
          courseId: seed.id,
          sectionId,
          title,
          description: '',
          estimatedMinutes: seed.minutesPerTopic,
          status,
          order: topicIndex,
          completedAt: status === 'completed' ? (seed.lastStudiedAt ?? seed.createdAt) : null,
          createdAt: seed.createdAt,
          updatedAt: seed.lastStudiedAt ?? seed.createdAt,
        });
      });
    });

    const lastCompleted = [...courseTopics].reverse().find((topic) => topic.status === 'completed');
    const summary = summarizeTopics(courseTopics);
    courses.push({
      id: seed.id,
      title: seed.title,
      description: seed.description,
      category: seed.category,
      instructor: seed.instructor,
      tone: seed.tone,
      icon: seed.icon,
      startDate: seed.startDate,
      targetDate: seed.targetDate,
      status: seed.archived ? 'archived' : deriveStatusFromProgress(summary),
      lastStudiedAt: seed.lastStudiedAt,
      lastStudiedTopicId: seed.lastStudiedAt ? (focusTopicId ?? lastCompleted?.id ?? null) : null,
      createdAt: seed.createdAt,
      updatedAt: seed.lastStudiedAt ?? seed.createdAt,
    });
    topics.push(...courseTopics);

    seed.resources.forEach((resource, index) => {
      const topic = resource.topic
        ? courseTopics.find((item) => item.title === resource.topic)
        : undefined;
      resources.push({
        id: `${seed.id}-r${index + 1}`,
        courseId: seed.id,
        topicId: topic?.id ?? null,
        title: resource.title,
        type: resource.type,
        reference: resource.reference,
        description: resource.description,
        createdAt: seed.createdAt,
        updatedAt: seed.createdAt,
      });
    });
  }

  return {
    courses,
    sections,
    topics,
    resources,
    activities: sampleActivitySeed.map((entry) => ({ ...entry, origin: 'sample' })),
  };
}

/** Fresh copy of the illustrative sample state (safe to mutate via the reducer). */
export function createSampleState(): CoursesState {
  return buildSampleState();
}

/** Ids of the sample courses (used for static generation of detail pages). */
export const sampleCourseIds: readonly Id[] = seedCourses.map((course) => course.id);

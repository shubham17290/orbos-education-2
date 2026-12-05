import { createSampleState } from '@/features/courses';
import type { Assignment, Project, Task, WorkState } from '../types';
const at = '2026-12-04T09:00:00.000Z';
const meta = (id: string) => ({ id, createdAt: at, updatedAt: at, origin: 'sample' as const });
export function sampleWork(): WorkState {
  const courses = createSampleState();
  const course = courses.courses.find((c) => c.id === 'btech-cs')!;
  const topic = courses.topics.find((t) => t.courseId === course.id)!;
  const links = {
    courseId: course.id,
    subjectId: topic.sectionId,
    topicId: topic.id,
    examId: 'gate-cs-2027',
    syllabusTopicId: 'cs-os-t1',
  };
  const a: Assignment = {
    ...meta('os-report'),
    ...links,
    title: 'Operating Systems lab report',
    description:
      'Illustrative laboratory write-up. Replace this sample with your own academic work.',
    category: 'laboratory',
    startDate: '2026-12-01',
    dueDate: '2026-12-12',
    priority: 'high',
    estimatedMinutes: 180,
    status: 'in-progress',
    instructions:
      'Document the approach, observations and conclusions. No official assignment is supplied.',
  };
  const p: Project = {
    ...meta('study-companion'),
    ...links,
    title: 'Study companion mini project',
    description: 'Illustrative personal academic project.',
    category: 'university-mini',
    objectives: 'Build a small accessible study interface.\nWrite reproducible documentation.',
    startDate: '2026-12-01',
    dueDate: '2026-12-20',
    priority: 'medium',
    status: 'in-progress',
    technologyStack: 'TypeScript, React',
    repositoryUrl: '',
    documentationUrl: '',
  };
  const task = (
    id: string,
    title: string,
    ownerType: 'assignment' | 'project',
    ownerId: string,
    status: Task['status'],
    dueDate: string,
    parentTaskId: string | null = null,
  ): Task => ({
    ...meta(id),
    title,
    ownerType,
    ownerId,
    parentTaskId,
    description: 'Illustrative task',
    priority: 'medium',
    startDate: '2026-12-01',
    dueDate,
    estimatedMinutes: 60,
    actualMinutes: status === 'completed' ? 50 : null,
    status,
    completedAt: status === 'completed' ? at : null,
    notes: '',
    examId: null,
    syllabusTopicId: null,
    studySessionIds: [],
  });
  return {
    assignments: [
      a,
      {
        ...a,
        ...meta('dbms-analysis'),
        title: 'Database normalization exercise',
        category: 'theory',
        status: 'not-started',
        dueDate: '2026-12-03',
        examId: null,
        syllabusTopicId: null,
      },
    ],
    projects: [p],
    tasks: [
      task('lab-outline', 'Prepare report outline', 'assignment', a.id, 'completed', '2026-12-04'),
      task('lab-results', 'Write observations', 'assignment', a.id, 'in-progress', '2026-12-10'),
      task('project-design', 'Design the interface', 'project', p.id, 'completed', '2026-12-04'),
      task('project-build', 'Build the prototype', 'project', p.id, 'in-progress', '2026-12-15'),
      task(
        'project-tests',
        'Add keyboard checks',
        'project',
        p.id,
        'to-do',
        '2026-12-14',
        'project-build',
      ),
    ],
    resources: [],
    submissions: [],
    activities: [
      {
        id: 'sample-progress',
        ownerType: 'project',
        ownerId: p.id,
        at,
        message: 'Progress:50',
        origin: 'sample',
      },
    ],
  };
}
export const sampleAssignmentIds = ['os-report', 'dbms-analysis'];
export const sampleProjectIds = ['study-companion'];

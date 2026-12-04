import type { Result } from '@/types';
import {
  examinationSchema,
  mockTestSchema,
  pyqSchema,
  revisionSchema,
  syllabusNodeSchema,
} from '../schemas';
import { subjectOf } from '../lib/analytics';
import type {
  CommandMeta,
  EditableTable,
  ExamCommand,
  ExamRecord,
  ExamsState,
  SyllabusNode,
} from '../types';

const schemas = {
  examinations: examinationSchema,
  nodes: syllabusNodeSchema,
  pyqs: pyqSchema,
  mocks: mockTestSchema,
  revisions: revisionSchema,
};
const failure = (
  message: string,
  code: 'VALIDATION' | 'NOT_FOUND' | 'CONFLICT' = 'VALIDATION',
): Result<ExamsState> => ({ ok: false, error: { code, message } });
export function descendantIds(nodes: SyllabusNode[], id: string) {
  const removed = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of nodes)
      if (node.parentId && removed.has(node.parentId) && !removed.has(node.id)) {
        removed.add(node.id);
        changed = true;
      }
  }
  return removed;
}
function ordered(nodes: SyllabusNode[]) {
  const groups = new Map<string, SyllabusNode[]>();
  for (const node of nodes) {
    const key = `${node.examId}:${node.parentId ?? 'root'}`;
    groups.set(key, [...(groups.get(key) ?? []), node]);
  }
  return [...groups.values()].flatMap((group) =>
    group
      .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
      .map((node, order) => ({ ...node, order })),
  );
}
export function applyExamCommand(
  state: ExamsState,
  command: ExamCommand,
  meta: CommandMeta,
): Result<ExamsState> {
  let next: ExamsState;
  let examId: string;
  let message: string;
  if (command.type === 'move') {
    const node = state.nodes.find((n) => n.id === command.id);
    if (!node) return failure('This syllabus item no longer exists.', 'NOT_FOUND');
    if (state.examinations.find((e) => e.id === node.examId)?.status === 'archived')
      return failure('Restore the examination before changing its syllabus.', 'CONFLICT');
    const siblings = state.nodes
      .filter((n) => n.examId === node.examId && n.parentId === node.parentId)
      .sort((a, b) => a.order - b.order);
    const index = siblings.findIndex((n) => n.id === node.id);
    const other = siblings[index + command.direction];
    if (!other) return { ok: true, data: state };
    next = {
      ...state,
      nodes: state.nodes.map((n) =>
        n.id === node.id
          ? { ...n, order: other.order, updatedAt: meta.now }
          : n.id === other.id
            ? { ...n, order: node.order, updatedAt: meta.now }
            : n,
      ),
    };
    examId = node.examId;
    message = `Reordered ${node.title}`;
  } else if (command.type === 'delete') {
    const record = state[command.table].find((r) => r.id === command.id);
    if (!record) return failure('This record no longer exists.', 'NOT_FOUND');
    examId = 'examId' in record ? record.examId : record.id;
    if (
      command.table !== 'examinations' &&
      state.examinations.find((e) => e.id === examId)?.status === 'archived'
    )
      return failure('Restore the examination before changing its records.', 'CONFLICT');
    if (command.table === 'examinations')
      next = {
        examinations: state.examinations.filter((e) => e.id !== examId),
        nodes: state.nodes.filter((n) => n.examId !== examId),
        pyqs: state.pyqs.filter((p) => p.examId !== examId),
        mocks: state.mocks.filter((m) => m.examId !== examId),
        revisions: state.revisions.filter((r) => r.examId !== examId),
        activities: state.activities.filter((a) => a.examId !== examId),
      };
    else if (command.table === 'nodes') {
      const removed = descendantIds(state.nodes, record.id);
      next = {
        ...state,
        nodes: ordered(state.nodes.filter((n) => !removed.has(n.id))),
        pyqs: state.pyqs.filter((p) => !removed.has(p.subjectId) && !removed.has(p.topicId)),
        revisions: state.revisions.filter(
          (r) => !removed.has(r.subjectId) && !removed.has(r.topicId),
        ),
      };
    } else next = without(state, command.table, record.id);
    message = `Deleted ${'title' in record ? record.title : 'name' in record ? record.name : command.table === 'pyqs' ? 'practice record' : 'revision record'}`;
  } else {
    const parsed = schemas[command.table].safeParse(command.record);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues)
        (fieldErrors[issue.path.join('.') || 'form'] ??= []).push(issue.message);
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'Please correct the highlighted fields.',
          fieldErrors,
        },
      };
    }
    const record = parsed.data;
    examId = 'examId' in record ? record.examId : record.id;
    const exam = state.examinations.find((e) => e.id === examId);
    if (command.table !== 'examinations' && !exam)
      return failure('Choose an existing examination.');
    if (command.table !== 'examinations' && exam?.status === 'archived')
      return failure('Restore the examination before changing its records.', 'CONFLICT');
    const existing = state[command.table].find((r) => r.id === record.id);
    if (existing && 'examId' in existing && 'examId' in record && existing.examId !== record.examId)
      return failure('A record cannot be moved to another examination.');
    if (command.table === 'nodes') {
      const node = record as SyllabusNode;
      if (
        existing &&
        'kind' in existing &&
        (existing.kind !== node.kind || existing.parentId !== node.parentId)
      )
        return failure('Syllabus item type and parent cannot be changed after creation.');
      const parent = state.nodes.find((n) => n.id === node.parentId);
      const expected = { subject: null, unit: 'subject', topic: 'unit', subtopic: 'topic' }[
        node.kind
      ];
      if (
        expected === null
          ? node.parentId !== null
          : !parent || parent.kind !== expected || parent.examId !== node.examId
      )
        return failure(
          'The syllabus parent must be in the same examination and correct hierarchy level.',
        );
    }
    if (command.table === 'pyqs' || command.table === 'revisions') {
      const practice = record as ExamsState['pyqs'][number] | ExamsState['revisions'][number];
      const topic = state.nodes.find((n) => n.id === practice.topicId);
      const subject = state.nodes.find((n) => n.id === practice.subjectId);
      if (
        !topic ||
        topic.kind !== 'topic' ||
        topic.examId !== examId ||
        subject?.kind !== 'subject' ||
        subject.examId !== examId ||
        subjectOf(state.nodes, topic.id)?.id !== subject.id
      )
        return failure('Choose a topic belonging to the selected subject and examination.');
    }
    next = upsert(state, command.table, record as ExamRecord);
    if (command.table === 'nodes') next = { ...next, nodes: ordered(next.nodes) };
    message = `${existing ? 'Updated' : 'Added'} ${'title' in record ? record.title : 'name' in record ? record.name : command.table === 'pyqs' ? 'PYQ practice' : 'revision'}`;
  }
  if (!next.examinations.some((e) => e.id === examId)) return { ok: true, data: next };
  return {
    ok: true,
    data: {
      ...next,
      activities: [
        { id: meta.eventId, examId, message, occurredAt: meta.now, origin: 'session' as const },
        ...next.activities,
      ].slice(0, 300),
    },
  };
}
function upsert(state: ExamsState, table: EditableTable, record: ExamRecord): ExamsState {
  const records = state[table] as ExamRecord[];
  const exists = records.some((r) => r.id === record.id);
  return {
    ...state,
    [table]: exists ? records.map((r) => (r.id === record.id ? record : r)) : [...records, record],
  };
}
function without(state: ExamsState, table: EditableTable, id: string): ExamsState {
  return { ...state, [table]: state[table].filter((r) => r.id !== id) };
}
export function examsReducer(_state: ExamsState, next: ExamsState) {
  return next;
}

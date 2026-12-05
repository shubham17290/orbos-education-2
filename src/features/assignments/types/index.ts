import type { z } from 'zod';
import type {
  assignmentSchema,
  projectSchema,
  taskSchema,
  submissionSchema,
  resourceSchema,
} from '../schemas';
export type Assignment = z.infer<typeof assignmentSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Task = z.infer<typeof taskSchema>;
/** Subtasks share the task collection and point to a task of the same owner. */
export type Subtask = Task & { parentTaskId: string };
export type Submission = z.infer<typeof submissionSchema>;
export type ResourceReference = z.infer<typeof resourceSchema>;
export type OwnerType = 'assignment' | 'project';
export type Work = Assignment | Project;
export interface WorkActivity {
  id: string;
  message: string;
  ownerType: OwnerType;
  ownerId: string;
  at: string;
  origin: 'sample' | 'session';
}
export interface WorkState {
  assignments: Assignment[];
  projects: Project[];
  tasks: Task[];
  submissions: Submission[];
  resources: ResourceReference[];
  activities: WorkActivity[];
}
export type Table = Exclude<keyof WorkState, 'activities'>;
export type Command =
  | { [K in Table]: { type: 'save'; table: K; record: WorkState[K][number] } }[Table]
  | { type: 'delete'; table: Table; id: string }
  | { type: 'duplicate'; id: string; newId: string };

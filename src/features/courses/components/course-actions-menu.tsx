'use client';

import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Archive, ArchiveRestore, Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { pluralize } from '../lib/format';
import { getCourseProgress } from '../lib/progress';
import { useCourses } from '../state/courses-context';
import type { Course } from '../types';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

/** Defer opening a dialog until the menu has closed and returned focus. */
export const afterMenuClose = (callback: () => void) => window.setTimeout(callback, 0);

interface CourseActionsMenuProps {
  course: Course;
  /** Hide "View course" when already on the course page. */
  showView?: boolean;
  onDeleted?: () => void;
  triggerClassName?: string;
}

export function CourseActionsMenu({
  course,
  showView = true,
  onDeleted,
  triggerClassName = 'icon-button course-more',
}: CourseActionsMenuProps) {
  const { state, openCourseForm, archiveCourse, restoreCourse, deleteCourse } = useCourses();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const progress = getCourseProgress(state, course.id);
  const archived = course.status === 'archived';

  return (
    <>
      <Dropdown.Root>
        <Dropdown.Trigger asChild>
          <button type="button" className={triggerClassName} aria-label={`Manage ${course.title}`}>
            <MoreHorizontal size={18} />
          </button>
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content className="dropdown" align="end" sideOffset={5}>
            {showView && (
              <Dropdown.Item asChild className="dropdown-item">
                <Link href={`/courses/${course.id}`}>
                  <Eye size={15} aria-hidden="true" />
                  View course
                </Link>
              </Dropdown.Item>
            )}
            <Dropdown.Item
              className="dropdown-item"
              onSelect={() => afterMenuClose(() => openCourseForm({ courseId: course.id }))}
            >
              <Pencil size={15} aria-hidden="true" />
              Edit course
            </Dropdown.Item>
            <Dropdown.Item
              className="dropdown-item"
              onSelect={() => (archived ? restoreCourse(course.id) : archiveCourse(course.id))}
            >
              {archived ? (
                <ArchiveRestore size={15} aria-hidden="true" />
              ) : (
                <Archive size={15} aria-hidden="true" />
              )}
              {archived ? 'Restore course' : 'Archive course'}
            </Dropdown.Item>
            <Dropdown.Separator className="dropdown-separator" />
            <Dropdown.Item
              className="dropdown-item cm-danger-item"
              onSelect={() => afterMenuClose(() => setConfirmOpen(true))}
            >
              <Trash2 size={15} aria-hidden="true" />
              Delete course
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete “${course.title}”?`}
        description={`This removes the course with its ${pluralize(progress.totalSections, 'section')}, ${pluralize(progress.totalTopics, 'topic')}, resources and activity from this session. This cannot be undone.`}
        confirmLabel="Delete course"
        onConfirm={() => {
          deleteCourse(course.id);
          onDeleted?.();
        }}
      />
    </>
  );
}

import type { CourseWithProgress } from '../lib/progress';
import { CourseCard } from './course-card';

export function CourseGrid({ items }: { items: CourseWithProgress[] }) {
  return (
    <ul className="cm-course-grid" aria-label="Courses">
      {items.map((item) => (
        <li key={item.course.id}>
          <CourseCard item={item} />
        </li>
      ))}
    </ul>
  );
}

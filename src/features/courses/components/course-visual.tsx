import {
  BookOpen,
  Brain,
  Code2,
  Cpu,
  Database,
  Globe,
  Sigma,
  SquareTerminal,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CourseIcon, CourseTone } from '../types';

export const COURSE_ICON_COMPONENTS: Record<CourseIcon, LucideIcon> = {
  cpu: Cpu,
  code: Code2,
  terminal: SquareTerminal,
  database: Database,
  sigma: Sigma,
  brain: Brain,
  globe: Globe,
  trophy: Trophy,
  book: BookOpen,
};

/** Decorative course visual (tone + icon preset). */
export function CourseVisual({
  tone,
  icon,
  size = 'md',
  className,
}: {
  tone: CourseTone;
  icon: CourseIcon;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const Icon = COURSE_ICON_COMPONENTS[icon];
  const pixels = size === 'lg' ? 26 : size === 'sm' ? 16 : 21;
  return (
    <span
      className={cn('course-icon cm-visual', `cm-visual-${size}`, tone, className)}
      aria-hidden="true"
    >
      <Icon size={pixels} strokeWidth={1.7} />
    </span>
  );
}

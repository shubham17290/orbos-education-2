import { getDomain } from '../config/modules';
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  group: 'workspace' | 'tools';
}
export const navigation: NavigationItem[] = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard, group: 'workspace' },
  { label: 'My Courses', path: getDomain('courses').href, icon: BookOpen, group: 'workspace' },
  {
    label: 'Study Planner',
    path: getDomain('planner').href,
    icon: CalendarDays,
    group: 'workspace',
  },
  { label: 'Examinations', path: getDomain('exams').href, icon: GraduationCap, group: 'workspace' },
  {
    label: 'Assignments',
    path: getDomain('assignments').href,
    icon: ClipboardList,
    group: 'workspace',
  },
  { label: 'AI Study Assistant', path: '/assistant', icon: Sparkles, group: 'tools' },
  { label: 'Settings', path: '/settings', icon: Settings, group: 'tools' },
];
export type Tone = 'green' | 'purple' | 'orange' | 'blue';
export interface Course {
  id: string;
  name: string;
  category: string;
  initials: string;
  completed: number;
  total: number;
  tone: Tone;
  lastTopic: string;
}
export const courses: Course[] = [
  {
    id: 'btech-cs',
    name: 'B.Tech Computer Science',
    category: 'UNDERGRADUATE',
    initials: 'CS',
    completed: 24,
    total: 40,
    tone: 'green',
    lastTopic: 'Operating Systems',
  },
  {
    id: 'gate-cs',
    name: 'GATE CS Preparation',
    category: 'EXAM PREPARATION',
    initials: 'CS',
    completed: 18,
    total: 50,
    tone: 'purple',
    lastTopic: 'Computer Networks',
  },
  {
    id: 'gate-da',
    name: 'GATE DA Preparation',
    category: 'EXAM PREPARATION',
    initials: 'DA',
    completed: 12,
    total: 40,
    tone: 'orange',
    lastTopic: 'Probability & Statistics',
  },
  {
    id: 'mern-stack',
    name: 'MERN Stack Development',
    category: 'SKILL DEVELOPMENT',
    initials: '</>',
    completed: 21,
    total: 30,
    tone: 'blue',
    lastTopic: 'React Fundamentals',
  },
];
export const completion = (completed: number, total: number): number =>
  total > 0 ? Math.round((completed / total) * 100) : 0;
export const studyWeek = [
  { day: 'Mon', hours: 2.5 },
  { day: 'Tue', hours: 3.5 },
  { day: 'Wed', hours: 2 },
  { day: 'Thu', hours: 4 },
  { day: 'Fri', hours: 3 },
  { day: 'Sat', hours: 2.5 },
  { day: 'Sun', hours: 1 },
];
export const weeklyTotal = studyWeek.reduce((total, day) => total + day.hours, 0);
export const overallProgress = Math.round(
  courses.reduce((sum, course) => sum + completion(course.completed, course.total), 0) /
    courses.length,
);
export const activities = [
  {
    id: 'os',
    title: 'Operating Systems',
    course: 'B.Tech Computer Science',
    day: '07',
    month: 'DEC',
    date: 'Dec 7',
    time: '09:00 – 10:30 AM',
    type: 'Study session',
    status: 'Planned',
    tone: 'green' as Tone,
  },
  {
    id: 'dbms',
    title: 'DBMS assignment',
    course: 'B.Tech Computer Science',
    day: '08',
    month: 'DEC',
    date: 'Dec 8',
    time: '11:59 PM',
    type: 'Assignment',
    status: 'Due soon',
    tone: 'orange' as Tone,
  },
  {
    id: 'math',
    title: 'Engineering Mathematics',
    course: 'GATE CS Preparation',
    day: '09',
    month: 'DEC',
    date: 'Dec 9',
    time: '04:00 – 05:00 PM',
    type: 'Revision',
    status: 'Planned',
    tone: 'purple' as Tone,
  },
  {
    id: 'code',
    title: 'Programming practice',
    course: 'MERN Stack Development',
    day: '10',
    month: 'DEC',
    date: 'Dec 10',
    time: '10:00 – 11:00 AM',
    type: 'Practice',
    status: 'Planned',
    tone: 'blue' as Tone,
  },
];
export const recentActivity = [
  {
    id: 1,
    title: 'One more topic, one step forward',
    detail: 'Process Scheduling · marked completed',
    time: '20 min ago',
    icon: 'check',
    tone: 'green' as Tone,
  },
  {
    id: 2,
    title: 'A focused session, well spent',
    detail: 'Engineering Mathematics · 1.5 hours',
    time: '1 hour ago',
    icon: 'clock',
    tone: 'purple' as Tone,
  },
  {
    id: 3,
    title: 'Your learning is moving along',
    detail: 'MERN Stack Development · progress updated',
    time: '2 hours ago',
    icon: 'book',
    tone: 'blue' as Tone,
  },
  {
    id: 4,
    title: 'A new task on your radar',
    detail: 'DBMS assignment · created',
    time: '3 hours ago',
    icon: 'assignment',
    tone: 'orange' as Tone,
  },
];
export const academicProgress = [
  { label: 'Learning & Courses', value: overallProgress, tone: 'green' as Tone },
  { label: 'Academic Planning', value: 68, tone: 'blue' as Tone },
  { label: 'Examination Preparation', value: 33, tone: 'purple' as Tone },
  { label: 'Assignments & Projects', value: 75, tone: 'orange' as Tone },
];
export const demoProfile = { name: 'Alex Morgan', initials: 'AM', role: 'Student workspace' };
export const demoPeriod = 'Dec 7–13, 2026';

import { describe, expect, it } from 'vitest';
import {
  academicProgress,
  activities,
  completion,
  courses,
  navigation,
  overallProgress,
  recentActivity,
  studyWeek,
  weeklyTotal,
} from '../src/data/dashboard';

describe('illustrative dashboard data', () => {
  it('calculates course completion, including an empty course', () => {
    expect(completion(24, 40)).toBe(60);
    expect(completion(0, 0)).toBe(0);
    expect(completion(1, 3)).toBe(33);
  });
  it('keeps all course topic counts valid', () => {
    expect(courses).toHaveLength(4);
    for (const course of courses) {
      expect(course.completed).toBeGreaterThanOrEqual(0);
      expect(course.completed).toBeLessThanOrEqual(course.total);
      expect(course.total).toBeGreaterThan(0);
    }
    expect(new Set(courses.map((course) => course.id)).size).toBe(courses.length);
  });
  it('derives the displayed weekly hours and overall course progress', () => {
    expect(studyWeek).toHaveLength(7);
    expect(weeklyTotal).toBe(18.5);
    expect(overallProgress).toBe(49);
  });
  it('uses distinct prepared navigation routes', () => {
    expect(navigation).toHaveLength(7);
    expect(new Set(navigation.map((item) => item.path)).size).toBe(7);
    expect(navigation.every((item) => item.path.startsWith('/'))).toBe(true);
  });
  it('keeps academic progress in bounds and sample events identifiable', () => {
    for (const item of academicProgress) expect(item.value).toBeGreaterThanOrEqual(0);
    for (const item of academicProgress) expect(item.value).toBeLessThanOrEqual(100);
    expect(activities).toHaveLength(4);
    expect(recentActivity).toHaveLength(4);
    expect(new Set(activities.map((item) => item.id)).size).toBe(4);
  });
});

import { describe, expect, it } from 'vitest';
import { createSampleState } from '../data/sample-data';
import {
  calculatePercent,
  deriveStatusFromProgress,
  getCourseProgress,
  getLibraryStats,
  getNextRecommendedTopic,
  getSectionProgress,
  summarizeTopics,
} from '../lib/progress';
import type { CoursesState } from '../types';

const empty: CoursesState = {
  courses: [],
  sections: [],
  topics: [],
  resources: [],
  activities: [],
};

describe('calculatePercent', () => {
  it('applies completed ÷ total × 100 and rounds to a whole number', () => {
    expect(calculatePercent(24, 40)).toBe(60);
    expect(calculatePercent(1, 3)).toBe(33);
    expect(calculatePercent(2, 3)).toBe(67);
    expect(calculatePercent(12, 12)).toBe(100);
  });
  it('returns 0 instead of NaN when there are no topics', () => {
    expect(calculatePercent(0, 0)).toBe(0);
  });
  it('clamps impossible inputs into 0–100', () => {
    expect(calculatePercent(5, 4)).toBe(100);
    expect(calculatePercent(-1, 4)).toBe(0);
  });
});

describe('summarizeTopics', () => {
  it('counts each status and flags empty collections', () => {
    expect(summarizeTopics([])).toEqual({
      totalTopics: 0,
      completedTopics: 0,
      inProgressTopics: 0,
      pendingTopics: 0,
      percent: 0,
      hasTopics: false,
    });
    const summary = summarizeTopics([
      { status: 'completed' },
      { status: 'in-progress' },
      { status: 'not-started' },
      { status: 'completed' },
    ]);
    expect(summary).toMatchObject({
      completedTopics: 2,
      inProgressTopics: 1,
      pendingTopics: 1,
      percent: 50,
    });
  });
});

describe('course and section progress', () => {
  const state = createSampleState();

  it('derives course progress from its topics', () => {
    const progress = getCourseProgress(state, 'btech-cs');
    expect(progress).toMatchObject({
      totalTopics: 40,
      completedTopics: 24,
      percent: 60,
      totalSections: 7,
    });
    expect(progress.sections.map((section) => section.section.order)).toEqual([
      0, 1, 2, 3, 4, 5, 6,
    ]);
  });

  it('derives section progress with the same formula', () => {
    const os = state.sections.find(
      (item) => item.courseId === 'btech-cs' && item.title === 'Operating Systems',
    )!;
    const section = getSectionProgress(state, os);
    expect(section).toMatchObject({ completedTopics: 4, totalTopics: 7, percent: 57 });
    expect(section.topics.map((topic) => topic.order)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('handles a course with no sections or topics safely', () => {
    const progress = getCourseProgress(empty, 'missing');
    expect(progress).toMatchObject({
      totalSections: 0,
      totalTopics: 0,
      percent: 0,
      hasTopics: false,
    });
  });

  it('counts completed sections but ignores sections without topics', () => {
    const progress = getCourseProgress(state, 'linear-algebra');
    expect(progress.completedSections).toBe(progress.totalSections);
  });
});

describe('library statistics', () => {
  it('excludes archived courses from totals and overall progress', () => {
    const stats = getLibraryStats(createSampleState());
    expect(stats).toMatchObject({
      totalCourses: 6,
      activeCourses: 4,
      completedCourses: 1,
      notStartedCourses: 1,
      archivedCourses: 1,
      completedTopics: 87,
      totalTopics: 182,
      percent: 48,
    });
  });
  it('reports zeros for an empty library', () => {
    expect(getLibraryStats(empty)).toMatchObject({ totalCourses: 0, percent: 0, hasTopics: false });
  });
});

describe('next recommended topic and derived status', () => {
  it('prefers the first in-progress topic, then the first not-started topic', () => {
    const state = createSampleState();
    const next = getNextRecommendedTopic(state, 'btech-cs');
    expect(next?.topic.status).toBe('in-progress');
    expect(getNextRecommendedTopic(state, 'ml-foundations')?.topic.status).toBe('not-started');
  });
  it('returns null when every topic is complete or there are none', () => {
    const state = createSampleState();
    expect(getNextRecommendedTopic(state, 'linear-algebra')).toBeNull();
    expect(getNextRecommendedTopic(empty, 'missing')).toBeNull();
  });
  it('maps progress to a lifecycle status', () => {
    expect(deriveStatusFromProgress(summarizeTopics([]))).toBe('not-started');
    expect(deriveStatusFromProgress(summarizeTopics([{ status: 'in-progress' }]))).toBe(
      'in-progress',
    );
    expect(deriveStatusFromProgress(summarizeTopics([{ status: 'completed' }]))).toBe('completed');
  });
});

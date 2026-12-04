import { describe, expect, it } from 'vitest';
import { createSampleState } from '../data/sample-data';
import { countByCategory, DEFAULT_FILTERS, filterCourses, hasActiveFilters } from '../lib/filters';

const { courses } = createSampleState();
const ids = (filters: Partial<typeof DEFAULT_FILTERS>) =>
  filterCourses(courses, { ...DEFAULT_FILTERS, ...filters }).map((course) => course.id);

describe('course filters', () => {
  it('hides archived courses by default', () => {
    expect(ids({})).toHaveLength(6);
    expect(ids({})).not.toContain('c-programming');
    expect(ids({ status: 'archived' })).toEqual(['c-programming']);
  });
  it('filters by status and category', () => {
    expect(ids({ status: 'completed' })).toEqual(['linear-algebra']);
    expect(ids({ status: 'not-started' })).toEqual(['ml-foundations']);
    expect(ids({ category: 'competitive-examinations' }).sort()).toEqual(['gate-cs', 'gate-da']);
  });
  it('searches title, description and instructor case-insensitively', () => {
    expect(ids({ query: 'GATE' }).sort()).toEqual(['gate-cs', 'gate-da']);
    expect(ids({ query: '  mern ' })).toEqual(['mern-stack']);
    expect(ids({ query: 'nothing matches this' })).toEqual([]);
  });
  it('combines filters', () => {
    expect(ids({ query: 'gate', category: 'computer-science' })).toEqual([]);
  });
  it('counts categories for non-archived courses', () => {
    const counts = countByCategory(courses, DEFAULT_FILTERS);
    expect(counts.all).toBe(6);
    expect(counts['competitive-examinations']).toBe(2);
    expect(counts.programming).toBe(0);
  });
  it('category counts follow the active search and status', () => {
    const counts = countByCategory(courses, { ...DEFAULT_FILTERS, status: 'archived' });
    expect(counts.all).toBe(1);
    expect(counts.programming).toBe(1);
    expect(countByCategory(courses, { ...DEFAULT_FILTERS, query: 'gate' }).all).toBe(2);
  });
  it('detects active filters', () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, query: 'x' })).toBe(true);
  });
});

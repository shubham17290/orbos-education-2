'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  ArrowRight,
  CalendarDays,
  GraduationCap,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ProgressBar } from '@/components/ui/primitives';
import { useExaminations } from '../state/exams-provider';
import { CATEGORIES, EXAM_STATUSES } from '../schemas';
import { daysUntil, syllabusProgress } from '../lib/analytics';
import type { Examination } from '../types';
import { categoryLabels, humanize, RecordEditor, type EditorRequest } from './record-editor';
import { AddButton, Blank, dateText, Metrics, SessionNote, Status, useToday } from './shared';

export function ExaminationOverview() {
  const { state, commit } = useExaminations();
  const router = useRouter();
  const today = useToday();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('active');
  const [editor, setEditor] = useState<EditorRequest | null>(null);
  const [deleting, setDeleting] = useState<Examination | null>(null);
  const [error, setError] = useState('');
  const exams = state.examinations.filter(
    (exam) =>
      (category === 'all' || exam.category === category) &&
      (status === 'all' ||
        (status === 'active' && exam.status !== 'archived') ||
        exam.status === status) &&
      `${exam.name} ${exam.organization}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const active = state.examinations.filter((e) => e.status !== 'archived');
  function archive(exam: Examination) {
    const result = commit({
      type: 'save',
      table: 'examinations',
      record: {
        ...exam,
        status: exam.status === 'archived' ? 'not-started' : 'archived',
        updatedAt: new Date().toISOString(),
      },
    });
    if (!result.ok) setError(result.error.message);
  }
  return (
    <div className="em-page">
      <header className="em-page-heading">
        <div>
          <span className="eyebrow">PREPARE WITH PURPOSE</span>
          <h1>Examination preparation</h1>
          <p>A clearer syllabus. More intentional practice. Your next milestone, in focus.</p>
        </div>
        <AddButton onClick={() => setEditor({ table: 'examinations' })}>Add Examination</AddButton>
      </header>
      <SessionNote />
      <Metrics
        items={[
          {
            label: 'Total Examinations',
            value: state.examinations.length,
            note: 'Including archived workspaces',
          },
          {
            label: 'Active Preparations',
            value: active.filter((e) => ['preparing', 'revision'].includes(e.status)).length,
            note: 'Preparing or revising',
          },
          {
            label: 'Upcoming Examinations',
            value: today
              ? active.filter((e) => e.status !== 'completed' && e.examDate && e.examDate >= today)
                  .length
              : '—',
            note: 'With a future target date',
          },
          {
            label: 'Completed Examinations',
            value: active.filter((e) => e.status === 'completed').length,
            note: 'Marked completed by you',
          },
        ]}
      />
      <section className="em-library">
        <div className="em-library-heading">
          <div>
            <h2>Your preparation spaces</h2>
            <p>Build a plan around the way your examination works.</p>
          </div>
          <div className="em-search">
            <Search size={16} />
            <input
              aria-label="Search examinations"
              placeholder="Search examinations..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="em-category-filters" role="group" aria-label="Examination categories">
          <button aria-pressed={category === 'all'} onClick={() => setCategory('all')}>
            All categories <span>{state.examinations.length}</span>
          </button>
          {CATEGORIES.map((key) => (
            <button key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>
              {categoryLabels[key]}{' '}
              <span>{state.examinations.filter((e) => e.category === key).length}</span>
            </button>
          ))}
        </div>
        <div className="em-filter-row">
          <p role="status">
            {exams.length} examination{exams.length === 1 ? '' : 's'} in view
          </p>
          <label>
            <SlidersHorizontal size={13} /> Preparation status{' '}
            <select
              aria-label="Filter examination status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="active">Not archived</option>
              <option value="all">All statuses</option>
              {EXAM_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {error && (
          <p className="cm-error" role="alert">
            {error}
          </p>
        )}
        {exams.length ? (
          <div className="em-exam-grid">
            {exams.map((exam, index) => {
              const progress = syllabusProgress(state, exam.id);
              const mocks = state.mocks.filter((m) => m.examId === exam.id).length;
              const remaining = exam.examDate && today ? daysUntil(exam.examDate, today) : null;
              return (
                <article key={exam.id} className="em-exam-card">
                  <div className="em-exam-card-top">
                    <div className={`em-exam-icon ${index % 2 ? 'purple' : 'green'}`}>
                      <GraduationCap size={24} />
                    </div>
                    <Dropdown.Root>
                      <Dropdown.Trigger asChild>
                        <button className="icon-button" aria-label={`Manage ${exam.name}`}>
                          <MoreHorizontal size={19} />
                        </button>
                      </Dropdown.Trigger>
                      <Dropdown.Portal>
                        <Dropdown.Content className="dropdown" align="end">
                          <Dropdown.Item
                            className="dropdown-item"
                            onSelect={() => router.push(`/examinations/${exam.id}`)}
                          >
                            View examination
                          </Dropdown.Item>
                          <Dropdown.Item
                            className="dropdown-item"
                            onSelect={() => setEditor({ table: 'examinations', id: exam.id })}
                          >
                            Edit examination
                          </Dropdown.Item>
                          <Dropdown.Item className="dropdown-item" onSelect={() => archive(exam)}>
                            {exam.status === 'archived'
                              ? 'Restore examination'
                              : 'Archive examination'}
                          </Dropdown.Item>
                          <Dropdown.Item
                            className="dropdown-item"
                            onSelect={() => setDeleting(exam)}
                          >
                            Delete examination
                          </Dropdown.Item>
                        </Dropdown.Content>
                      </Dropdown.Portal>
                    </Dropdown.Root>
                  </div>
                  <div className="em-card-kicker">
                    {categoryLabels[exam.category]}
                    <span>{exam.origin === 'sample' ? 'Sample' : 'This session'}</span>
                  </div>
                  <h3>
                    <Link href={`/examinations/${exam.id}`}>{exam.name}</Link>
                  </h3>
                  <p className="em-card-org">{exam.organization || 'Organization not specified'}</p>
                  <Status value={exam.status} />
                  <div className="em-exam-date">
                    <CalendarDays size={14} />
                    <span>{dateText(exam.examDate)}</span>
                    {remaining !== null && (
                      <strong>
                        {remaining < 0
                          ? 'Date passed'
                          : remaining === 0
                            ? 'Today'
                            : `${remaining} days left`}
                      </strong>
                    )}
                  </div>
                  <div className="em-progress-label">
                    <span>Syllabus completion</span>
                    <strong>{progress.percentage}%</strong>
                  </div>
                  <ProgressBar
                    value={progress.percentage}
                    label={`${exam.name} syllabus completion`}
                  />
                  <p className="em-progress-caption">
                    {progress.completed} of {progress.total} topics completed · preparation follows
                    syllabus coverage
                  </p>
                  <div className="em-exam-card-footer">
                    <span>
                      <Trophy size={13} />
                      {mocks} mock{mocks === 1 ? '' : 's'} recorded
                    </span>
                    <Link href={`/examinations/${exam.id}`}>
                      Open workspace
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Blank
            title={
              state.examinations.length
                ? 'No examinations match'
                : 'Your next milestone starts here'
            }
            description={
              state.examinations.length
                ? 'Try another category, status, or search.'
                : 'Add an examination, then organize its syllabus and preparation.'
            }
            action={
              <button
                className="button secondary"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setStatus('active');
                }}
              >
                Clear filters
              </button>
            }
          />
        )}
      </section>
      <div className="em-footer-note">
        <GraduationCap size={17} />
        <p>
          <strong>Progress, not pressure.</strong> Preparation progress reflects completed syllabus
          topics. Practice, mocks, and revision are tracked separately—there’s no invented weighted
          readiness score.
        </p>
      </div>
      <RecordEditor
        request={editor}
        onClose={() => setEditor(null)}
        onSaved={(id) => {
          if (!editor?.id) router.push(`/examinations/${id}`);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete examination?"
        description={`“${deleting?.name ?? ''}” and its syllabus, practice, mock tests, and revisions will be removed from this session. This cannot be undone.`}
        confirmLabel="Delete examination"
        onConfirm={() => {
          if (deleting) {
            const result = commit({ type: 'delete', table: 'examinations', id: deleting.id });
            if (!result.ok) setError(result.error.message);
          }
        }}
      />
    </div>
  );
}

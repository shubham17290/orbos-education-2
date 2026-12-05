'use client';
import { useState } from 'react';
import { useCourses } from '@/features/courses';
import { useWork } from '../state/provider';
import { safeUrl, RESOURCE_TYPES } from '../schemas';
import { label } from '../lib/derived';
import type { OwnerType } from '../types';
import { useWorkActions } from './actions';
import { Add, Blank, Heading } from './shared';
export function ResourceManager({
  ownerType,
  ownerId,
  readOnly = false,
}: {
  ownerType: OwnerType;
  ownerId: string;
  readOnly?: boolean;
}) {
  const { state } = useWork();
  const { state: courses } = useCourses();
  const { edit, remove } = useWorkActions();
  const [type, setType] = useState('all');
  const resources = state.resources.filter(
    (r) =>
      r.ownerType === ownerType && r.ownerId === ownerId && (type === 'all' || type === r.type),
  );
  return (
    <section>
      <Heading
        title="Resources, close at hand"
        description="Link external documents or reuse course resources by identifier. No upload or cloud storage."
        action={
          !readOnly && (
            <Add onClick={() => edit({ table: 'resources', ownerType, ownerId })}>Add Resource</Add>
          )
        }
      />
      <div className="aw-filters">
        <label>
          Resource type filter
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All resource types</option>
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {label(t)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {resources.length ? (
        <div className="aw-list">
          {resources.map((r) => {
            const source = courses.resources.find((s) => s.id === r.courseResourceId);
            const url = source?.reference ?? r.url;
            return (
              <article className="aw-record" key={r.id}>
                <p className="aw-kicker">
                  {label(r.type)} ·{' '}
                  {source
                    ? 'Linked course resource'
                    : r.courseResourceId
                      ? 'Source unavailable'
                      : 'External reference'}
                </p>
                <h3>{source?.title ?? r.title}</h3>
                <p>{r.description || source?.description || 'No description recorded.'}</p>
                <p className="aw-muted">Added {new Date(r.createdAt).toLocaleDateString()}</p>
                {safeUrl(url) ? (
                  <a className="text-action" href={url} target="_blank" rel="noopener noreferrer">
                    Open resource ↗
                  </a>
                ) : (
                  <p className="aw-muted">
                    {source?.reference ??
                      'Resource source is no longer available. Edit to choose a new reference.'}
                  </p>
                )}
                {!readOnly && (
                  <div className="aw-actions">
                    <button
                      className="button secondary"
                      onClick={() => edit({ table: 'resources', id: r.id, ownerType, ownerId })}
                    >
                      Edit resource
                    </button>
                    <button
                      className="button aw-danger"
                      onClick={() => remove('resources', r.id, r.title)}
                    >
                      Delete resource
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <Blank title="No resources in this view" />
      )}
    </section>
  );
}

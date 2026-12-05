'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useWork } from '../state/provider';
import type { Table } from '../types';
import { WorkEditor, type EditRequest } from './editor';
const Context = createContext<{
  edit: (request: EditRequest) => void;
  remove: (table: Table, id: string, title: string) => void;
  report: (message: string) => void;
} | null>(null);
export function useWorkActions() {
  const c = useContext(Context);
  if (!c) throw new Error('WorkActions is required');
  return c;
}
export function WorkActions({
  children,
  onDelete,
}: {
  children: ReactNode;
  onDelete?: (table: Table, id: string) => void;
}) {
  const { commit } = useWork();
  const [request, setRequest] = useState<EditRequest | null>(null);
  const [target, setTarget] = useState<{ table: Table; id: string; title: string } | null>(null);
  const [error, setError] = useState('');
  return (
    <Context.Provider
      value={{
        edit: (r) => {
          setError('');
          setRequest(r);
        },
        remove: (table, id, title) => setTarget({ table, id, title }),
        report: setError,
      }}
    >
      {error && (
        <p className="cm-error" role="alert">
          {error}
        </p>
      )}
      {children}
      <WorkEditor request={request} onClose={() => setRequest(null)} />
      <ConfirmDialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title={`Delete ${target?.title ?? 'record'}?`}
        description="This removes the record and its owned tasks, subtasks, resources and submissions from this session. Linked courses, examinations and planner sessions are not deleted. This cannot be undone."
        confirmLabel="Delete from session"
        onConfirm={() => {
          if (!target) return;
          const result = commit({ type: 'delete', table: target.table, id: target.id });
          if (!result.ok) setError(result.error.message);
          else onDelete?.(target.table, target.id);
        }}
      />
    </Context.Provider>
  );
}

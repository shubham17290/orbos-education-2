'use client';

import type { ReactNode } from 'react';
import { WorkspaceDialog } from './workspace-dialog';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
}

/** Destructive-action confirmation. Cancel is focused first, so Enter never deletes by accident. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <WorkspaceDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      role="alertdialog"
    >
      <div className="cm-dialog-footer">
        <button type="button" className="button secondary" onClick={() => onOpenChange(false)}>
          Cancel
        </button>
        <button
          type="button"
          className="button cm-button-danger"
          onClick={() => {
            onConfirm();
            onOpenChange(false);
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </WorkspaceDialog>
  );
}

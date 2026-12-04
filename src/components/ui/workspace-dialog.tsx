'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface WorkspaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  size?: 'default' | 'wide';
  role?: 'dialog' | 'alertdialog';
}

/**
 * Feature dialog built on Radix Dialog and the Phase 01 dialog styles.
 * Restores focus to the element that opened it, or to the main content when
 * that element no longer exists (e.g. after deleting the item).
 */
export function WorkspaceDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  size = 'default',
  role = 'dialog',
}: WorkspaceDialogProps) {
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          role={role}
          className={cn('dialog-content cm-dialog', size === 'wide' && 'cm-dialog-wide')}
          onOpenAutoFocus={() => {
            opener.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = opener.current;
            if (target?.isConnected && target !== document.body) target.focus();
            else document.getElementById('main-content')?.focus();
          }}
        >
          <div className="cm-dialog-header">
            <Dialog.Title>{title}</Dialog.Title>
            {description ? (
              <Dialog.Description>{description}</Dialog.Description>
            ) : (
              <Dialog.Description className="sr-only">{title}</Dialog.Description>
            )}
          </div>
          {children}
          <Dialog.Close className="icon-button dialog-close" aria-label="Close dialog">
            <X size={18} />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

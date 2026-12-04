import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, Construction, X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Tone } from '../../data/dashboard';

export function ProgressBar({
  value,
  label,
  tone = 'green',
}: {
  value: number;
  label: string;
  tone?: Tone;
}) {
  return (
    <div
      className={`progress-track ${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${value}%` }} />
    </div>
  );
}
export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function TextAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="text-action" onClick={onClick}>
      {children}
      <ArrowUpRight size={14} />
    </button>
  );
}
export interface FeatureNotice {
  title: string;
  description: string;
  kind?: 'search';
}
export function FeatureDialog({
  notice,
  onClose,
  onAfterClose,
}: {
  notice: FeatureNotice | null;
  onClose: () => void;
  onAfterClose: () => void;
}) {
  return (
    <Dialog.Root
      open={!!notice}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="dialog-content"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onAfterClose();
          }}
        >
          <div className="empty-icon">
            <Construction size={25} />
          </div>
          <span className="eyebrow">A LITTLE FURTHER AHEAD</span>
          <Dialog.Title>{notice?.title}</Dialog.Title>
          <Dialog.Description>{notice?.description}</Dialog.Description>
          {notice?.kind === 'search' && (
            <div>
              <label className="field-label" htmlFor="workspace-search">
                Search your workspace
              </label>
              <input
                className="input-field"
                id="workspace-search"
                type="search"
                placeholder="Search is coming in a future phase"
                disabled
              />
            </div>
          )}
          <div className="notice-note">
            This is a frontend preview. No information is saved and no backend operation is
            performed.
          </div>
          <button className="button primary" onClick={onClose}>
            Got it
          </button>
          <Dialog.Close className="icon-button dialog-close" aria-label="Close dialog">
            <X size={19} />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

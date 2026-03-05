'use client';

import { Button } from '@/components/ui/Button';
import styles from './SlideOver.module.css';
import type { PropsWithChildren } from 'react';

interface SlideOverProps {
  open: boolean;
  title: string;
  onClose: () => void;
}

export function SlideOver({ open, title, onClose, children }: PropsWithChildren<SlideOverProps>) {
  if (!open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={title}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <h3>{title}</h3>
          <Button variant="ghost" onClick={onClose} aria-label="Close detail panel">
            Close
          </Button>
        </div>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}



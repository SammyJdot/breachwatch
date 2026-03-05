import styles from './Card.module.css';
import type { PropsWithChildren } from 'react';

interface CardProps {
  title?: string;
  className?: string;
}

export function Card({ title, className, children }: PropsWithChildren<CardProps>) {
  return (
    <section className={`${styles.card} ${className ?? ''}`.trim()}>
      {title ? <header className={styles.header}>{title}</header> : null}
      <div className={styles.body}>{children}</div>
    </section>
  );
}



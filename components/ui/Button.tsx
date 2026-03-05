import styles from './Button.module.css';
import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';

type Variant = 'primary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ children, className, variant = 'primary', ...props }: PropsWithChildren<ButtonProps>) {
  return (
    <button
      className={`${styles.button} ${styles[variant]} ${className ?? ''}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}



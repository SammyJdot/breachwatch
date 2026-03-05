'use client';

import styles from './Sidebar.module.css';

const LINKS = ['Dashboard', 'Timeline', 'Map', 'Feed', 'About'];

export function Sidebar() {
  return (
    <aside className={styles.sidebar} aria-label="Primary navigation">
      <div className={styles.brandRow}>
        <div className={styles.hamburger} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className={styles.logo}>BREACHWATCH</div>
      </div>

      <nav>
        <ul className={styles.list}>
          {LINKS.map((link) => (
            <li key={link}>
              <a href="#" className={styles.link} aria-label={link} title={link}>
                <span className={styles.linkIcon} aria-hidden="true" />
                <span className={styles.linkLabel}>{link}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
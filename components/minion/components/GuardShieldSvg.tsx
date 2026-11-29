import styles from '../minion.module.scss';

/** Deprecated SVG shield variant */
export const GuardShieldSvg = () => (
  <svg
    className={styles.guardShield}
    viewBox="0 0 120 150"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="bm-guard" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#aab3c4" />
        <stop offset="0.5" stopColor="#5b6478" />
        <stop offset="1" stopColor="#2c3242" />
      </linearGradient>
    </defs>
    <path
      d="M60 3 L113 20 V72 Q113 122 60 147 Q7 122 7 72 V20 Z"
      fill="url(#bm-guard)"
      stroke="#0b0d12"
      strokeWidth="3"
    />
    <path
      d="M60 11 L105 25 V72 Q105 114 60 138 Q15 114 15 72 V25 Z"
      fill="none"
      stroke="#e3e8f2"
      strokeWidth="1.4"
      opacity="0.55"
    />
  </svg>
);

/**
 * Pheme mark and wordmark.
 *
 * A monoline P. The bowl holds a small node graph (agents working together) and a square cursor sits under the stem.
 * The mark stays green in every theme (emerald on light, mint on dark). The lowercase wordmark uses the theme's text
 * colour and JetBrains Mono, which the app already serves. The favicon is the same drawing: public/icon.svg.
 */

const LINKS =
  "M25.07 18.8 22.53 21.2M29.27 18.87 31.53 21.13M23.32 23.2 30.68 23.2M21.03 26.06 21.57 28.54M33.04 26.07 32.56 28.53M25.13 31.4 29.07 31.4M24.57 29.69 31.23 24.91";
const P = "M14 54V10h12.2a15.2 15.2 0 0 1 0 30.4H14";

export function PhemeMark({ size = 22 }: { size?: number }) {
  const width = Math.round(size * (64 / 78));
  return (
    <svg className="pheme-mark" width={width} height={size} viewBox="0 0 64 78" aria-hidden="true" focusable="false">
      <path d={LINKS} fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <g fill="none" stroke="currentColor" strokeWidth="1.55">
        <circle cx="27.2" cy="16.8" r="2.15" />
        <circle cx="20.4" cy="23.2" r="2.15" />
        <circle cx="33.6" cy="23.2" r="2.15" />
        <circle cx="22.2" cy="31.4" r="2.15" />
        <circle cx="32" cy="31.4" r="2.15" />
      </g>
      <path d={P} fill="none" stroke="currentColor" strokeWidth="3.15" strokeLinejoin="round" />
      <rect x="11.85" y="58.5" width="4.3" height="4.3" fill="currentColor" />
    </svg>
  );
}

/** Mark plus the lowercase word pheme. `size` is the mark's height. `stack` puts the word underneath, as in the lockup. */
export function Logo({ size = 22, stack = false }: { size?: number; stack?: boolean }) {
  const word = Math.max(11, Math.round(size * (stack ? 0.34 : 0.58)));
  const gap = stack ? Math.max(6, Math.round(size * 0.14)) : Math.max(6, Math.round(size * 0.28));
  return (
    <span className={stack ? "pheme-logo is-stack" : "pheme-logo"} role="img" aria-label="Pheme" style={{ fontSize: word, gap }}>
      <PhemeMark size={size} />
      <span className="pheme-word">pheme</span>
    </span>
  );
}

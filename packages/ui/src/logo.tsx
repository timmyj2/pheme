/**
 * Pheme mark and wordmark.
 *
 * The mark is an open P — the initial of the name — with one echo stroke, a report still on its way out.
 * Ink uses the theme accent (`currentColor`, set to `--dt-primary` in CSS) so the same drawing works on
 * every light and dark theme. The square favicon is `public/icon.svg` (same geometry, fixed tile).
 */

const P_BODY =
  "M6.8 25.8V6.4H13.6C19.8 6.4 23.2 9.4 23.2 13.2C23.2 17 19.8 20 13.6 20H10.8V25.8Z";
const P_COUNTER =
  "M10.8 9.5V16.9H13.4C17.2 16.9 19.4 15.4 19.4 13.2C19.4 11 17.2 9.5 13.4 9.5Z";
const ECHO = "M26 12A4.2 4.2 0 0 0 26 20.4";

export function PhemeMark({ size = 16 }: { size?: number }) {
  return (
    <svg className="pheme-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path fill="currentColor" fillRule="evenodd" d={`${P_BODY}${P_COUNTER}`} />
      <path d={ECHO} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Mark plus the word Pheme. `size` is the mark's height in pixels. */
export function Logo({ size = 16 }: { size?: number }) {
  const word = Math.max(11, Math.round(size * 0.9));
  return (
    <span className="pheme-logo" role="img" aria-label="Pheme" style={{ fontSize: word, gap: Math.max(5, Math.round(size * 0.34)) }}>
      <PhemeMark size={size} />
      <span className="pheme-word">Pheme</span>
    </span>
  );
}

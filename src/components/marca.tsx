// Brand marks (design/marca). The symbol is a lens: one path plus a dot, both in currentColor
// when used monochrome (search field). The horizontal logo follows the theme through tokens.
const LENTE = "M19.3 8.7A7.5 7.5 0 1 0 19.3 19.3L25.8 25.8";

export function Simbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden focusable="false" className={className}>
      <path d={LENTE} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="14" cy="14" r="2.25" fill="currentColor" />
    </svg>
  );
}

// Horizontal logo, 24 px high. Colors from tokens: lens = --primary, dot = --highlight,
// wordmark = --foreground (same values as the logo files in both themes).
export function LogoHorizontal({ className }: { className?: string }) {
  return (
    <svg viewBox="3 3 97 22" aria-hidden focusable="false" className={className}>
      <g transform="translate(-.5 -.5) scale(.9)">
        <path d={LENTE} fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14" cy="14" r="2.25" fill="var(--highlight)" />
      </g>
      <g transform="translate(31 0)">
        <path
          d="M10.47 12.86A5.4 5.4 0 1 0 10.47 21.14 M22.4 13.2C21.7 12.1 20.5 11.6 18.9 11.6C16.8 11.6 15.5 12.7 15.5 14.3C15.5 16 17.1 16.6 18.9 17C20.9 17.4 22.5 18.1 22.5 19.9C22.5 21.5 21.1 22.4 18.9 22.4C17.2 22.4 15.8 21.8 15.1 20.6 M28.9 5.6V22.4M35.4 11.6L29.2 17.4M31.9 15L35.8 22.4 M41.3 11.6V22.4 M47.3 5.6V22.4M53.3 5.6V22.4 M66.1 13.2C65.4 12.1 64.2 11.6 62.6 11.6C60.5 11.6 59.2 12.7 59.2 14.3C59.2 16 60.8 16.6 62.6 17C64.6 17.4 66.2 18.1 66.2 19.9C66.2 21.5 64.8 22.4 62.6 22.4C60.9 22.4 59.5 21.8 58.8 20.6"
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="41.3" cy="6" r="1.9" fill="var(--foreground)" />
      </g>
    </svg>
  );
}

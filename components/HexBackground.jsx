/**
 * The hexagon lattice carried over from the original site, as a static SVG
 * pattern: no animation, no JavaScript. It sits only behind the hero (section
 * bands and cards are opaque), and its strength is a per-theme token
 * (--hex-opacity in app/globals.css).
 */
export default function HexBackground() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[44rem] overflow-hidden" aria-hidden="true">
      <svg
        className="h-full w-full [mask-image:linear-gradient(to_bottom,black,transparent)]"
        style={{ opacity: "var(--hex-opacity)" }}
      >
        <defs>
          <pattern id="hexes" width="120" height="104" patternUnits="userSpaceOnUse">
            <g stroke="rgb(var(--c-primary))" strokeWidth="1" fill="none">
              <path d="M30 0 L60 17.3 L60 51.9 L30 69.2 L0 51.9 L0 17.3 Z" />
              <path d="M90 52 L120 69.3 L120 103.9 L90 121.2 L60 103.9 L60 69.3 Z" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hexes)" />
      </svg>
    </div>
  );
}

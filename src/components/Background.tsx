// Animated page background, CSS only (no WebGL/WebGPU), so it shows on every browser and device.
// Three soft glows in the brand colours (anil, ciano, deep indigo) drift slowly behind the page;
// styles in globals.css (.fundo). Still under prefers-reduced-motion.
export function Background() {
  return (
    <div className="fundo" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

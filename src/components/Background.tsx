'use client';

import { useEffect, useState } from 'react';
import AeroShards from '@/components/AeroShards';

function getInitialIsDark(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// React Bits AeroShards (WebGPU) behind the page.
// The fixed layer is this wrapper: AeroShards' own root is `relative h-full w-full`, and giving it
// `fixed inset-0` as well let `relative` win, so the background had zero height and never showed.
// Browsers without WebGPU (Firefox, older Safari, many phones) get the CSS glows instead (.fundo).
export function Background() {
  const [isDark, setIsDark] = useState(getInitialIsDark);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [gpu, setGpu] = useState(true);

  useEffect(() => {
    if (!('gpu' in navigator)) setGpu(false);
    // AeroShards reports failures while starting, but not a GPU device lost afterwards (driver
    // reset, tab in the background on a phone): the canvas would stay empty. Fall back then too.
    const perdeu = (motivo: unknown) => {
      const texto = motivo instanceof Error ? motivo.message : String(motivo ?? '');
      if (/GPU device was lost|external Instance reference/i.test(texto)) setGpu(false);
    };
    const erro = (ev: ErrorEvent) => perdeu(ev.error ?? ev.message);
    const rejeicao = (ev: PromiseRejectionEvent) => perdeu(ev.reason);
    window.addEventListener('error', erro);
    window.addEventListener('unhandledrejection', rejeicao);
    const escuro = window.matchMedia('(prefers-color-scheme: dark)');
    const movimento = window.matchMedia('(prefers-reduced-motion: reduce)');
    const e = (ev: MediaQueryListEvent) => setIsDark(ev.matches);
    const m = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    escuro.addEventListener('change', e);
    movimento.addEventListener('change', m);
    return () => {
      window.removeEventListener('error', erro);
      window.removeEventListener('unhandledrejection', rejeicao);
      escuro.removeEventListener('change', e);
      movimento.removeEventListener('change', m);
    };
  }, []);

  if (!gpu) return <Brilhos />;

  // Brand colours, kept deep and dim so the shards stay in the background:
  // anil #4338ca → indigo 800/900, ciano #0e7490 → cyan 800/900.
  const shardColor = isDark ? '#312e81' : '#3730a3';
  const accentColor = isDark ? '#155e75' : '#0e7490';

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none opacity-70" aria-hidden="true">
      <AeroShards
        shardColor={shardColor}
        accentColor={accentColor}
        backgroundColor="transparent"
        lightMode={!isDark}
        placement="full"
        material="glass"
        count={700}
        shardSize={0.9}
        spread={1.1}
        twist={1}
        billow={1}
        speed={reducedMotion ? 0 : 0.4}
        scale={1.1}
        depthOfField={0.8}
        glow={0.12}
        grain={reducedMotion ? 0 : 0.03}
        vignette={0.55}
        intro={!reducedMotion}
        mouseInteraction={!reducedMotion}
        mouseStrength={0.3}
        markers="none"
        pulseOnClick={false}
        holdToGather={false}
        parallax={reducedMotion ? 0 : 0.2}
        paused={reducedMotion}
        dpr={1.5}
        onError={() => setGpu(false)}
      />
    </div>
  );
}

// Fallback without WebGPU: three slow glows in the brand colours, CSS only (globals.css .fundo).
function Brilhos() {
  return (
    <div className="fundo" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

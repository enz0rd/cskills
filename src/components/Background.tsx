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

export function Background() {
  const [isDark, setIsDark] = useState(getInitialIsDark);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [webglAvailable, setWebglAvailable] = useState(true);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Brand colors: indigo (#4338ca) and cyan (#0e7490)
  // Dark mode: deeper indigo/purple shards with cyan accent
  // Light mode: softer indigo shards with cyan accent
  const shardColor = isDark ? '#5b4ad9' : '#4338ca';
  const accentColor = isDark ? '#22d3ee' : '#0e7490';

  return (
    <>
      {/* AeroShards WebGL background - glass shards with brand colors */}
      <AeroShards
        shardColor={shardColor}
        accentColor={accentColor}
        backgroundColor="transparent"
        lightMode={!isDark}
        placement="full"
        material="glass"
        count={1200}
        shardSize={1}
        spread={1}
        twist={1}
        billow={1}
        speed={reducedMotion ? 0 : 0.7}
        scale={1.1}
        depthOfField={0.7}
        glow={0.35}
        grain={reducedMotion ? 0 : 0.04}
        vignette={0.25}
        intro={!reducedMotion}
        mouseInteraction={!reducedMotion}
        mouseStrength={0.5}
        markers="none"
        pulseOnClick={!reducedMotion}
        holdToGather={!reducedMotion}
        parallax={reducedMotion ? 0 : 0.3}
        paused={reducedMotion}
        dpr={2}
        className="fixed inset-0 -z-10 pointer-events-none"
        aria-hidden="true"
        onError={() => setWebglAvailable(false)}
      />
      {/* CSS fallback gradient when WebGPU/WebGL is not available */}
      {!webglAvailable && (
        <div
          className="fixed inset-0 -z-10 pointer-events-none bg-[linear-gradient(135deg,#1e1b4b_0%_,#312e81_40%_,#1e3a8a_70%_,#0f172a_100%)] dark:bg-[linear-gradient(135deg,#0f172a_0%_,#1e1b4b_40%_,#312e81_70%_,#0f172a_100%)]"
          aria-hidden="true"
        />
      )}
      {/* Subtle vignette overlay for depth */}
      <div className="fixed inset-0 -z-10 pointer-events-none bg-gradient-to-b from-transparent via-transparent to-background/40" aria-hidden="true" />
    </>
  );
}

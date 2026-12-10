// Security score badge and shield (design handoff §7.1, §7.3). Number + label + icon, never
// color alone (F7.1). Not rated is a dashed grey shield with "?": neither good nor bad (D11).
// No hooks besides useTranslations, so server pages and the client list both render it.
import { useTranslations } from "next-intl";
import type { Seguranca } from "@/lib/catalog";
import { chaveNivel, faixa, type Faixa } from "@/lib/ui/nota";
import { cn } from "@/lib/utils";
import ShinyText from "./ShinyText";

export const CORES: Record<Faixa, string> = {
  good: "bg-good text-good-foreground border-good-border",
  warn: "bg-warn text-warn-foreground border-warn-border",
  high: "bg-high text-high-foreground border-high-border",
  bad: "bg-bad text-bad-foreground border-bad-border",
  none: "bg-none text-none-foreground border-none-border border-dashed",
};

// 5 and 4 are two greens (brand decision 2): green and lime. Other levels follow the band.
export const coresNota = (nota: Seguranca["nota"]) =>
  nota === 5
    ? "bg-score-5 text-score-5-foreground border-score-5-border"
    : nota === 4
      ? "bg-score-4 text-score-4-foreground border-score-4-border"
      : CORES[faixa(nota)];

const ESCUDO = "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z";
const MARCA: Record<Faixa, string> = {
  good: "m8.5 12 2.5 2.5 4.5-5",
  warn: "M12 8v5M12 16h.01",
  high: "M12 8v5M12 16h.01",
  bad: "m9.5 9.5 5 5M14.5 9.5l-5 5",
  none: "M10 9.5a2 2 0 1 1 2.5 2c-.4.2-.5.5-.5 1V13M12 16h.01",
};

export function Escudo({ f, className }: { f: Faixa; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("flex-none", className)}>
      <path d={ESCUDO} strokeDasharray={f === "none" ? "3 2.5" : undefined} />
      <path d={MARCA[f]} />
    </svg>
  );
}

export function SeloNota({ nota, className }: { nota: Seguranca["nota"]; className?: string }) {
  const t = useTranslations("nota");
  const f = faixa(nota);
  const isHighScore = nota !== null && nota >= 4;
  return (
    <span
      data-nota={nota ?? "nulo"}
      className={cn(
        "score-badge inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-1.5 text-[13px] leading-snug whitespace-nowrap",
        coresNota(nota),
        className,
      )}
    >
      <Escudo f={f} className="size-4" />
      <span className="sr-only">{t("rotulo")}: </span>
      {nota != null && (
        <ShinyText
          text={`${nota}/5`}
          color="currentColor"
          shineColor="currentColor"
          speed={isHighScore ? 3 : 2}
          angle={120}
          shineWidth={50}
          softness={0.7}
          bands={1}
          glow={isHighScore ? 0.3 : 0}
          trigger="hover"
          pauseOnHover
          className="font-bold tabular-nums"
        />
      )}
      <span>{t(chaveNivel(nota))}</span>
    </span>
  );
}

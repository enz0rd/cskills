// Minimal in-memory reader for GitHub tarballs (gzip + ustar/pax). Never touches disk,
// never follows links: only regular files come out, with the top folder stripped.
import { gunzipSync } from "node:zlib";
import type { Arquivo } from "./rubrica.ts";

// commitEm: git archive stamps every entry with the commit time, so it gives the commit date without the API (D13).
export type Tarball = { commit: string | null; commitEm: string | null; arquivos: Arquivo[] };

const dec = new TextDecoder();
const campo = (b: Uint8Array, ini: number, len: number) => dec.decode(b.subarray(ini, ini + len)).replace(/\0[\s\S]*$/, "");
const octal = (b: Uint8Array, ini: number, len: number) => parseInt(campo(b, ini, len).trim() || "0", 8);

// pax records: "<len> key=value\n"
function pax(b: Uint8Array): Record<string, string> {
  const out: Record<string, string> = {};
  for (const linha of dec.decode(b).split("\n")) {
    const m = /^\d+ ([^=]+)=(.*)$/.exec(linha);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

// maxDescompactado guards against gzip bombs; maxArquivo skips (but lists) huge files.
export function lerTarball(gz: Uint8Array, maxDescompactado: number, maxArquivo: number): Tarball {
  const tar = gunzipSync(gz, { maxOutputLength: maxDescompactado });
  const arquivos: Arquivo[] = [];
  let commit: string | null = null;
  let mtime = 0;
  let proximoNome: string | null = null;
  let pos = 0;
  while (pos + 512 <= tar.length) {
    const h = tar.subarray(pos, pos + 512);
    if (h.every((x) => x === 0)) break;
    const tamanho = octal(h, 124, 12);
    const tipo = String.fromCharCode(h[156] || 0x30);
    const prefixo = campo(h, 345, 155);
    const nome = proximoNome ?? (prefixo ? `${prefixo}/` : "") + campo(h, 0, 100);
    const corpo = tar.subarray(pos + 512, pos + 512 + tamanho);
    pos += 512 + Math.ceil(tamanho / 512) * 512;

    if (tipo === "g") {
      commit = pax(corpo).comment ?? commit; // git archive puts the commit id here
      continue;
    }
    if (tipo === "x") {
      proximoNome = pax(corpo).path ?? null;
      continue;
    }
    proximoNome = null;
    if (tipo !== "0" && tipo !== "\0") continue; // dirs, symlinks, hard links, devices
    const path = nome.split("/").slice(1).join("/"); // strip "<repo>-<sha>/"
    if (!path || path.split("/").includes("..")) continue;
    const modo = octal(h, 100, 8);
    mtime = Math.max(mtime, octal(h, 136, 12));
    // Huge file: keep only its first bytes (enough for binary magic) and mark it oversize.
    let data: Uint8Array = corpo.slice();
    if (tamanho > maxArquivo) {
      data = new Uint8Array(maxArquivo + 1);
      data.set(corpo.subarray(0, 64));
    }
    arquivos.push({ path, modo, data });
  }
  return {
    commit: commit && /^[0-9a-f]{40}$/.test(commit) ? commit : null,
    commitEm: mtime > 0 ? new Date(mtime * 1000).toISOString() : null,
    arquivos,
  };
}

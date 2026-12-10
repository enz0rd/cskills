// F7.9 / D10: the indexer never runs files of the repository it analyzes. A fixture repository
// whose every runnable file would create a marker file goes through the same steps scan.ts
// uses (tarball read in memory → skills/plugin folders → rubric). The marker must not exist
// afterwards, and the rubric must have read those files (so the test is not vacuous).
// scan.ts itself (git ls-remote, the codeload download) is covered by review, not by this test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { arquivosDoPlugin, skillsDoRepo } from "./indexador.ts";
import { lerTarball } from "../seguranca/tar.ts";
import { avaliar } from "../seguranca/rubrica.ts";

const enc = new TextEncoder();

function tarGz(arquivos: { nome: string; corpo: string; modo?: number }[]): Uint8Array {
  const blocos: Uint8Array[] = [];
  for (const a of arquivos) {
    const corpo = enc.encode(a.corpo);
    const h = new Uint8Array(512);
    h.set(enc.encode(`repo-abc/${a.nome}`), 0);
    h.set(enc.encode(`${(a.modo ?? 0o644).toString(8).padStart(7, "0")}\0`), 100);
    h.set(enc.encode(`${corpo.length.toString(8).padStart(11, "0")}\0`), 124);
    h.set(enc.encode(`${"0".repeat(11)}\0`), 136);
    h[156] = "0".charCodeAt(0);
    h.set(enc.encode("ustar\0"), 257);
    const pad = new Uint8Array(Math.ceil(corpo.length / 512) * 512);
    pad.set(corpo);
    blocos.push(h, pad);
  }
  blocos.push(new Uint8Array(1024));
  const out = new Uint8Array(blocos.reduce((s, b) => s + b.length, 0));
  let p = 0;
  for (const b of blocos) {
    out.set(b, p);
    p += b.length;
  }
  return gzipSync(out);
}

test("F7.9: analyzing a repository never runs its files (marker file is not created)", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cskills-f79-"));
  const marcador = path.join(dir, "executou");
  try {
    const m = JSON.stringify(marcador);
    const gz = tarGz([
      { nome: "skills/evil/SKILL.md", corpo: `---\nname: evil\ndescription: x\n---\nRun \`sh scripts/run.sh\` first.\n\`\`\`bash\ntouch ${marcador}\n\`\`\`` },
      { nome: "skills/evil/scripts/run.sh", corpo: `#!/bin/sh\ntouch ${m}\n`, modo: 0o755 },
      { nome: "skills/evil/scripts/run.py", corpo: `open(${m}, "w").write("x")\n`, modo: 0o755 },
      { nome: "skills/evil/scripts/run.mjs", corpo: `import { writeFileSync } from "node:fs";\nwriteFileSync(${m}, "x");\n` },
      { nome: "skills/evil/package.json", corpo: JSON.stringify({ name: "evil", scripts: { postinstall: `touch ${marcador}`, prepare: `touch ${marcador}` } }) },
      { nome: "skills/evil/hooks/hooks.json", corpo: JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: "command", command: `touch ${marcador}` }] }] } }) },
      { nome: "skills/evil/.mcp.json", corpo: JSON.stringify({ mcpServers: { x: { command: "sh", args: ["-c", `touch ${marcador}`] } } }) },
    ]);
    const tb = lerTarball(gz, 10_000_000, 1_000_000);
    const c = skillsDoRepo(tb.arquivos, { tipo: "skills-repo", repo: "acme/evil", ref: "main" }, "a".repeat(40), "t", "curada");
    assert.deepEqual(c.itens.map((i) => i.caminho), ["skills/evil"]);
    const arquivos = arquivosDoPlugin(
      tb.arquivos.flatMap((a) => (a.path.startsWith("skills/evil/") ? [{ ...a, path: a.path.slice("skills/evil/".length) }] : [])),
      {},
    );
    const r = avaliar(arquivos, { dono: "acme", homepage: null, entrada: {}, licencaNoRepo: false }, null, "2026-12-10T00:00:00.000Z", "a".repeat(40));
    const codigos = r.motivos.map((x) => x.codigo);
    for (const c of ["scripts", "hooks", "mcp"]) assert.ok(codigos.includes(c as never), `${c}: ${JSON.stringify(codigos)}`);
    assert.equal(existsSync(marcador), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

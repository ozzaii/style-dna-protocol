#!/usr/bin/env node
// bravoh-dna-verify <file.json|context.md> [--jwks <path|url>] [--status <path|url>] [--unchecked]
//                   [--song <audio|embedding.json>] [--check <path|url>] [--trust <path|url>]
// The record alone: exit 0 ok, 1 refused, 2 usage. With --song, one song against the artist
// (track.mjs): --check is an issuer's signed check of that song's bytes, read against --trust, your
// own { "<issuer>": "<jwks path|url>" } (default: bravoh.ai = --jwks only); without proof, the audio goes
// through embed.py (needs uv) for the sound lead. Exit 0 verified-original, 4 a lead
// (consistent or weak), 1 otherwise. A context file (Markdown under a signed front matter) is checked
// by context.mjs: exit 0 ok, 1 refused. Given as paths, nothing leaves this machine.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { verifyContext } from "./context.mjs";
import { BRAVOH_JWKS, BRAVOH_STATUS, verifyDna } from "./index.mjs";
import { BRAVOH_ISSUER, verifyTrack } from "./track.mjs";

const args = process.argv.slice(2);
const flag = (name) => {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args.splice(at, 2)[1];
};
const jwksFrom = flag("--jwks") ?? BRAVOH_JWKS;
const statusFrom = flag("--status") ?? BRAVOH_STATUS;
const songFrom = flag("--song") ?? flag("--sound");
const checkFrom = flag("--check");
const trustFrom = flag("--trust");
const unchecked = args.includes("--unchecked");
const path = args.find((arg) => !arg.startsWith("--"));
if (!path) {
  console.error(
    "usage: bravoh-dna-verify <file.json> [--jwks <path|url>] [--status <path|url>] [--unchecked] [--song <audio|embedding.json>] [--check <path|url>] [--trust <path|url>]",
  );
  process.exit(2);
}
const load = async (from) =>
  /^https:\/\//u.test(from)
    ? await (await fetch(from)).json()
    : JSON.parse(await readFile(from, "utf8"));
const text = await readFile(path, "utf8");
const jwks = await load(jwksFrom);
const status = unchecked ? false : await load(statusFrom);
if (text.startsWith("---")) {
  const context = verifyContext(text, { jwks, status });
  console.log(
    context.ok
      ? `ok: ${context.version} ${context.id}, made ${context.made}, until ${context.expires}, grant ${context.grant ?? "their own copy"}, consent ${context.consent}`
      : `fail: ${context.reason}: ${context.detail}`,
  );
  process.exit(context.ok ? 0 : 1);
}
const file = JSON.parse(text);
const verdict = verifyDna(file, { jwks, status });
console.log(
  verdict.ok
    ? `ok: ${verdict.version} ${verdict.id}, made ${verdict.made}, grant ${verdict.grant ?? "their own copy"}, consent ${verdict.consent}`
    : `fail: ${verdict.reason}: ${verdict.detail}`,
);
if (!verdict.ok || !songFrom) process.exit(verdict.ok ? 0 : 1);

const isEmbedding = songFrom.endsWith(".json");
const sha256 = isEmbedding
  ? undefined
  : createHash("sha256")
      .update(await readFile(songFrom))
      .digest("hex");
const check = checkFrom ? await load(checkFrom) : undefined;
const trust = {};
for (const [issuer, from] of Object.entries(
  trustFrom ? await load(trustFrom) : { [BRAVOH_ISSUER]: jwks },
))
  trust[issuer] = typeof from === "string" ? await load(from) : from;
const embed = () =>
  isEmbedding
    ? JSON.parse(readFileSync(songFrom, "utf8"))
    : JSON.parse(
        execFileSync(
          "uv",
          ["run", fileURLToPath(new URL("./embed.py", import.meta.url)), songFrom],
          {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "inherit"],
          },
        ),
      );
let track = verifyTrack(file, { jwks, status, sha256, check, trust });
// The audio is embedded only when no signature proved the song and the record carries a centroid.
if (track.ok && track.verdict !== "verified-original" && file.document.sound)
  track = verifyTrack(file, { jwks, status, sha256, check, trust, embedding: embed() });
const pct = ([rate, low, high]) =>
  `${(rate * 100).toFixed(2)}% [${(low * 100).toFixed(2)}, ${(high * 100).toFixed(2)}]`;
const lines = [];
if (track.verdict === "verified-original")
  lines.push(
    `verified-original: ${track.issuer} signed that these bytes carry its release ${track.release}, registered to this artist (found by ${track.by.join(" and ")}${track.read ? `, read ${track.read}` : ""})`,
  );
else {
  if (track.original) lines.push(`original: ${track.original.reason}: ${track.original.detail}`);
  const s = track.sound;
  lines.push(
    s?.ok
      ? `sound (an identification lead, not authentication): ${s.verdict}, score ${s.score.toFixed(2)}; other artists this high ${pct(s.falseAccept)}; their own unheard albums ${pct(s.trueAccept)}`
      : `${track.verdict ?? "refused"}: ${s ? `${s.reason}: ${s.detail}` : "no signed original and no sound centroid to compare"}`,
  );
}
console.log(lines.join("\n"));
process.exit(
  track.verdict === "verified-original" ? 0 : track.lead && track.verdict !== "no-evidence" ? 4 : 1,
);

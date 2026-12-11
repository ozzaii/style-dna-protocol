# @bravoh/dna-verify

Checks a BRAVOH Style DNA file before you act on it: BRAVOH signed it, nobody changed it, and the
artist's consent behind it still stands. Node 22, no dependencies, works offline.

```bash
curl -s https://studio.bravoh.ai/api/auth/jwks > jwks.json
curl -s https://studio.bravoh.ai/api/dna/status > status.json
npx @bravoh/dna-verify bravoh-style-dna.json --jwks jwks.json --status status.json
```

```js
import { verifyDna } from "@bravoh/dna-verify";

const verdict = verifyDna(file, { jwks, status });
if (!verdict.ok) throw new Error(`${verdict.reason}: ${verdict.detail}`);
```

A refusal names its reason: `bad-signature`, `old-version`, `superseded` (the artist changed their
terms after the file was made), `revoked` (the label's yes or the share was taken back), `withdrawn`
(the artist left), `stale-status`, and the rest listed in the spec.

The file's own `jwks` field is never trusted. Bring BRAVOH's keys yourself.

`verifySignature(file, jwks)` checks the signature alone, for any signed BRAVOH file.

The spec ships beside this file as `SPEC.md`: the document, the status list, the share link and
what you must honour. Licence: Apache-2.0.

## Sound

`@bravoh/dna-verify/sound` scores a song against the audio centroid a file carries (since /5): `soundMatch(embedding,
file.document.sound)` gives the cosine, a verdict (`consistent`, `weak`, `no-evidence`) and the false and
true accept rates that score has meant, with 95% intervals, measured blind across albums on 151 artists after audio-fingerprint deduplication. The
embedding comes from `embed.py` (`uv run embed.py song.wav`), which loads the pinned CLAP2-L weights only
after checking their sha256. It is an identification lead, not authentication: an AI clone of the artist's recordings, or
a copy of them, scores as them. SPEC.md, "Sound".

## Signed originals

`@bravoh/dna-verify/track` reads one song against one artist in two layers. `verifyTrack(file, { jwks,
status, sha256, check, trust, embedding })` says `verified-original` only when an issuer in your own
`trust` list (`{ "<issuer>": <JWKS> }`: a society, a label, BRAVOH) signed a check
(`bravoh.original-check/2`) about exactly these bytes, naming a release it registered to this artist,
found by its watermark or its C2PA manifest. No issuer is trusted by default. Otherwise it gives the
sound lead, with the reason the check proved nothing. A fingerprint match is never proof. On the
command line, `--song song.wav --check check.json --trust trust.json` exits 0 for verified-original
and 4 for a lead. SPEC.md, "Signed originals".

## Agent context

`@bravoh/dna-verify/context` checks a Style DNA served as Markdown for an agent (a brand's, a
client's, an artist's): `verifyContext(text, { jwks, status })` passes only when BRAVOH signed the
front matter, the text is the text it signed, its `expires` has not passed and the share behind it
still stands. `npx @bravoh/dna-verify brand.md` does the same on the command line. SPEC.md, "Agent
context".

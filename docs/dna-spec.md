# The BRAVOH Style DNA file

An artist's Style DNA is who they are as an artist, what they turned down, where they want to go,
and the terms they state for AI use of their voice, likeness, style and training, and for research
studies where people rate their work. It is theirs.
This page is for a product that reads it with their yes: a label's A&R tool, a producer tool, a
distributor's AI-disclosure flow.

You get one JSON file, signed by BRAVOH. Validate it, verify it, and honour its terms.

## The file

```json
{ "document": { "version": "bravoh.dna/6", ... }, "signature": "<header>..<signature>", "jwks": "https://studio.bravoh.ai/api/auth/jwks" }
```

- `document` is the Style DNA, `version: "bravoh.dna/6"`. A new field is a new version (`/2` added `terms`,
  `/3` added `choices`, `/4` added `id`, `subject` and `grant`, the fields a consent check reads, `/5`
  added `sound`, `/6` added the `research` term).
- `signature` is a detached compact JWS (RFC 7515 appendix F) over the document's canonical JSON:
  every object's keys in UTF-16 code-unit order, no whitespace (RFC 8785 for the values JSON parses
  to). A pretty-printed or re-saved file still verifies; one changed byte in the document does not.
- `jwks` says where BRAVOH's public keys are. Never verify against it: fetch BRAVOH's keys yourself,
  or a forger names theirs.

JSON Schema of the document: `GET https://studio.bravoh.ai/api/dna/schema`. It is generated from
the same definition the export is tested against (`packages/shared/src/contracts/dna-document.ts`).

## The document, field by field

The source of truth is `dnaExportOf` in `apps/api/src/routes/dna-export.ts`.

| field | what it holds |
| --- | --- |
| `version` | `"bravoh.dna/6"` |
| `id` | this file's own number, one per file made |
| `made` | when the file was made (ISO 8601) |
| `subject` | the artist's stable pseudonym: the same in every file of this DNA, and nothing that leads back to an account |
| `grant` | the consent the file was made under: `label:<id>` a label's read on the artist's yes, `share:<id>` a label's link to a third party, `null` the artist's own copy |
| `who` | whose DNA: `""` the account's own, else the name of an artist on their roster |
| `roster` | the names of the other DNAs in the same studio (a manager's or a label's artists) |
| `read` | how to read the file, in plain sentences |
| `sound` | optional: the artist's audio centroid and the model that made it ("Sound"); a song is proven theirs only by a signed original ("Signed originals") |
| `lines` | one per strand: `strand`, `line` (the line their page shows), `origin` (`seeded`, `measured`, `inferred`, `declared`), `by`, `at`; `locked` and `confirmed` when true; `cites` (claim numbers the line stands on); `evidence` only on a DNA kept before the ledger |
| `centre` | who they are now: live claims that are neither refusals nor aims |
| `boundary.refused` | what they turned down, undid or never do: live claims of layer `refused` |
| `boundary.strands` | the same for a DNA kept before the ledger: refused evidence, by strand |
| `aims` | `line`: what they said they want from the coming months, or `null`; `claims`: its live claims |
| `track` | claims that held once and no longer do, oldest retirement first |
| `dares` | steps BRAVOH proposed toward where they have not been: `dared`, `absence`, `clearOf` (the refusals it stays clear of), `toward` (`road` or `aim`), `made` (files), `thread`, `shownAt`, `outcome` (`kept`, `refused`, `answered`, `silent` or `null`), `outcomeAt`, `outcomeRef` |
| `terms` | `voice`, `likeness`, `style`, `training`, `research`: each `answer` (`yes`, `no`, `ask`), an optional `condition` in their words, and `n`/`at` naming the tap; a term never set reads `{ "answer": "ask" }` |
| `choices` | what they chose, read by code from where BRAVOH keeps each choice: `rows`, the newest 500, oldest first; `counts`, every choice of each kind |

A claim (in `centre`, `boundary.refused`, `aims.claims`, `track`) is one fact, word for word as its
source gave it:

| field | what it holds |
| --- | --- |
| `n` | the claim's number; `cites`, `clearOf`, `retiredBy` and a term's `n` point to it |
| `strand`, `layer`, `scope` | where it belongs; `declared`, `observed`, `heard`, `refused`, `heading` or `order` (their standing word); `core`, `project` (with `project`) or `one-off` |
| `says` | the fact, word for word |
| `value` | what code measured, typed (`{ "bpm": 140 }`, `{ "key": "F minor" }`, a term) |
| `source` | where it came from: `{ "kind": "thread" \| "page" \| "file" \| ... }` |
| `by`, `method` | who brought it in (`artist`, `measure`, a writer); for a measurement, the method |
| `k`, `of`, `conf` | a count (k of n) and a research confidence, where there is one |
| `saidAt`, `at` | when it was said or measured; when BRAVOH learned it |
| `retiredAt`, `retiredBy`, `retiredWhy` | on `track` only: when it stopped holding, what replaced it, why |
| `from` | `their word` (they said or wrote it), `measured` (code measured their work) or `reading` (a reading by BRAVOH or its team) |

A choice (in `choices.rows`) is one act of theirs, never a reading:

| field | what it holds |
| --- | --- |
| `at` | when they chose (ISO 8601) |
| `kind` | `daw` their verdict on a move BRAVOH made in their DAW (`kept`, `changed`, `beside`, `saved`, `stopped`, `reverted`, `restarted`); `pair` one take of a part over the one playing; `take` a take they picked among several; `dare` what came of a dare (`kept`, `refused`, `answered`, `silent`); `dna` a line of their Style DNA they wrote or put back, or a reading they confirmed or refused; `term` a tap on their terms |
| `what` | what it was about: the DAW and move, the part, the conversation, the dare's words, the strand, the term |
| `chosen` | what they chose |
| `over` | what they chose it over, where that is known: the take playing, the takes passed over, the line it replaced, the term's answer before |
| `held` | `true` on a dare thrown without their Style DNA's brief (BRAVOH's own holdout) |
| `source` | the row it was read from, `<store>:<id>` |

## Connect

The door is an MCP server at `https://studio.bravoh.ai/api/mcp`, protected by OAuth 2.1.

1. Discover: `GET /.well-known/oauth-authorization-server/api/auth` (RFC 8414) and
   `GET /.well-known/oauth-protected-resource/api/mcp` (RFC 9728).
2. Register: dynamic client registration at the `registration_endpoint` (RFC 7591) with
   `"scope": "dna:read"`, or a Client ID Metadata Document (your client id is the URL of your
   metadata, with `scope` in it). A client that names no scope is given the whole belt instead.
3. Ask the artist: authorization code with PKCE (S256) at the `authorization_endpoint`,
   `scope=dna:read`, `resource=https://studio.bravoh.ai/api/mcp`. They sign in and see what you
   read: their Style DNA, including their stated terms for AI, read-only; you cannot ask BRAVOH
   anything or see their conversations. Add `offline_access` to stay connected.
4. Exchange the code at the `token_endpoint` (with `code_verifier` and the same `resource`).
5. Call the door with `Authorization: Bearer <token>` over MCP streamable HTTP. A `dna:read` token
   sees two tools:
   - `read_style_dna_file` `{ who? }`: the signed file above. `who` names a roster artist.
   - `read_style_dna`: every DNA of the studio as BRAVOH holds it, with terms, unsigned.

Any other tool answers as unknown. The artist can disconnect you in Settings at any time: your next
call answers 401 `this app is no longer connected`.

`scripts/dna-reader.mjs` does all of this in one file of Node 22 with nothing to install:

```bash
node scripts/dna-reader.mjs https://studio.bravoh.ai
```

## The public card

When an artist puts their Style DNA card on their page (their own yes, off by default), the same card
is a signed record anyone can fetch, with no account:

`GET https://studio.bravoh.ai/api/dna/card/<page slug>` answers `{ document, signature, jwks }` with

```json
{ "version": "bravoh.dna-card/2", "id": "…", "made": "…", "subject": "…", "grant": "card:<subject>",
  "name": "<the name their page wears>", "page": "https://next.bravoh.ai/<slug>", "read": [ … ],
  "lines": [ … ], "terms": { … }, "choices": { "kept": 0, "undone": 0 } }
```

It is the page's own unsigned `<page>/dna.json` (`bravoh.dna-card/1`) with the four fields a consent
check reads. The card is what their page shows and nothing more: one line per kind of who they are (persona, sound,
words), their stated terms for AI, how many of BRAVOH's moves they kept and undid. It is the public
answer to "is this that artist, and what did they say about AI": the page's name, BRAVOH's
signature, and a grant that leaves the status list the moment they take the card off their page.

## Status

A signature proves BRAVOH made the file. It does not prove the artist still stands behind it. For
that, BRAVOH publishes one signed **status list**, the same `{ document, signature, jwks }` shape:

```json
{ "version": "bravoh.dna-status/1", "made": "2026-12-10T21:00:00Z",
  "subjects": { "<subject>": "<since>" }, "grants": { "share:<id>": "<since>" } }
```

`GET https://studio.bravoh.ai/api/dna/status`, open to anyone, at most a minute old. It is an
allow-list: it names every subject and grant whose consent stands, each with the time from which a
file of it is still their word.

- A subject's `since` is when the artist last changed their stated terms. A file made before it
  states terms they no longer hold (**superseded**).
- A subject the list does not name is **withdrawn**: the artist erased their account.
- A grant the list does not name, or whose `since` is after the file was made, is **revoked**: the
  artist took back the label's yes, the label or the artist took back the share, or it expired. A yes
  given again never revives a share made under the old one.
- A list made before the file cannot speak for what is newer than it: fetch a fresh one.

Fail closed: whatever the list does not name is not consented to.

## Share

A label passes one artist's Style DNA to a third party (an agency, a sync house) by a link, not by
forwarding the file:

- `POST /api/label-dna/:id/shares` `{ to, days? }`, the label's leadership, on an artist whose yes
  to the label stands. Answers `{ id, url, expiresAt }`; 30 days unless `days` says otherwise, never
  past 90.
- `GET <url>` (`/api/dna/shared/<token>`) needs no account. It answers the signed file made fresh at
  that moment, with `grant: "share:<id>"`, or 404 once the share stops standing. The token is the
  credential; BRAVOH keeps only its hash.
- The label lists and takes back its links: `GET` and `DELETE /api/label-dna/:id/shares[/:share]`.
- The artist sees every link made to their DNA and takes any back from their own session:
  `GET` and `DELETE /api/label-access/:id/shares[/:share]`. Taking back their yes to the label ends
  every link the label made.
- A file the third party already holds stops verifying at the next status list.

## Brands and clients

Style DNA is not only an artist's. A brand, an agency's client or a talent agency's roster names
the same record; where this spec says "artist", read whoever the DNA is. The roles map one to one:

- The **agency** (or a brand's in-house team) is the label: its members are the team seats, each
  with the clients it may reach.
- The **client** (Coca-Cola, say) is a roster row. With no account of its own, its DNA is the
  agency's own reading of it, filed under the agency (`grant: null` on the team's copy). Once the
  client has an account and links it, the client's yes is the consent: `label:<id>`, and taking it
  back ends every read and every link the agency made, at the next status list.
- **Five people on the account, freelancers included**, get one link each (`POST
  /api/label-dna/:id/shares` `{ to, days? }`): each named, each with its own last day, each taken
  back alone.

## Agent context

The same DNA as Markdown an agent loads as context, for people who work with their own agents
rather than in BRAVOH. Ask either door for it with `?format=md` or `Accept: text/markdown`:

- `GET /api/dna/shared/<token>?format=md`: stands until the link's own `expiresAt`.
- `GET /api/label-dna/:id?format=md`: a team member's copy, standing 7 days.

The file is a front matter of one JSON value per line, then the text:

```text
---
version: "bravoh.dna-context/1"
id: "<the DNA file's id>"
made: "<when it was made>"
expires: "<its last moment>"
subject: "<the subject>"
grant: "share:<id>"
body: "sha256:<hex of the text below>"
signature: "<detached compact JWS over the canonical JSON of the seven fields above>"
jwks: "https://studio.bravoh.ai/api/auth/jwks"
---
# Coca-Cola: Style DNA
… who they are now, what they hold to, what they turn down, where they are going, their terms
```

- `body` is the SHA-256 of the text after the closing `---`, line ends read as `\n` and trailing
  newlines dropped, so a file re-saved on Windows still verifies.
- The seven fields are signed like a DNA file, with the same key; `signature` and `jwks` sit beside
  them. Any other field makes the file malformed: an unsigned line is never read.
- `id`, `made`, `subject` and `grant` are the DNA file's own, so the status list speaks for both.

`verifyContext` (`@bravoh/dna-verify/context`, and the CLI on a `.md` file) refuses, in order:
`malformed`, `bad-signature` (another key, or a byte of the text changed), `unknown-version`,
`expired` (offline, by the file's own date), then the status list's verdicts (`revoked`,
`withdrawn`, `superseded`, as for a DNA file).

**What it cannot do.** A copy cannot be called back. Revocation stops the link from answering and
makes every copy fail the check; the date ends a copy even offline. An agent that never checks keeps
reading what it was given, so the text tells it, first, until when and under which list it stands,
and the link, not the file, stays the source: fetch it again before acting.

## Sound

The words in a file say who an artist says they are. The `sound` block lets a reader rank how close a
song sits to their catalogue: the mean of the artist's song embeddings, signed with the rest of the
document. It is an identification score, not authentication: it never proves who made a file.

```json
"sound": { "model": "laion/clap2-large-audioxl-s1B", "weights": "sha256:a4d87ec5…",
           "songs": 12, "centroid": "<960 little-endian float32, base64url>" }
```

- **The model** is CLAP2-L (`laion/clap2-large-audioxl-s1B`, Apache-2.0), pinned by revision
  `38a42731` and by the sha256 of `open_clip_model.safetensors`. `weights` names that hash, and a
  verifier refuses a centroid or a song embedded by any other weights. `packages/dna-verify/sound-model.json`
  carries the pin, the centring vector and the calibration.
- **A song's embedding**: mono at 32 kHz, the middle 30 s of a longer file, padded with silence to
  26 s if shorter, through `encode_audio` at unit length. `packages/dna-verify/embed.py` is the
  reference (`uv run embed.py song.wav`). It checks the weights' hash before loading them. On 24
  of the paper's clips it reproduces the paper's stored embeddings at cosine ≥ 0.996, median 1.000.
- **The centroid**: each song's embedding minus the published centre, at unit length; their mean,
  at unit length (`soundCentroid`).
- **The score**: the cosine between a song, centred the same way, and the centroid
  (`soundMatch`). It comes with what that score has meant: `falseAccept`, the share of other
  artists' songs that score this high, and `trueAccept`, the share of the artist's own songs from an
  album the centroid never heard. Each is [rate, low, high] at 95%. The verdict is `consistent` (with their
  catalogue) when the upper bound on false accepts is at most 1% (score ≥ 0.53), `weak` at most 5%
  (≥ 0.36), and otherwise `no-evidence`.

```bash
npx @bravoh/dna-verify file.json --jwks jwks.json --status status.json --sound song.wav
# sound (an identification lead, not authentication): consistent, score 0.79; other artists this high 0.02% [0.01, 0.03]; their own unheard albums 6.36% [3.59, 9.45]
```

### What it was measured on

The DNA paper's protocol (research/dna-paper, E1), on its leak-free cohort: 4,264 songs by 301
independent FMA artists. An independent audio fingerprint (Chromaprint, bit-error rate under 0.20)
then finds 48 same-recording pairs, and removing them leaves 4,206 songs by 298 artists. Each artist
enrols 4 songs, and the test songs all come from one album kept out of enrolment. There are 10
enrolment draws, and the 95% intervals come from a bootstrap over artists. The shipped path, float32
on the wire, reproduces the paper's cross-album top-1 exactly: **28.9% [24.2, 33.8]** on 151 artists
after deduplication, and 28.2% [23.5, 32.9] on 153 before it. Run blind, the centre and the thresholds
come from one half of the artists and are applied to the other half, in both directions, so no artist
is scored by numbers that saw it:

| blind, 151 artists, cross-album, deduplicated | measured |
| --- | --- |
| the right artist first among 298 | **28.9%** [24.3, 33.7] (chance 0.34%) |
| own unheard album accepted at the 1% threshold | 38.6% [33.3, 44.0] |
| other artists accepted at the 1% threshold | 0.88% [0.75, 1.02] |
| own unheard album accepted at the 5% threshold | 63.8% [58.8, 68.7] |
| other artists accepted at the 5% threshold | 4.6% [4.3, 4.9] |

The shipped centre and calibration are fit on all 298 artists, and give the same thresholds (0.53,
0.36). `research/dna-sound/blind.py dedup` reproduces every number, and `results/blind-dedup.json` holds them.

### What it does not say

- **It tells artists apart. It does not tell an artist from an AI clone of their own recordings.**
  In BRAVOH's impersonation bench (research/impersonation-bench/RESULTS.md on lane/imp-bench,
  8584b8dd5; 158 artists, one blind run), a Stable Audio clone of an artist's own clip passes as them 29.4% [23.7, 35.1] of the time;
  identity AUC against the clone is 0.64. Audio alone is not proof of who made a file. The signed
  record of who made it, and with whose consent, is the proof, and for one song a signed original is ("Signed originals"); the sound score is a lead.
- **Copying scores as them.** The score is closeness, and a copy is closest: in the DNA paper's E4,
  the artist's own 5 s looped finds them 34.9% of the time among 301, above an SA3 continuation of
  it (18.6%) and MusicGen's (13.3%). A high score never says a song is original, or theirs.
- A miss is not a denial. At the 1% threshold, six in ten of the artist's own songs from a new album
  fall below it.
- It is measured on independent artists' 30 s previews and whole mixes. Chart pop, vocals alone over
  another beat, and a gallery larger than 298 are unmeasured.

## Signed originals

The sound score is a lead. A signed original is proof: the master is signed at the source, by
whoever registers the release, before it leaves them. A song then reads in two layers:

1. **`verified-original`**: an issuer the reader trusts has signed a check saying these exact bytes
   carry a release it registered to this artist, and the artist's record and consent still stand.
2. Otherwise, the sound ladder from "Sound": `consistent`, `weak`, `no-evidence`, each an
   identification lead, or `unverified` when the record carries no centroid.

A missing signature says nothing against the artist. Most releases are not signed, so an unsigned
song falls to the lead, never to "not theirs".

### Issuers and their keys

An **issuer** is whoever registers releases and signs them at the source: a collecting society, a
label, a distributor, or BRAVOH. BRAVOH is one issuer among them, with no special standing. Each issuer
holds its own:
- **signing key**, published as a JWKS at its own address (`KeysUri` in the DDEX proposal);
- **watermark key** (audiowmark), so only that issuer reads its marks;
- **C2PA certificate**;
- **registry**, mapping each `release` (a random 128-bit id, unique within that issuer) to
  `{ artist, master: "sha256:…", made }`.

An issuer is named by an id. Under DDEX that is its DPID, and BRAVOH is `bravoh.ai` until it has one.

**The reader picks the roots.** `trust` is the reader's own list of issuers and their JWKS:
`{ "<issuer>": <JWKS> }`. A society lists its own key, and a label lists its own and, if it chooses,
the society's. The verifier trusts no issuer by default, BRAVOH included: a check from an issuer
missing from `trust` is `untrusted-issuer`. Only the command line fills `trust` with `bravoh.ai` when
`--trust` is absent, and it prints which issuer signed.

### At the source, and the check

The issuer marks the master with a watermark whose payload is the `release`, and with a C2PA
manifest signed by its certificate, carrying the assertion `ai.bravoh.original`
`{ issuer, release, artist }`.

**The check** is the issuer's answer for one file, signed with its key:

```json
{ "version": "bravoh.original-check/2", "issuer": "<issuer id>", "id": "<uuid>", "made": "<iso>",
  "file": "sha256:<hex of the bytes checked>",
  "release": "<32 hex>" | null,
  "artist": { "issuer": "<the record's issuer>", "subject": "<the record's subject>" } | null,
  "by": ["mark"] | ["c2pa"] | ["mark", "c2pa"], "read": "plain" | "speed" | "pitch-1" | "pitch+1",
  "fingerprint": "<32 hex>" | null }
```

- `issuer` is inside the signed document and must match the keys that verify it. A check naming
  `siae.it` but signed by another key is `bad-signature`.
- `artist` names the consent record the release belongs to. A `bravoh.dna` record's issuer is
  `bravoh.ai`, so a society's check can point at a BRAVOH record. Its own record format can be
  pointed at the same way.
- `file` is the sha256 of the bytes that were checked, the upload, not the master. A reader holding
  other bytes gets `other-file`.
- `by` names what found the release, and `read` how the watermark was read: plain, through a speed
  search, or with a ±1 semitone shift undone first. Each is still an exact 128-bit match.
- `fingerprint` names a release whose signed recording the file sounds like, found by an audio
  fingerprint with no watermark or manifest. It is never proof, because a clone made from the signed
  file can match it. The verifier answers `fingerprint-only` and falls to the sound lead.

**Who can produce a check.** Only the issuer: only its watermark key reads the mark, and only its
signing key signs. Verifying a check is offline, and the reader needs nothing but the check, the
record and the JWKS it chose. Getting a check for a new file means asking the issuer. A reader that
is itself an issuer, such as a society checking its members' releases, asks no one.

`verifyTrack(record, { jwks, status, sha256, check, trust, embedding })` (`@bravoh/dna-verify/track`)
says `verified-original` only when all of these hold:
- the record verifies and its consent stands;
- the check's `issuer` is in `trust` and its signature verifies under that issuer's keys alone;
- its version is `bravoh.original-check/2`;
- its `file` is the sha256 of the bytes in hand;
- `release` is set and was found by `mark` or `c2pa`;
- `artist` is this record's issuer and subject.

Anything less comes back with `original.reason` next to the sound lead. The reasons are
`untrusted-issuer`, `bad-signature`, `other-file`, `other-artist`, `not-signed`, `fingerprint-only`
and `unknown-version`.

```bash
npx @bravoh/dna-verify record.json --jwks jwks.json --status status.json \
  --song song.wav --check check.json --trust trust.json   # trust.json: {"siae.it": "siae-jwks.json"}
# verified-original: siae.it signed that these bytes carry its release
#   ea7db0b7…, registered to this artist (found by mark and c2pa)    exit 0
npx @bravoh/dna-verify record.json --jwks jwks.json --status status.json \
  --song song.wav
# sound (an identification lead, not authentication): consistent,
#   score 0.80; …                                                    exit 4
```

### What survives a platform

BRAVOH's signed-original bench (research/signed-original on lane/imp-bench, B4) puts signed
originals through what platforms serve: 602 signed originals by 301 artists, one issuer's key, scored on 11 Dec
(research/signed-original/RESULTS.md on lane/imp-bench, 650c1b088; the 95% intervals are Wilson).
Across the 10 platform transforms the watermark names the release in 88.1% [87.3, 88.9] of 6,020 reads.
- The watermark read the exact release in all 2,408 reads after MP3 128, AAC 128, Opus 96 and a
  three-codec re-encode chain. It read 601 of 602 after +5% speed and 600 of 602 after a 15 s excerpt.
- It read 89.5% [86.8, 91.7] of 8 s excerpts, and 96.2% [94.9, 97.1] after a ±1 semitone pitch
  shift, using the inverse-pitch search.
- It read 0 of 602 after +5% tempo with pitch kept. The fingerprint (Panako) still matched 82.4% of
  those, and watermark or fingerprint together reached 97.8% [97.4, 98.2] of all reads.
- The C2PA manifest survives only the untouched file: 602/602 untouched, 0 after any re-encode.
  On a platform copy, the proof is the watermark.
- **A clone made from the signed master does not carry the signature.** The bench made two Stable
  Audio clones of each master, one regenerating the whole clip and one continuing its first 5 s.
  For 288 clones (a fixed 1-in-4 sample of originals), taken as they are, through AAC 128 and +1
  semitone, 0 of 864 reads found a registered release and 0 carried a manifest: 0 of 288 clones,
  at most 1.3% at 95%.
- **An unsigned song never reads as signed.** Real songs never signed (626, through AAC 128 and +1
  semitone) and songs marked by another issuer's key (300) gave 0 registered releases in 1,552
  reads: at most 0.25% at 95%.
- **The fingerprint points at the recording, not at the sound.** It matched 0.2% of the clones
  (7 of 3,612 reads) and 0.1% of unsigned songs (6 of 5,216, same-artist matches). A
  `fingerprint-only` answer is therefore a strong lead: the upload matches that signed recording.
  It is still not proof, because only a read release id names a signed release.

**Not built yet.** The registry and a door that issues signed checks are a product lane. Until then, no
live file can be `verified-original`. The verifier and this format are ready for it; `packages/dna-verify/test/track.test.ts`
fixes the ladder.

## Verify

`@bravoh/dna-verify` (`packages/dna-verify`, Apache-2.0, Node 22, no dependencies) checks a file
against keys and a status list you hold. With both on disk it never touches the network:

```bash
curl -s https://studio.bravoh.ai/api/auth/jwks > jwks.json
curl -s https://studio.bravoh.ai/api/dna/status > status.json
npx @bravoh/dna-verify bravoh-style-dna.json --jwks jwks.json --status status.json
# ok: bravoh.dna/6 <id>, made <made>, grant share:<id>, consent checked     (exit 0)
# fail: revoked: share:<id> was taken back                                  (exit 1)
```

```js
import { verifyDna } from "@bravoh/dna-verify";
const verdict = verifyDna(file, { jwks, status }); // { ok: true, ... } or { ok: false, reason, detail }
```

Its reasons: `malformed`, `bad-signature`, `old-version` (an older shape:
`/3` and before carry no consent to check), `unknown-version`, `no-status`, `bad-status`, `stale-status` (a list older than 24 hours,
`maxStatusAgeMs`), `status-older-than-file`, `withdrawn`, `superseded`, `revoked`. `status: false`
checks the signature and version alone and says `consent: "unchecked"`.

By hand: split `signature` into `header`, an empty middle and `sig`; decode `header`, which holds
`alg` and `kid` and nothing else; pick that key from BRAVOH's JWKS; verify `sig` over
`header + "." + base64url(canonical JSON of document)`: `EdDSA` on an Ed25519 key, or
`ES256`/`ES384`/`ES512` with the raw r||s signature on P-256/P-384/P-521. Then read the status list
as above.

### What the verifier refuses, and why

| attack | what stops it |
| --- | --- |
| a forger signs with their own key and names their JWKS in `jwks` | the file's `jwks` is never read; keys come from the caller |
| a forger reuses BRAVOH's `kid` | the signature fails against BRAVOH's key |
| `alg: none`, `HS256` with the public key as a secret, `b64: false`, extra header fields | only `EdDSA`/`ES*`, and a header of `alg` and `kid` alone |
| an `ES256` header over a key of another curve | the key's curve must match the algorithm |
| one changed byte in the document, or a re-saved file | the canonical JSON is signed: a re-save verifies, an edit does not |
| an old file from before the artist changed their terms | `superseded` |
| a file whose share or label yes was taken back | `revoked` |
| a `/3` file, which names no consent | `old-version` |
| a stale or forged status list | `stale-status`, `bad-status` |

Into a track's Content Credentials: `@bravoh/dna-verify/c2pa`, see `docs/dna-c2pa.md`.

What it does not decide: whether a voice or a track is really this artist. That is a measurement,
not a signature, and BRAVOH measures it apart, on a held-out impersonation bench.

## What you must honour

The terms are the artist's stated terms, read at the moment the file was made. They are not a
licence, and BRAVOH grants nothing on the artist's behalf.

- `no` means no. Do not use their voice, likeness, style or work for training, or their work in a
  research study, under that term.
- `research` is a study where people rate their work (a blind "which is AI?" test of style clones,
  say), apart from training. Its yes covers their words, captions and sound in the study; any image or video of them also needs `likeness` yes.
- `ask` means ask the artist, through them, each time, before you do it. A term they never set is
  `ask`.
- `yes` holds only within its `condition`, word for word.
- Read the file again before you act on it: an artist can change a term or disconnect you, and an
  older file is not their word today.
- The DNA is theirs. Do not resell it, publish it, or carry it into another artist's work.

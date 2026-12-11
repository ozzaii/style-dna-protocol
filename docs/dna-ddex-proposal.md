# Proposal to DDEX: an artist identity and consent reference, and a signed original

Draft, 10 Dec 2026; two layers (a signed original as proof, the artist's sound as a lead) added 11 Dec. The form, field by field, and the channel: `docs/dna-ddex-change-request.md`.
Owning groups: the ERN Working Group (ERN, PIE) and the AI Working Group (the Generative AI Declaration
standard, GAI-D, publishing early 2027).

## The gap

DDEX can say that AI was used. It cannot say who the artist is, in a form a machine can check, or what
the artist has agreed to.

- ERN 4.3.1 added `ContainsAI` (`All`, `Partly`, `None`) on `SoundRecording`, `Release`, `Image`,
  `Text` and `Video`, and `AiContribution` on `Contributor`, with `GenerativeAI` as a
  `SpecialContributorType`.
- The allowed value sets added `UseType` values `UseForGenerativeAI`, `UseForNonGenerativeAI`,
  `UseForTrainingGenerativeAI` and `UseForTrainingNonGenerativeAI`. They sit in a deal, and their
  definition says they speak for the rights controller of the recording, under a bilateral agreement.
- PIE 1.0, MEAD 1.1 and ERN 4.3.2 name parties by `ISNI`, `IpiNameNumber`, `DPID` and
  `ProprietaryId` with a `Namespace`. None of them carries a field for the artist's own consent on their
  voice, likeness, style or training, or a pointer to a record of it that can be checked.

So a release can declare `ContainsAI: Partly`, but a distributor cannot check that the voice in it was
used with the artist's yes, or that the yes still stands today.

## The proposal

One optional composite, `ArtistConsentReference`, on `ddexC:Contributor` and on PIE's party record:

| element | cardinality | what it holds |
| --- | --- | --- |
| `Issuer` | 1 | who keeps the record (a DPID) |
| `RecordUri` | 1 | where a reader fetches the signed record, with the artist's consent |
| `Subject` | 1 | the artist's stable pseudonym at that issuer |
| `Grant` | 0-1 | the consent this release relies on, as the issuer names it |
| `StatusUri` | 1 | the issuer's signed list of consents that still stand |
| `KeysUri` | 1 | the issuer's public keys (JWKS, RFC 7517) |
| `RecordVersion` | 1 | the record format and version |
| `StatedTerms` | 0-4 | `voice`, `likeness`, `style`, `training`, each `Yes`, `No` or `Ask`, as the record stated them when the message was made |

`StatedTerms` is a copy for readers that cannot fetch the record. The signed record is authoritative,
and a reader acts only on a record that verifies and whose consent still stands.

Allowed values: a new set `ArtistConsentTerm` (`Voice`, `Likeness`, `Style`, `Training`) and
`ArtistConsentAnswer` (`Yes`, `No`, `Ask`).

And a second optional composite, `SignedOriginalReference`, on `SoundRecording`. It ties the recording
to the artist whose consent record `ArtistConsentReference` points at:

| element | cardinality | what it holds |
| --- | --- | --- |
| `Issuer` | 1 | who registered the original and signed it at the source: a society, a label, a distributor or BRAVOH (a DPID) |
| `ReleaseId` | 1 | the issuer's id for this original, carried in its audio watermark and its C2PA manifest |
| `CheckUri` | 1 | where a recipient gets the issuer's signed check for the bytes it holds |
| `KeysUri` | 1 | the issuer's own public keys (JWKS, RFC 7517), which sign its checks |

## Two layers: a lead and a proof

A recipient asks one question of a recording that names an artist: is this theirs? There are two
answers, and the message has to keep them apart.

- **The proof is a signed original.** The issuer marks the master at the source with its own
  watermark key, carrying the `ReleaseId` as payload, and with a C2PA manifest signed by its own
  certificate. For any copy, the issuer signs a check with its own key, naming the sha256 of the
  bytes it checked, the release it found and the artist it is registered to. Every issuer holds
  its own keys, and every recipient picks which issuers it trusts. A society can trust only its own
  key. No issuer is a root by default, BRAVOH included. In BRAVOH's bench of 602 signed originals:
  - the watermark reads the exact id in all 2,408 reads after MP3, AAC and Opus re-encodes and a
    re-encode chain;
  - it reads 601 of 602 after a +5% speed change, 600 of 602 after a 15 s excerpt, and 96.2%
    [94.9, 97.1] after a ±1 semitone pitch shift;
  - a +5% tempo change with the pitch kept erases it (0 of 602);
  - the manifest is gone after any re-encode, so on a platform copy the watermark carries the proof.

  The same bench answers the two questions a society asks. AI clones made from the signed masters
  carry no signature: 0 of 288 clones, at most 1.3% at 95%. Unsigned songs never read as signed:
  0 registered ids in 1,552 reads of never-signed songs and songs marked by another issuer, at most
  0.25%.
- **The lead is the artist's sound.** Without a signed original, a recipient can still rank how close
  a recording sits to the artist's catalogue. That is identification, not authentication, because
  an AI clone or a copy of their recordings scores as them.

The message says which layer it relies on. A recording with a `SignedOriginalReference` whose check
verifies, signed by an issuer the recipient trusts, is the artist's. A recording without one is, at
most, a lead. A missing signature says nothing against the artist, since most releases are unsigned.

## Why this shape

- **Identity and consent are the artist's, not the deal's.** `UseForTraining*` belongs to the rights
  controller of the recording. An artist's voice and likeness travel across labels and releases, so
  their consent needs its own record.
- **Pointers, not copies.** Consent changes. A field copied into a message on the day it was sent is out
  of date the day the artist changes their mind. A signed record with a revocation list stays current.
- **Any issuer, its own keys.** Each composite names an issuer, a format and that issuer's keys. A
  society will not take a startup's key as the root of an artist's identity, and it doesn't have to. BRAVOH's Style DNA format
  (`bravoh.dna/6`, its status list and the open verifier `@bravoh/dna-verify`) is one implementation.
  A collecting society or a label can run another.
- **It fits what exists.** It sits beside `ContainsAI` and `AiContribution`, and it keys parties the
  way PIE already does.

## A reference implementation

- Spec: `docs/dna-spec.md` (the record, the status list, the share link).
- Verifier: `@bravoh/dna-verify`, Apache-2.0, offline, with tests for forged signatures, revoked
  consent and old versions.
- Records: a signed public card for every artist who puts their card on their page
  (`/api/dna/card/<page>`), withdrawn the moment they take it off.
- Signed originals: the verifier's `verifyTrack` answers `verified-original` only when a check
  (`bravoh.original-check/2`) is signed by an issuer in the recipient's own trust list, is about
  exactly the bytes in hand, and names a release that issuer registered to the artist, found by
  watermark or manifest. A check from an issuer the recipient never chose proves nothing. A fingerprint match is never proof.
  Otherwise it gives the sound lead and says why the check did not prove it. The registry and the
  door that signs checks are BRAVOH's next build.
- Sound, the lead: the record can carry the artist's audio centroid, signed, with the sha256 of the
  model that made it. It was measured blind across albums, on 151 independent artists with a gallery
  of 298 and duplicates removed by audio fingerprint. The right artist comes first for 28.9%
  [24.3, 33.7] of songs, and 0.88% of other artists' songs pass the strict threshold. It tells
  artists apart, but it does not tell an artist from an AI clone of their own recordings: a clone
  passes 29.4% of the time in BRAVOH's impersonation bench.

## Try it

The verifier is open (Apache-2.0) and checks offline. Below are a signed original from the bench
(FMA track 3833, CC BY, watermark and manifest) and the same clip unsigned, against the artist's
record. The output is verbatim. The check is signed by a test key standing in for a society
(`siae.it`), which the recipient lists in its own `trust.json`. The recipient needs nothing else
from the issuer once it holds the check, but only the issuer can make one: only its watermark key
reads the mark, and only its signing key signs. Given a trust list without `siae.it`, the same check
answers `untrusted-issuer` and the song falls to the lead.

```text
$ cat trust.json
{"siae.it":"siae-jwks.json"}
$ npx @bravoh/dna-verify record.json --jwks jwks.json --status status.json \
    --song 003833_signed_c2pa.wav --check check-siae.json --trust trust.json
ok: bravoh.dna/5 e2e-190, made 2026-12-11T06:12:43.597Z, grant their own copy, consent checked
verified-original: siae.it signed that these bytes carry its release
  ea7db0b77e80007ddbad980240c20636, registered to this artist
  (found by mark and c2pa, read plain)                                     exit 0

$ npx @bravoh/dna-verify record.json --jwks jwks.json --status status.json \
    --song unsigned-3833.embedding.json
ok: bravoh.dna/5 e2e-190, made 2026-12-11T06:12:43.597Z, grant their own copy, consent checked
sound (an identification lead, not authentication): consistent, score 0.80;
  other artists this high 0.01% [0.01, 0.02]; their own unheard albums 5.78% [3.12, 8.75]
                                                                           exit 4
```

The two layers, measured:
- **The proof:** the signed original's watermark survival above; a clone of a signed master reads
  as signed in 0 of 288, and an unsigned song in 0 of 1,552 reads.
- **The lead:** the right artist is first among 298 for 28.9% [24.3, 33.7] of songs from an album
  the centroid never heard (chance 0.34%). Other artists pass the strict threshold at 0.88%, and an
  AI clone passes as the artist 29.4% of the time.

## Open questions for the working group

1. Should this sit in ERN, in PIE, or in GAI-D once it is published?
2. Should a `ContainsAI` value other than `None` require an `ArtistConsentReference` on each
   contributor whose voice or likeness was used?
3. Can an existing namespace hold `Subject`, or does it need an ISNI-linked form?
4. Should `SignedOriginalReference` sit beside the existing C2PA references in ERN, or replace them?

Sources, checked 10 Dec 2026: the ERN 4.3.2 data dictionary (`ContainsAI`, `AiContribution`,
`DetailedPartyId`), the AVS `UseType` set (version 012, 16 Sep 2026), PIE 1.0 section 6.2, Board-3227
Annex C §C.4 (who may submit a change request), and DDEX's 5 Nov 2026 note on GAI-D.

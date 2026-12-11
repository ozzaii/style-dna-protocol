// ONE SONG AGAINST ONE ARTIST (docs/dna-spec.md, "Signed originals"): two layers. A signed original
// is proof: an issuer the reader trusts (a society, a label, BRAVOH) signs, with its own key, that
// these exact bytes carry a release it registered to this artist. Without one, the sound score is a
// lead and says so. The reader, never BRAVOH, decides whose keys are a root.
import { verifyDna, verifySignature } from "./index.mjs";
import { soundMatch } from "./sound.mjs";

export const ORIGINAL_CHECK_VERSION = "bravoh.original-check/2";
// The issuer of every bravoh.dna record: the artist reference a check points at.
export const BRAVOH_ISSUER = "bravoh.ai";
const FOUND_BY = new Set(["mark", "c2pa"]);
// How the watermark was read: plain, through a speed search, or with a ±1 semitone shift undone first.
const MARK_READS = new Set(["plain", "speed", "pitch-1", "pitch+1"]);
const RELEASE = /^[0-9a-f]{32}$/u;
const fail = (reason, detail, more = {}) => ({ ok: false, reason, detail, ...more });

/**
 * AN ISSUER'S SIGNED ANSWER FOR ONE FILE, READ AGAINST THE FILE IN HAND: `trust` is the reader's
 * own list of issuers and their JWKS; the check must name one of them and verify under that
 * issuer's keys alone. It must be about exactly these bytes (`sha256`, hex), name a release that
 * issuer registered to `artist` ({ issuer, subject } of the record in hand), found by the
 * watermark (with how it was read) or the manifest. A fingerprint match is never proof, since
 * clones match too: it comes back as `fingerprint-only` with the release it matched.
 */
export const verifyOriginal = (check, { trust, sha256, artist }) => {
  if (!check?.document || typeof check.document !== "object")
    return fail("malformed", "not a { document, signature } check");
  const doc = check.document;
  if (typeof doc.issuer !== "string" || !trust || !Object.hasOwn(trust, doc.issuer))
    return fail("untrusted-issuer", `${doc.issuer} is not an issuer this reader trusts`);
  if (!verifySignature(check, trust[doc.issuer]))
    return fail("bad-signature", `the check is not signed by ${doc.issuer}'s keys`);
  if (doc.version !== ORIGINAL_CHECK_VERSION)
    return fail("unknown-version", `${doc.version}: this verifier reads ${ORIGINAL_CHECK_VERSION}`);
  if (typeof sha256 !== "string" || doc.file !== `sha256:${sha256.toLowerCase()}`)
    return fail("other-file", "the check is about other bytes than the file in hand");
  const theirs = doc.artist?.issuer === artist.issuer && doc.artist?.subject === artist.subject;
  const by = Array.isArray(doc.by) ? doc.by : [];
  const found =
    typeof doc.release === "string" &&
    RELEASE.test(doc.release) &&
    by.length > 0 &&
    by.every((one) => FOUND_BY.has(one)) &&
    (!by.includes("mark") || MARK_READS.has(doc.read));
  if (found) {
    if (!theirs) return fail("other-artist", "the release is registered to another artist");
    return {
      ok: true,
      issuer: doc.issuer,
      release: doc.release,
      by,
      read: doc.read,
      checked: doc.made,
    };
  }
  if (typeof doc.fingerprint === "string" && RELEASE.test(doc.fingerprint) && theirs)
    return fail(
      "fingerprint-only",
      `sounds like the signed recording of release ${doc.fingerprint}; not proof`,
      { fingerprint: doc.fingerprint },
    );
  return fail("not-signed", "no registered release found in these bytes");
};

/**
 * THE LADDER: `verified-original` when the artist's record stands and a trusted issuer's check
 * proves these bytes are their signed release; otherwise the sound lead (`consistent`, `weak`,
 * `no-evidence`), or `unverified` with neither. `original` says why a check did not prove it.
 * No standing record, no answer about the artist at all.
 */
export const verifyTrack = (
  dnaFile,
  { jwks, status, now, sha256, check, trust, embedding } = {},
) => {
  const dna = verifyDna(dnaFile, { jwks, status, now });
  if (!dna.ok) return dna;
  const facts = { subject: dna.subject, record: dna.id, consent: dna.consent };
  const original = check
    ? verifyOriginal(check, {
        trust,
        sha256,
        artist: { issuer: BRAVOH_ISSUER, subject: dna.subject },
      })
    : undefined;
  if (original?.ok)
    return {
      ok: true,
      verdict: "verified-original",
      issuer: original.issuer,
      release: original.release,
      by: original.by,
      read: original.read,
      ...facts,
    };
  const why = original
    ? {
        original: {
          reason: original.reason,
          detail: original.detail,
          fingerprint: original.fingerprint,
        },
      }
    : {};
  if (!embedding || !dnaFile.document.sound)
    return { ok: true, verdict: "unverified", ...why, ...facts };
  const sound = soundMatch(embedding, dnaFile.document.sound);
  if (!sound.ok) return { ok: true, verdict: "unverified", sound, ...why, ...facts };
  return { ok: true, verdict: sound.verdict, lead: true, sound, ...why, ...facts };
};

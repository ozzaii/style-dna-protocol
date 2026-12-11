// THE OFFLINE VERIFIER OF A BRAVOH STYLE DNA FILE (docs/dna-spec.md). Node 22, nothing to install.
// A file is { document, signature, jwks }: the signature a detached compact JWS (RFC 7515 appendix F)
// over the document's canonical JSON. A verdict needs three things the caller holds: the file,
// BRAVOH's keys (JWKS) and BRAVOH's signed status list. With all three on disk it runs offline.
import { createPublicKey, verify } from "node:crypto";

export const BRAVOH_JWKS = "https://studio.bravoh.ai/api/auth/jwks";
export const BRAVOH_STATUS = "https://studio.bravoh.ai/api/dna/status";
/** The document versions this verifier reads; an older one is refused, a newer one is unknown. */
export const DNA_VERSION = 6;
/** Every signed record it reads, by kind: the whole DNA, and the public card an artist put on their page. */
export const KINDS = { "bravoh.dna": DNA_VERSION, "bravoh.dna-card": 2 };
export const STATUS_VERSION = "bravoh.dna-status/1";
/** How old a status list may be before a verdict refuses it. */
export const STATUS_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** One spelling of a JSON value: keys in UTF-16 code-unit order, no whitespace (apps/api dna-sign.ts). */
export const canonical = (value) => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(",")}}`;
  return JSON.stringify(value);
};

// A key answers only the algorithm its curve is for: an ES256 header over a P-384 key is a forgery.
const CURVE = { EdDSA: "Ed25519", ES256: "P-256", ES384: "P-384", ES512: "P-521" };

/**
 * WHETHER BRAVOH SIGNED THIS FILE AND NOBODY CHANGED IT, against keys the caller holds. The file's
 * own `jwks` field is never read: a forger would name theirs. Any signed BRAVOH file (a DNA, a
 * status list, a credit) checks here; `verifyDna` is the whole verdict on a DNA.
 */
export const verifySignature = (file, jwks) => {
  try {
    const [head, inline, signature, ...rest] = String(file?.signature).split(".");
    if (inline !== "" || rest.length > 0 || !signature) return false;
    const header = JSON.parse(Buffer.from(head, "base64url").toString("utf8"));
    const curve = Object.hasOwn(CURVE, header.alg) ? CURVE[header.alg] : undefined;
    if (!curve || Object.keys(header).some((name) => name !== "alg" && name !== "kid"))
      return false;
    const jwk = (jwks?.keys ?? []).find(
      (key) => key.kid === header.kid && (!key.alg || key.alg === header.alg) && key.crv === curve,
    );
    if (!jwk) return false;
    const key = createPublicKey({ key: jwk, format: "jwk" });
    const body = Buffer.from(canonical(file.document)).toString("base64url");
    const data = Buffer.from(`${head}.${body}`);
    const sig = Buffer.from(signature, "base64url");
    if (header.alg === "EdDSA") return verify(null, data, key, sig);
    return verify(`sha${header.alg.slice(2)}`, data, { key, dsaEncoding: "ieee-p1363" }, sig);
  } catch {
    return false;
  }
};

const fail = (reason, detail) => ({ ok: false, reason, detail });
const timeOf = (iso) => (typeof iso === "string" ? Date.parse(iso) : Number.NaN);

/**
 * THE WHOLE VERDICT ON ONE DNA FILE: BRAVOH signed it, its version is one this verifier reads, and
 * the consent it was made under still stands by BRAVOH's status list (`docs/dna-spec.md`, "Status").
 * The list is an allow-list: a subject or grant it does not name is withdrawn, so an erased artist
 * or a deleted share fails closed. `status: false` skips consent and says so in the verdict.
 */
export const verifyDna = (
  file,
  { jwks, status, now = new Date(), maxStatusAgeMs = STATUS_MAX_AGE_MS } = {},
) => {
  if (!file || typeof file !== "object" || !file.document || typeof file.document !== "object")
    return fail("malformed", "not a { document, signature } file");
  if (!verifySignature(file, jwks)) return fail("bad-signature", "not signed by these keys");
  const doc = file.document;
  const [, kind, number] = /^(bravoh\.dna(?:-card)?)\/(\d+)$/u.exec(String(doc.version)) ?? [];
  const current = kind ? KINDS[kind] : undefined;
  if (!current) return fail("malformed", `not a Style DNA record: ${doc.version}`);
  if (Number(number) < current)
    return fail(
      "old-version",
      `${doc.version}: an older shape than this verifier reads; ask for a new file`,
    );
  if (Number(number) > current)
    return fail("unknown-version", `${doc.version}: update this verifier`);
  const made = timeOf(doc.made);
  const grant = doc.grant;
  if (
    Number.isNaN(made) ||
    typeof doc.subject !== "string" ||
    typeof doc.id !== "string" ||
    !(grant === null || typeof grant === "string")
  )
    return fail("malformed", "made, id, subject or grant missing");
  const facts = { version: doc.version, id: doc.id, made: doc.made, subject: doc.subject, grant };
  if (status === false) return { ok: true, consent: "unchecked", ...facts };
  const stands = standing(doc, { jwks, status, now, maxStatusAgeMs });
  return stands.ok ? { ...stands, ...facts } : stands;
};

/**
 * WHETHER THE CONSENT A SIGNED RECORD NAMES STILL STANDS by BRAVOH's status list: its subject listed
 * since before it was made, its grant (if any) too. Shared by every record kind that carries
 * `made`, `subject` and `grant` (a DNA file, a card, an agent context file).
 */
export const standing = (
  doc,
  { jwks, status, now = new Date(), maxStatusAgeMs = STATUS_MAX_AGE_MS },
) => {
  if (!status) return fail("no-status", "give BRAVOH's status list, or status: false");
  const made = timeOf(doc.made);
  const grant = doc.grant;
  if (!verifySignature(status, jwks))
    return fail("bad-status", "status list not signed by these keys");
  const list = status.document;
  const listed = timeOf(list?.made);
  if (list?.version !== STATUS_VERSION || Number.isNaN(listed))
    return fail("bad-status", `not a ${STATUS_VERSION} list`);
  if (now.getTime() - listed > maxStatusAgeMs)
    return fail("stale-status", `status list made ${list.made}; fetch a fresh one`);

  // A list made before the file cannot speak for it: what it does not name may simply be newer.
  const sinceOf = (table, key) =>
    table && Object.hasOwn(table, key) ? timeOf(table[key]) : undefined;
  const subjectSince = sinceOf(list.subjects, doc.subject);
  if (subjectSince === undefined)
    return made > listed
      ? fail("status-older-than-file", "fetch a status list made after this file")
      : fail("withdrawn", "this artist's Style DNA is no longer theirs to share");
  if (!(made >= subjectSince))
    return fail(
      "superseded",
      `their terms changed at ${list.subjects[doc.subject]}; ask for a new file`,
    );
  if (grant !== null) {
    const grantSince = sinceOf(list.grants, grant);
    if (grantSince === undefined)
      return made > listed
        ? fail("status-older-than-file", "fetch a status list made after this file")
        : fail("revoked", `${grant} was taken back`);
    if (!(made >= grantSince)) return fail("revoked", `${grant} was given again after this file`);
  }
  return { ok: true, consent: "checked", statusMade: list.made };
};

// AN AGENT CONTEXT FILE (docs/dna-spec.md, "Agent context"): one Style DNA as Markdown under a front
// matter of one JSON value per line. The head (version, id, made, expires, subject, grant, body) is
// signed like a DNA file; `body` is the hash of the text below it. It stands until `expires` and
// while BRAVOH's status list names its subject and grant.
import { createHash } from "node:crypto";
import { standing, verifySignature } from "./index.mjs";

export const CONTEXT_VERSION = "bravoh.dna-context/1";
const HEAD = ["version", "id", "made", "expires", "subject", "grant", "body"];
const BESIDE = ["signature", "jwks"];

/** The text's hash as the head names it: line ends as \n, trailing newlines dropped (apps/api dna-context.ts). */
export const contextHash = (body) =>
  `sha256:${createHash("sha256")
    .update(String(body).replace(/\r\n/gu, "\n").replace(/\n+$/u, ""))
    .digest("hex")}`;

/** The file's parts, or undefined when it is not one: a field outside the head is refused, never ignored. */
export const readContext = (text) => {
  const [, front, body] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/u.exec(String(text)) ?? [];
  if (front === undefined) return undefined;
  const fields = {};
  for (const line of front.split(/\r?\n/u)) {
    const at = line.indexOf(": ");
    const key = line.slice(0, at);
    if (at < 1 || (!HEAD.includes(key) && !BESIDE.includes(key)) || Object.hasOwn(fields, key))
      return undefined;
    try {
      fields[key] = JSON.parse(line.slice(at + 2));
    } catch {
      return undefined;
    }
  }
  const document = Object.fromEntries(
    HEAD.filter((key) => Object.hasOwn(fields, key)).map((key) => [key, fields[key]]),
  );
  return { document, signature: fields.signature, jwks: fields.jwks, body };
};

const fail = (reason, detail) => ({ ok: false, reason, detail });

/**
 * THE WHOLE VERDICT ON ONE CONTEXT FILE: BRAVOH signed its head, the text is the text it signed,
 * its last day has not passed, and the consent it names still stands (`status: false` skips that
 * and says so). The file's own `jwks` is never read.
 */
export const verifyContext = (text, { jwks, status, now = new Date(), maxStatusAgeMs } = {}) => {
  const file = readContext(text);
  if (!file)
    return fail("malformed", "not a Style DNA context file: a --- front matter, then the text");
  if (!verifySignature(file, jwks)) return fail("bad-signature", "not signed by these keys");
  const doc = file.document;
  if (doc.version !== CONTEXT_VERSION)
    return fail("unknown-version", `${doc.version}: this verifier reads ${CONTEXT_VERSION}`);
  if (doc.body !== contextHash(file.body))
    return fail("bad-signature", "the text was changed after it was signed");
  const expires = typeof doc.expires === "string" ? Date.parse(doc.expires) : Number.NaN;
  if (
    Number.isNaN(expires) ||
    Number.isNaN(Date.parse(doc.made)) ||
    typeof doc.id !== "string" ||
    typeof doc.subject !== "string" ||
    !(doc.grant === null || typeof doc.grant === "string")
  )
    return fail("malformed", "made, expires, id, subject or grant missing");
  if (now.getTime() >= expires)
    return fail("expired", `it stood until ${doc.expires}; ask for a fresh one`);
  const facts = {
    version: doc.version,
    id: doc.id,
    made: doc.made,
    expires: doc.expires,
    subject: doc.subject,
    grant: doc.grant,
  };
  if (status === false) return { ok: true, consent: "unchecked", ...facts };
  const stands = standing(doc, { jwks, status, now, maxStatusAgeMs });
  return stands.ok ? { ...stands, ...facts } : stands;
};

/** Keys as a JWKS document (RFC 7517) holds them. */
export type Jwks = { keys: Record<string, unknown>[] };
/** Any signed BRAVOH file: a detached compact JWS over the canonical JSON of `document`. */
export type SignedFile<T = unknown> = { document: T; signature: string; jwks?: string };
/** BRAVOH's status list: each live subject and grant, with the time files of it must be made from. */
export type DnaStatus = {
  version: "bravoh.dna-status/1";
  made: string;
  subjects: Record<string, string>;
  grants: Record<string, string>;
};
export type DnaVerdict =
  | {
      ok: true;
      consent: "checked" | "unchecked";
      statusMade?: string;
      version: string;
      id: string;
      made: string;
      subject: string;
      grant: string | null;
    }
  | {
      ok: false;
      reason:
        | "malformed"
        | "bad-signature"
        | "old-version"
        | "unknown-version"
        | "no-status"
        | "bad-status"
        | "stale-status"
        | "status-older-than-file"
        | "withdrawn"
        | "superseded"
        | "revoked";
      detail: string;
    };

export declare const BRAVOH_JWKS: string;
export declare const BRAVOH_STATUS: string;
export declare const DNA_VERSION: number;
export declare const KINDS: Record<"bravoh.dna" | "bravoh.dna-card", number>;
export declare const STATUS_VERSION: "bravoh.dna-status/1";
export declare const STATUS_MAX_AGE_MS: number;
export declare const canonical: (value: unknown) => string;
export declare const verifySignature: (file: unknown, jwks: Jwks) => boolean;
export declare const standing: (
  doc: { made: string; subject: string; grant: string | null },
  options: {
    jwks: Jwks;
    status: SignedFile<DnaStatus> | undefined;
    now?: Date;
    maxStatusAgeMs?: number;
  },
) => { ok: true; consent: "checked"; statusMade: string } | Extract<DnaVerdict, { ok: false }>;
export declare const verifyDna: (
  file: unknown,
  options: {
    jwks: Jwks;
    status: SignedFile<DnaStatus> | false | undefined;
    now?: Date;
    maxStatusAgeMs?: number;
  },
) => DnaVerdict;

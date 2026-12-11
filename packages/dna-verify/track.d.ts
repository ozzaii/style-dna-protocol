import type { SoundVerdict } from "./sound.js";

type Facts = { subject: string; record: string; consent: "checked" | "unchecked" };
type Refusal = { reason: string; detail: string; fingerprint?: string };
export type TrackVerdict =
  | ({
      ok: true;
      verdict: "verified-original";
      issuer: string;
      release: string;
      by: ("mark" | "c2pa")[];
      read?: string;
    } & Facts)
  | ({
      ok: true;
      verdict: "consistent" | "weak" | "no-evidence" | "unverified";
      lead?: true;
      sound?: SoundVerdict;
      original?: Refusal;
    } & Facts)
  | ({ ok: false } & Refusal);
export declare const ORIGINAL_CHECK_VERSION: string;
export declare const BRAVOH_ISSUER: string;
/** The reader's own roots: issuer id → that issuer's JWKS. */
export type Trust = Record<string, unknown>;
export declare const verifyOriginal: (
  check: unknown,
  where: { trust?: Trust; sha256?: string; artist: { issuer: string; subject: string } },
) =>
  | { ok: true; issuer: string; release: string; by: string[]; read?: string; checked: string }
  | ({ ok: false } & Refusal);
export declare const verifyTrack: (
  dnaFile: unknown,
  options?: {
    jwks?: unknown;
    status?: unknown;
    now?: Date;
    sha256?: string;
    check?: unknown;
    trust?: Trust;
    embedding?: { weights: string; embedding: string };
  },
) => TrackVerdict;

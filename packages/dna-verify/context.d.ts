import type { DnaStatus, DnaVerdict, Jwks, SignedFile } from "./index.js";

export declare const CONTEXT_VERSION: "bravoh.dna-context/1";
export declare const contextHash: (body: string) => string;
export declare const readContext: (
  text: string,
) =>
  | { document: Record<string, unknown>; signature: unknown; jwks: unknown; body: string }
  | undefined;
export type ContextVerdict =
  | (Extract<DnaVerdict, { ok: true }> & { expires: string })
  | Extract<DnaVerdict, { ok: false }>
  | { ok: false; reason: "expired"; detail: string };
export declare const verifyContext: (
  text: string,
  options: {
    jwks: Jwks;
    status: SignedFile<DnaStatus> | false | undefined;
    now?: Date;
    maxStatusAgeMs?: number;
  },
) => ContextVerdict;

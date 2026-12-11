export type Band = [rate: number, low: number, high: number];
export type SoundBlock = { model: string; weights: string; songs: number; centroid: string };
export type Embedding = { model?: string; weights: string; embedding: string; file?: string };
export type SoundVerdict =
  | {
      ok: true;
      score: number;
      verdict: "consistent" | "weak" | "no-evidence";
      falseAccept: Band;
      trueAccept: Band;
      songs: number;
    }
  | { ok: false; reason: "unknown-model" | "malformed"; detail: string };
export declare const SOUND_MODEL: {
  model: string;
  revision: string;
  weights: { file: string; sha256: string };
  sampleRate: number;
  dims: number;
  centre: string;
  calibration: { grid: number[]; far: Band[]; tar: Band[] };
};
export declare const SOUND_WEIGHTS: string;
export declare const soundCentroid: (embeddings: Embedding[]) => SoundBlock;
export declare const soundMatch: (embedding: Embedding, sound: SoundBlock) => SoundVerdict;

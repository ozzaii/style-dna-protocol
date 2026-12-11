// STYLE DNA SOUND (docs/dna-spec.md, "Sound"): an artist's signed audio centroid, and how close one song
// sits to it. The embedding comes from embed.py (the pinned CLAP2-L weights, checked by sha256); the
// score's meaning comes from sound-model.json's calibration, measured blind across albums
// (research/dna-sound/results/blind.json). Score a centroid only from a record verifyDna passed.
import model from "./sound-model.json" with { type: "json" };

export const SOUND_MODEL = model;
/** The weights a record's `sound.weights` and an embedding's `weights` must name. */
export const SOUND_WEIGHTS = `sha256:${model.weights.sha256}`;

const vectorOf = (text) => {
  if (typeof text !== "string" || !/^[\w-]*$/u.test(text)) return undefined;
  const bytes = atob(text.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat(-text.length & 3));
  if (bytes.length !== model.dims * 4) return undefined;
  const view = new DataView(Uint8Array.from(bytes, (c) => c.charCodeAt(0)).buffer);
  const v = Array.from({ length: model.dims }, (_, i) => view.getFloat32(i * 4, true));
  return v.every(Number.isFinite) ? v : undefined;
};
const wireOf = (v) => {
  const view = new DataView(new ArrayBuffer(v.length * 4));
  for (const [i, x] of v.entries()) view.setFloat32(i * 4, x, true);
  const bytes = String.fromCharCode(...new Uint8Array(view.buffer));
  return btoa(bytes).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
};
const unit = (v) => {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  return v.map((x) => x / n);
};
const centre = vectorOf(model.centre);
const centred = (v) => unit(v.map((x, i) => x - centre[i]));
const fail = (reason, detail) => ({ ok: false, reason, detail });

/**
 * THE CENTROID A RECORD SIGNS, from embed.py's output for the artist's songs: each centred on the
 * model's published centre and unit length, then their mean at unit length.
 */
export const soundCentroid = (embeddings) => {
  const rows = embeddings.map((one) => {
    const v = one?.weights === SOUND_WEIGHTS ? vectorOf(one.embedding) : undefined;
    if (!v) throw new Error("an embedding not made by the pinned weights");
    return centred(v);
  });
  if (rows.length === 0) throw new Error("no songs");
  const mean = rows[0].map((_, i) => rows.reduce((s, row) => s + row[i], 0) / rows.length);
  return {
    model: model.model,
    weights: SOUND_WEIGHTS,
    songs: rows.length,
    centroid: wireOf(unit(mean)),
  };
};

/**
 * HOW CLOSE ONE SONG SITS TO AN ARTIST'S CENTROID, and what that score has meant on artists the
 * calibration never saw: `falseAccept` is the share of other artists' songs scoring this high,
 * `trueAccept` the share of the artist's own songs from an album absent from the centroid, each
 * [rate, low, high] at 95%. `consistent` when false accepts stay under 1% (upper bound), `weak` under
 * 5%. An identification lead, never authentication: an AI clone of their recordings, or a copy of
 * them, scores as them.
 */
export const soundMatch = (embedding, sound) => {
  if (sound?.weights !== SOUND_WEIGHTS)
    return fail(
      "unknown-model",
      `the centroid names ${sound?.weights}; this verifier reads ${SOUND_WEIGHTS}`,
    );
  if (embedding?.weights !== SOUND_WEIGHTS)
    return fail("unknown-model", "the song was embedded by other weights: run embed.py");
  const c = vectorOf(sound.centroid);
  const e = vectorOf(embedding.embedding);
  if (!c || !e)
    return fail("malformed", `each vector is ${model.dims} little-endian float32, base64url`);
  const x = centred(e);
  const score = x.reduce((s, v, i) => s + v * c[i], 0);
  if (!Number.isFinite(score)) return fail("malformed", "the score is not a number");
  const { grid, far, tar } = model.calibration;
  const row = Math.max(
    0,
    grid.findLastIndex((t) => t <= score + 1e-9),
  );
  const verdict = far[row][2] <= 0.01 ? "consistent" : far[row][2] <= 0.05 ? "weak" : "no-evidence";
  return {
    ok: true,
    score,
    verdict,
    falseAccept: far[row],
    trueAccept: tar[row],
    songs: sound.songs,
  };
};

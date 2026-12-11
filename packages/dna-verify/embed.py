# /// script
# requires-python = ">=3.11"
# dependencies = ["torch==2.13.*", "open_clip_torch==4.3.0", "librosa", "numpy", "huggingface_hub"]
# ///
"""THE REFERENCE EMBEDDER FOR STYLE DNA SOUND (docs/dna-spec.md, "Sound"): an audio file in, the embedding
`@bravoh/dna-verify/sound` scores out, from the pinned CLAP2-L weights, refused unless their sha256 matches
sound-model.json. The same encoder call as the DNA paper's (research/dna-paper/code/embed.py, 'full').

  uv run embed.py song.wav > song.embedding.json
"""
import base64, hashlib, json, sys
from pathlib import Path

MODEL = json.loads(Path(__file__).with_name('sound-model.json').read_text())


def pinned():
    from huggingface_hub import snapshot_download
    d = Path(snapshot_download(MODEL['model'], revision=MODEL['revision'], allow_patterns=['open_clip_*']))
    h = hashlib.sha256()
    with open(d / MODEL['weights']['file'], 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 24), b''): h.update(chunk)
    if h.hexdigest() != MODEL['weights']['sha256']:
        sys.exit(f"refused: {d / MODEL['weights']['file']} is not the pinned weights")
    return d


def embedder():
    import numpy as np, torch, librosa, open_clip
    from torch.nn.utils.rnn import pad_sequence
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    model, preprocess = open_clip.create_model_from_pretrained(f'local-dir:{pinned()}')
    model = model.to(dev).eval(); pre = preprocess(); SR = MODEL['sampleRate']

    def one(path):
        y = librosa.load(path, sr=SR, mono=True)[0]
        if len(y) > 30 * SR: s = (len(y) - 30 * SR) // 2; y = y[s:s + 30 * SR]
        if len(y) < 26 * SR: y = np.pad(y, (0, 26 * SR - len(y)))
        items = [pre((torch.from_numpy(y)[None], SR))]
        batch = {k: pad_sequence([x[k] for x in items], batch_first=True).to(dev) for k in items[0]}
        with torch.no_grad(): e = model.encode_audio(batch, normalize=True).float().cpu().numpy()[0]
        return base64.urlsafe_b64encode(e.astype('<f4').tobytes()).decode().rstrip('=')
    return one


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    one = embedder()
    for p in sys.argv[1:]:
        print(json.dumps({'model': MODEL['model'], 'weights': 'sha256:' + MODEL['weights']['sha256'],
                          'file': Path(p).name, 'embedding': one(p)}), flush=True)

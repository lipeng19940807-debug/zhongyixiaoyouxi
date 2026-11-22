"""Generate the Xiaoman audition with the already-installed, offline Qwen3 model."""
import os
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1')
from pathlib import Path
import json, subprocess, wave
import numpy as np
import mlx.core as mx
from mlx_audio.tts.utils import load_model

ROOT = Path(__file__).resolve().parents[1]
MODEL = Path('/Users/lipeng1/Movies/E08-Qwen3-TTS-local/models/Qwen3-TTS-12Hz-1.7B-Base-8bit')
OUT = ROOT / 'qa/patient-voice-v2'
OUT.mkdir(parents=True, exist_ok=True)
TEXT = '大夫，我最近肚子不舒服，想请你帮我看看。雨宁介绍我过来的，可我也说不准，自己跟她是不是一回事。'
DIRECTION = '二十多岁的年轻女性，普通话，温和自然的中音，像普通人坐在诊室里，近距离向一位耐心的医生诉说。开口有一点拘谨和犹豫，后面慢慢放松，轻声但清楚，语速适中，短句之间自然换气，问句自然收尾。生活化的剧情对白，不要播音腔，不要广告腔，不要刻意卖萌，不要夸张哭腔，不要音乐和环境声。'
raw = OUT / 'xiaoman-quote-qwen-v2.wav'
reference = ROOT / 'qa/patient-voice-v1/xiaoman-quote-qwen-v1.wav'
reference_text = json.loads((reference.parent / 'generation.json').read_text())['text']
if raw.exists():
    raise SystemExit('Preserving existing take; use a new version for regeneration.')
assert (MODEL / 'config.json').is_file(), 'Missing local model; downloading is disabled.'
model = load_model(str(MODEL))
mx.random.seed(2026102901)
chunks = [np.asarray(r.audio, dtype=np.float32).reshape(-1) for r in model.generate(text=TEXT, ref_audio=str(reference), ref_text=reference_text, lang_code='Chinese', max_tokens=650, temperature=.7, verbose=False)]
audio = np.concatenate(chunks)
assert len(audio) and np.isfinite(audio).all() and np.max(np.abs(audio)) > 1e-5
with wave.open(str(raw), 'wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(model.sample_rate)
    f.writeframes((np.clip(audio, -1, 1) * 32767).astype('<i2').tobytes())
record = dict(text=TEXT, reference=str(reference), model=str(MODEL), seed=2026102901, offline=True, voice='original synthetic character; no real-person voice clone', sample_rate=model.sample_rate, duration=len(audio)/model.sample_rate, listening_status='pending audition')
(OUT / 'generation.json').write_text(json.dumps(record, ensure_ascii=False, indent=2)+'\n')
print(json.dumps(record, ensure_ascii=False), flush=True)

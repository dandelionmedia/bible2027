"""성경 낭독 음성(MP3)을 장마다 만들고, 절이 시작하는 시각을 함께 적음.
실행: python make-voice.py 조각번호 조각수 출력폴더   (환경변수 VOICES="m5:9,m2:6", ONLY="GEN-1,PSA-23")
본문은 krv 폴더를 그대로 읽고, 만든 소리를 다시 글로 받아 적어 본문과 견줌. 많이 다르면 다시 만듦."""
import sys, os, re, json, glob, subprocess, difflib, time
import numpy as np, sherpa_onnx
I, N, OUT = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
VOICES = [(a, int(b)) for a, b in (x.split(":") for x in os.environ.get("VOICES", "m5:9,m2:6").split(","))]
ONLY = set(filter(None, os.environ.get("ONLY", "").split(","))); DONE = set(open("done.txt").read().split()) if os.path.exists("done.txt") else set()
KRV = os.environ.get("KRV", "krv"); T = glob.glob(os.environ["MODELS"] + "/*supertonic*/")[0]; A = glob.glob(os.environ["MODELS"] + "/*sense-voice*/")[0]
TH = int(os.environ.get("THREADS", "4"))
names = json.load(open(os.environ.get("NAMES", "names.json")))
S = sherpa_onnx
tts = S.OfflineTts(S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(num_threads=TH, provider="cpu", supertonic=S.OfflineTtsSupertonicModelConfig(
    duration_predictor=T + "duration_predictor.int8.onnx", text_encoder=T + "text_encoder.int8.onnx", vector_estimator=T + "vector_estimator.int8.onnx",
    vocoder=T + "vocoder.int8.onnx", tts_json=T + "tts.json", unicode_indexer=T + "unicode_indexer.bin", voice_style=T + "voice.bin"))))
asr = S.OfflineRecognizer.from_sense_voice(model=A + "model.int8.onnx", tokens=A + "tokens.txt", language="ko", use_itn=False, num_threads=TH)
clean = lambda t: re.sub(r"\s+", " ", re.sub(r"[\[\]「」()]", " ", t)).strip()
han = lambda t: re.sub(r"[^가-힣]", "", t)
def speak(text, sid, steps):
    g = S.GenerationConfig(); g.sid = sid; g.num_steps = steps; g.speed = 1.0; g.extra["lang"] = "ko"
    a = tts.generate(text, g); x = np.array(a.samples, dtype=np.float32); sr = a.sample_rate
    w = np.where(np.abs(x) > .01)[0]
    return (x[max(0, w[0] - sr // 20):w[-1] + sr // 10] if len(w) else x), sr
def same(x, sr, text):
    s = asr.create_stream(); s.accept_waveform(sr, x); asr.decode_stream(s); y = han(text); h = han(s.result.text)
    return sum(k.size for k in difflib.SequenceMatcher(None, y, h, False).get_matching_blocks()) / max(1, len(y)), h
def best(text, sid):
    got = None
    for steps in (8, 8, 12, 16):
        x, sr = speak(text, sid, steps); r, h = same(x, sr, text)
        pace = len(han(text)) / max(.1, len(x) / sr)
        if not 2.2 < pace < 9: r *= .5
        if got is None or r > got[1]: got = (x, r, h)
        if r >= .85: break
    return got[0], sr, got[1], got[2]
todo = []
for f in sorted(glob.glob(KRV + "/*.json")):
    code = os.path.basename(f)[:-5]
    for c, ch in enumerate(json.load(open(f))): todo.append((sum(len(v[1]) for v in ch), f"{code}-{c + 1}", ch))
if ONLY: todo = [x for x in todo if x[1] in ONLY]
load = [0] * N; mine = []
for n, k, ch in sorted(todo, key=lambda x: (-x[0], x[1])):
    j = load.index(min(load)); load[j] += n
    if j == I: mine.append((k, ch))
os.makedirs(OUT, exist_ok=True); end = time.time() + float(os.environ.get("HOURS", "5")) * 3600
for vname, sid in VOICES:
    for k, ch in mine:
        if f"{vname}/{k}" in DONE: continue
        if time.time() > end: sys.exit(0)
        x, sr, r, h = best(names[k], sid); part = [x, np.zeros(int(sr * .8), np.float32)]; pos = sum(map(len, part)); at, bad = [], []
        for n, t in ch:
            t = clean(t); at.append(round(pos / sr, 2))
            if not han(t): continue
            x, sr, r, h = best(t, sid)
            if r < .8: bad.append([n, round(r, 2), t, h])
            part += [x, np.zeros(int(sr * .55), np.float32)]; pos += len(part[-1]) + len(x)
        wav = np.clip(np.concatenate(part), -1, 1); d = f"{OUT}/{vname}"; os.makedirs(d, exist_ok=True)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-18:TP=-2:LRA=9", "-ar", "24000", "-b:a", "32k", "-metadata", "comment=AI 음성 (Supertonic 3)", f"{d}/{k}.mp3.tmp.mp3"], input=wav.tobytes(), check=True)
        json.dump({"at": at, "len": round(pos / sr, 2), "bad": bad}, open(f"{d}/{k}.json", "w"), ensure_ascii=False)
        os.replace(f"{d}/{k}.mp3.tmp.mp3", f"{d}/{k}.mp3"); print(vname, k, len(ch), round(pos / sr), len(bad), flush=True)

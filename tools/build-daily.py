"""Dựng audio "Nghe hằng ngày" từ kịch bản tools/daily/*.json.

Giọng đọc: Kokoro-82M (Apache-2.0), chạy trên máy, không cần mạng sau lần tải model đầu.
Ra: audio/daily/<id>.mp3 và js/daily.js (lời thoại + mốc thời gian từng câu).

Cài:  pip install kokoro soundfile  (Python 3.10–3.12, cần ffmpeg)
Chạy: python3 tools/build-daily.py            # chỉ dựng bài mới hoặc kịch bản đã sửa
      python3 tools/build-daily.py --force    # dựng lại tất cả
"""
import hashlib, json, pathlib, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
import misaki.espeak

# Không dùng espeak-ng (thư viện .dylib phụ, máy công ty có thể chặn). Kokoro tự bỏ qua khi không có;
# từ lạ ngoài từ điển sẽ bị đọc thiếu, nên kịch bản chỉ dùng từ thông dụng (kiểm tra bằng --check).
class _NoEspeak:
    def __init__(self, *a, **k):
        raise RuntimeError('espeak disabled')
misaki.espeak.EspeakFallback = _NoEspeak

from kokoro import KPipeline

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools/daily'
OUT = ROOT / 'audio/daily'
SR = 24000
SPEED = 0.9  # chậm hơn một chút cho người mới
GAP, GAP_N, GAP_END = 0.55, 0.9, 1.5  # nghỉ giữa câu, sau người dẫn, cuối bài (giây)

# Người dẫn luôn là một giọng; nhân vật theo giọng Mỹ/Anh và giới tính.
NARRATOR = ('a', 'af_heart')
VOICES = {
    'us': {'f': ['af_bella', 'af_sarah'], 'm': ['am_michael', 'am_puck']},
    'uk': {'f': ['bf_emma', 'bf_isabella'], 'm': ['bm_george', 'bm_fable']},
}

# Cách đọc cho từ ngoài từ điển của Kokoro (ký hiệu misaki: A=eɪ, O=oʊ, Q=əʊ, W=aʊ, ɚ=ər).
SAY = {
    'us': {'Emily': 'ˈɛməli', 'Mia': 'mˈiə', 'Taylor': 'tˈAlɚ', 'donuts': 'dˈOnʌts', 'homemade': 'hˈOmmˌAd', 'hometown': 'hˈOmtˌWn', 'heavier': 'hˈɛviɚ'},
    'uk': {'Emily': 'ˈɛməli', 'Mia': 'mˈiə', 'Taylor': 'tˈAlə', 'donuts': 'dˈQnʌts', 'homemade': 'hˈQmmˌAd', 'hometown': 'hˈQmtˌWn', 'heavier': 'hˈɛviə'},
}

def say(text, accent):
    for w, ph in SAY[accent].items():
        text = re.sub(rf'\b{w}\b', lambda m: f'[{m[0]}](/{ph}/)', text, flags=re.I)
    return text

def used_say(ep):
    # chỉ tính cách đọc của từ có trong bài, để thêm từ mới không làm dựng lại bài khác
    txt = ' '.join(l[1] for l in ep['lines']).lower()
    return {w: ph for w, ph in SAY[ep['accent']].items() if re.search(rf'\b{w.lower()}\b', txt)}

pipes = {}
def pipe(lang):
    if lang not in pipes:
        pipes[lang] = KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M')
    return pipes[lang]

def tts(lang, voice, text):
    parts = [r.audio.numpy() for r in pipe(lang)(text, voice=voice, speed=SPEED)]
    a = np.concatenate(parts) if parts else np.zeros(1, dtype=np.float32)
    # bỏ khoảng lặng thừa ở hai đầu để mốc thời gian sát lời
    nz = np.flatnonzero(np.abs(a) > 0.01)
    return a[max(0, nz[0] - 600):nz[-1] + 1200] if len(nz) else a

def cast(ep):
    lang = 'a' if ep['accent'] == 'us' else 'b'
    used = {'f': 0, 'm': 0}
    out = {'N': NARRATOR}
    for k in sorted(ep['speakers']):
        g = ep['speakers'][k].get('gender', 'f')
        pool = VOICES[ep['accent']][g]
        out[k] = (lang, pool[used[g] % len(pool)])
        used[g] += 1
    return out

def build(ep):
    voices = cast(ep)
    audio, lines, t = [], [], 0.0
    for who, en, vi in ep['lines']:
        lang, voice = voices[who]
        a = tts(lang, voice, say(en, 'us' if lang == 'a' else 'uk'))
        start = t
        t += len(a) / SR
        lines.append([round(start, 2), round(t, 2), en, vi, who])
        gap = GAP_N if who == 'N' else GAP
        audio += [a, np.zeros(int(gap * SR), dtype=np.float32)]
        t += gap
    audio.append(np.zeros(int(GAP_END * SR), dtype=np.float32))
    wav = np.concatenate(audio)
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, wav, SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '48k',
                        str(OUT / f"{ep['id']}.mp3")], check=True)
    return lines, round(len(wav) / SR)

def check():
    """Liệt kê từ Kokoro không có trong từ điển (sẽ bị đọc thiếu)."""
    miss = {}
    for p in sorted(SRC.glob('*.json')):
        ep = json.loads(p.read_text(encoding='utf-8'))
        g2p = pipe('a' if ep['accent'] == 'us' else 'b').g2p
        for _, en, _ in ep['lines']:
            _, toks = g2p(say(en, ep['accent']))
            for t in toks:
                if not t.phonemes and any(ch.isalpha() for ch in t.text):
                    miss.setdefault(t.text, set()).add(ep['id'])
    for w, ids in sorted(miss.items()):
        print(w, sorted(ids))
    print(len(miss), 'từ thiếu')

def main():
    if '--check' in sys.argv:
        return check()
    force = '--force' in sys.argv
    js = ROOT / 'js/daily.js'
    old = {}
    if js.exists():
        txt = js.read_text(encoding='utf-8')
        old = {e['id']: e for e in json.loads(txt[txt.index('['):txt.rindex(']') + 1])}
    eps = []
    for p in sorted(SRC.glob('*.json')):
        ep = json.loads(p.read_text(encoding='utf-8'))
        h = hashlib.sha1(json.dumps([ep, SPEED, GAP, GAP_N, VOICES, NARRATOR, used_say(ep)], ensure_ascii=False).encode()).hexdigest()[:10]
        prev = old.get(ep['id'])
        if not force and prev and prev.get('h') == h and (OUT / f"{ep['id']}.mp3").exists():
            eps.append(prev)
            print(ep['id'], 'giữ nguyên')
            continue
        lines, dur = build(ep)
        eps.append({'id': ep['id'], 'h': h, 'title': ep['title'], 'vi': ep['vi'], 'emoji': ep['emoji'], 'accent': ep['accent'],
                    'speakers': {k: v['name'] for k, v in ep['speakers'].items()}, 'dur': dur,
                    'src': f"audio/daily/{ep['id']}.mp3", 'lines': lines})
        print(ep['id'], ep['title'], f'{dur // 60}:{dur % 60:02d}', len(lines), 'câu', flush=True)
    head = '// Tạo bởi tools/build-daily.py: hội thoại đời sống, giọng đọc Kokoro-82M (Apache-2.0). Đừng sửa tay.\n'
    js.write_text(head + 'export const DAILY = ' + json.dumps(eps, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('xong:', len(eps), 'bài,', sum(e['dur'] for e in eps) // 60, 'phút')

if __name__ == '__main__':
    main()

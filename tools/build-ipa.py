"""Tạo js/ipa-dict.js: phiên âm Mỹ cho mọi từ tiếng Anh có trong câu của app.

Nguồn: CMU Pronouncing Dictionary (BSD) qua thư viện eng_to_ipa.
Chạy lại khi thêm câu mới:  pip install eng_to_ipa && python3 tools/build-ipa.py
"""
import json, re, pathlib
import eng_to_ipa as E

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ['js/data.js', 'js/words.js', 'js/sounds.js', 'js/videos.js', 'js/daily.js', 'js/prep.js', 'js/daily-quiz.js']
VOW = 'aeiouæɑɔəɪʊʌɜ'
# Dạng đọc nhẹ của từ chức năng trong câu.
WEAK = {'a': 'ə', 'an': 'ən', 'the': 'ðə', 'to': 'tə', 'of': 'əv', 'and': 'ənd', 'for': 'fər', 'at': 'ət',
        'from': 'frəm', 'can': 'kən', 'was': 'wəz', 'or': 'ər', 'some': 'səm', 'than': 'ðən', 'as': 'əz', 'just': 'dʒʌst'}
# CMU chọn cách đọc thứ hai (hoặc sai) cho vài từ hay gặp: sửa tay.
OVR = {"i'm": 'aɪm', 'that': 'ðæt', 'are': 'ɑːr', 'our': 'aʊər', 'does': 'dʌz', 'has': 'hæz'}

def fix(ipa):
    """Đổi ký hiệu cho giống phiên âm từ đơn của app (iː, uː, ɑː, ɔː, e, ɜːr, ɡ, dʒ, tʃ)."""
    s = ipa.replace('ʤ', 'dʒ').replace('ʧ', 'tʃ').replace('g', 'ɡ').replace('ɛ', 'e')
    s = re.sub(r'i(?!ː)', 'iː', s)
    s = re.sub(r'u(?!ː)', 'uː', s)
    s = re.sub(r'ɑ(?!ː)', 'ɑː', s)
    s = re.sub(r'ɔ(?![ːɪ])', 'ɔː', s)
    # "ər" ở âm tiết nhấn (hoặc từ 1 âm tiết) đọc là /ɜːr/: work, first, person.
    # i cuối từ nhiều âm tiết, không nhấn: sorry /ˈsɑːri/, very /ˈveri/.
    if s.endswith('iː') and len([c for c in s if c in VOW]) > 1:
        last = re.split(r'[ˈˌ]', s)[-1]
        if len([c for c in last if c in VOW]) > 1 or not re.search(r'[ˈˌ]', s):
            s = s[:-2] + 'i'
    parts = re.split(r'([ˈˌ])', s)
    if len(parts) == 1:
        vs = [c for c in s if c in VOW]
        if vs == ['ə'] and 'ər' in s:
            s = s.replace('ər', 'ɜːr')
        elif vs == ['ə']:
            s = s.replace('ə', 'ʌ')  # âm nhấn: up /ʌp/, much /mʌtʃ/
        return s
    out = []
    for i, p in enumerate(parts):
        if i > 0 and parts[i - 1] in 'ˈˌ':
            m = re.search(f'[{VOW}]', p)
            if m and p[m.start():m.start() + 2] == 'ər':
                p = p[:m.start()] + 'ɜːr' + p[m.start() + 2:]
            elif m and p[m.start()] == 'ə':
                p = p[:m.start()] + 'ʌ' + p[m.start() + 1:]  # money /ˈmʌni/
        out.append(p)
    return ''.join(out)

words = set()
for f in FILES:
    txt = (ROOT / f).read_text(encoding='utf-8')
    for w in re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)?", txt):
        words.add(w.replace('’', "'").lower())

D = {}
for w in sorted(words):
    if w in WEAK or w in OVR:
        D[w] = WEAK.get(w) or OVR[w]
        continue
    r = E.convert(w)
    if not r or '*' in r:
        continue
    r = fix(r)
    r = re.sub(r'^([^aeiouæɑɔəɪʊʌɜˈˌ]+)([ˈˌ])', r'\2\1', r)  # sˈloʊli → ˈsloʊli
    r = r.replace('iːˌ', 'iˌ')  # everyone /ˈevriˌwʌn/
    D[w] = r

out = '// Tạo bởi tools/build-ipa.py — phiên âm Mỹ (CMU Pronouncing Dictionary, BSD). Đừng sửa tay.\nexport const D = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n'
(ROOT / 'js/ipa-dict.js').write_text(out, encoding='utf-8')
print(len(words), 'từ, có phiên âm', len(D), '·', round(len(out.encode()) / 1024), 'KB')

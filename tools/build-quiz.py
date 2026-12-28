"""Gom câu hỏi nghe hiểu tools/daily-quiz/<id>.json thành js/daily-quiz.js (chạy lại khi sửa câu hỏi)."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
Q = {p.stem: json.loads(p.read_text(encoding='utf-8')) for p in sorted((ROOT / 'tools/daily-quiz').glob('*.json'))}
for k, qs in Q.items():
    assert all(len(x['opts']) == 3 and x['a'] in (0, 1, 2) for x in qs), k
(ROOT / 'js/daily-quiz.js').write_text('// Tạo bởi tools/build-quiz.py từ tools/daily-quiz/*.json. Đừng sửa tay.\nexport const QUIZ = ' + json.dumps(Q, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print(len(Q), 'bài,', sum(map(len, Q.values())), 'câu hỏi')

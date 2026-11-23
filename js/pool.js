// Kho câu dùng chung cho Phát âm (nhại theo) và Nghe – chép.
import { SOS, PATTERNS, SCRIPTS, ENDINGS, VOCAB } from './data.js';

export const SOURCES = [
  ['sos', 'Câu cứu nguy trong meeting'],
  ['meeting', 'Câu của bạn trong hội thoại meeting'],
  ['patterns', 'Câu ví dụ trong mẫu câu'],
  ['endings', 'Luyện âm cuối (-s, -ed, -t)'],
  ['vocab', 'Câu ví dụ trong từ vựng'],
  ['them', 'Câu đồng nghiệp US/UK nói (luyện nghe)'],
];

export function pool(src) {
  switch (src) {
    case 'sos': return SOS.flatMap((g) => g.items);
    case 'meeting': return SCRIPTS.flatMap((s) => s.lines.filter((l) => l[0] === 'you').map((l) => [l[1], l[2]]));
    case 'them': return SCRIPTS.flatMap((s) => s.lines.filter((l) => l[0] === 'them').map((l) => [l[1], l[2], s.accent]));
    case 'patterns': return PATTERNS.flatMap((p) => p.examples);
    case 'endings': return ENDINGS;
    case 'vocab': return VOCAB.filter((v) => v.ex).map((v) => [v.ex, v.exVi]);
    default: return [];
  }
}

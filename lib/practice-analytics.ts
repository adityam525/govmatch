import type { SnapQ, Snapshot } from './mock-attempt';
import type { AnswerState } from './mock-test';

export interface TopicInfo { subject: string; chapter: string; topic: string; expectedSeconds: number | null }
export interface AttemptInput { id: string; submittedAt: string; snapshot: Snapshot; answers: Record<string, AnswerState> }
export type Outcome = 'correct' | 'wrong' | 'skipped';

export interface TopicStat {
  subject: string; chapter: string; topic: string;
  correct: number; wrong: number; skipped: number;
  accuracy: number | null;
  avgSeconds: number | null; expectedSeconds: number | null; paceRatio: number | null;
}
export interface Mistake {
  attemptId: string; date: string; questionId: string; kind: 'wrong' | 'skipped';
  text: string; options: string[]; correctIndex: number; selected: number | null;
  explanation: string | null; info: TopicInfo | null; timeSec: number;
}
export interface Analysis {
  totals: { attempts: number; questions: number; correct: number; wrong: number; skipped: number };
  topics: TopicStat[];
  mistakes: Mistake[];
}

export function outcomeOf(q: SnapQ, a: AnswerState | undefined): Outcome {
  const s = a ? a.selected : null;
  if (s === null || s === undefined) return 'skipped';
  return s === q.correctIndex ? 'correct' : 'wrong';
}

interface Acc { info: TopicInfo; correct: number; wrong: number; skipped: number; secs: number; timed: number; expected: number; expectedN: number }

// attempts must already be submitted. infoOf maps a question id to its topic, or null when it is unknown (an imported paper, say).
export function analyse(attempts: AttemptInput[], infoOf: (questionId: string) => TopicInfo | null): Analysis {
  const newestFirst = [...attempts].sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  const by = new Map<string, Acc>();
  const mistakes: Mistake[] = [];
  const totals = { attempts: attempts.length, questions: 0, correct: 0, wrong: 0, skipped: 0 };

  for (const at of newestFirst) {
    for (const sec of at.snapshot.sections) {
      for (const q of sec.questions) {
        const a = at.answers[q.id];
        const out = outcomeOf(q, a);
        const info = infoOf(q.id);
        const secs = a && a.timeSec > 0 ? a.timeSec : 0;
        totals.questions++;
        totals[out]++;
        if (info) {
          const key = info.subject + '|' + info.chapter + '|' + info.topic;
          const acc = by.get(key) ?? { info, correct: 0, wrong: 0, skipped: 0, secs: 0, timed: 0, expected: 0, expectedN: 0 };
          acc[out]++;
          if (secs > 0) { acc.secs += secs; acc.timed++; }
          if (info.expectedSeconds !== null) { acc.expected += info.expectedSeconds; acc.expectedN++; }
          by.set(key, acc);
        }
        if (out !== 'correct') {
          mistakes.push({
            attemptId: at.id, date: at.submittedAt, questionId: q.id, kind: out, text: q.text, options: q.options,
            correctIndex: q.correctIndex, selected: a ? a.selected : null, explanation: q.explanation, info, timeSec: secs,
          });
        }
      }
    }
  }

  const topics: TopicStat[] = [...by.values()].map((a) => {
    const avg = a.timed > 0 ? Math.round(a.secs / a.timed) : null;
    const exp = a.expectedN > 0 ? Math.round(a.expected / a.expectedN) : null;
    return {
      subject: a.info.subject, chapter: a.info.chapter, topic: a.info.topic,
      correct: a.correct, wrong: a.wrong, skipped: a.skipped,
      accuracy: a.correct + a.wrong > 0 ? Math.round((a.correct / (a.correct + a.wrong)) * 100) : null,
      avgSeconds: avg, expectedSeconds: exp,
      paceRatio: avg !== null && exp !== null && exp > 0 ? Math.round((avg / exp) * 100) / 100 : null,
    };
  }).sort((x, y) => (x.subject + x.chapter + x.topic).localeCompare(y.subject + y.chapter + y.topic));

  return { totals, topics, mistakes };
}

// Weakest first. A topic needs at least minAnswered answered questions, so one unlucky question is not a trend.
export function weakTopics(topics: TopicStat[], minAnswered = 5): TopicStat[] {
  return topics
    .filter((t) => t.accuracy !== null && t.correct + t.wrong >= minAnswered)
    .sort((a, b) => (a.accuracy as number) - (b.accuracy as number) || b.wrong - a.wrong);
}

import type { SnapQ, Snapshot } from '../lib/mock-attempt';
import type { AnswerState } from '../lib/mock-test';
import { analyse, outcomeOf, weakTopics, type TopicInfo } from '../lib/practice-analytics';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

const q = (id: string, correctIndex: number): SnapQ => ({ id, text: 'Question ' + id + ' of the check.', options: ['a', 'b', 'c', 'd'], correctIndex, marks: 1, negativeMarks: 0.25, explanation: 'Explanation for ' + id + '.' });
const snap = (qs: SnapQ[]): Snapshot => ({ title: 'Practice', durationMinutes: 10, sections: [{ name: 'Practice', durationMinutes: null, questions: qs }] });
const ans = (selected: number | null, timeSec: number): AnswerState => ({ selected, marked: false, visited: true, timeSec });

const A: TopicInfo = { subject: 'Quantitative Aptitude', chapter: 'Algebra', topic: 'Quadratic equations', expectedSeconds: 60 };
const B: TopicInfo = { subject: 'Reasoning', chapter: 'Arrangements', topic: 'Linear seating', expectedSeconds: 75 };
const infoOf = (id: string): TopicInfo | null => (id === 'q1' || id === 'q2' || id === 'q5' ? A : id === 'q3' ? B : null);

const attempts = [
  { id: 'a1', submittedAt: '2026-12-01T10:00:00Z', snapshot: snap([q('q1', 1), q('q2', 0), q('q3', 0), q('q4', 3)]), answers: { q1: ans(1, 30), q2: ans(2, 40), q4: ans(0, 20) } },
  { id: 'a2', submittedAt: '2026-12-05T10:00:00Z', snapshot: snap([q('q5', 2)]), answers: { q5: ans(1, 50) } },
];
const r = analyse(attempts, infoOf);
const ta = r.topics.find((t) => t.topic === 'Quadratic equations');
const tb = r.topics.find((t) => t.topic === 'Linear seating');

check('a right answer, a wrong one and a skipped one are told apart', outcomeOf(q('x', 2), ans(2, 5)) === 'correct' && outcomeOf(q('x', 2), ans(1, 5)) === 'wrong' && outcomeOf(q('x', 2), undefined) === 'skipped' && outcomeOf(q('x', 2), ans(null, 5)) === 'skipped');
check('totals count every question once', r.totals.attempts === 2 && r.totals.questions === 5 && r.totals.correct === 1 && r.totals.wrong === 3 && r.totals.skipped === 1);
check('a topic keeps its own correct, wrong and skipped counts', !!ta && ta.correct === 1 && ta.wrong === 2 && ta.skipped === 0);
check('accuracy counts answered questions only', !!ta && ta.accuracy === 33);
check('average seconds and pace come from the questions that took time', !!ta && ta.avgSeconds === 40 && ta.expectedSeconds === 60 && ta.paceRatio === 0.67);
check('a topic with only skipped questions has no accuracy and no pace', !!tb && tb.skipped === 1 && tb.accuracy === null && tb.paceRatio === null);
check('a question with no known topic counts in the totals but not in the topics', r.topics.length === 2);
check('the mistake list holds every wrong or skipped question, newest attempt first', r.mistakes.map((m) => m.questionId).join() === 'q5,q2,q3,q4');
check('a mistake carries what the learner chose and what was right', (() => { const m = r.mistakes.find((x) => x.questionId === 'q2'); return !!m && m.kind === 'wrong' && m.selected === 2 && m.correctIndex === 0 && m.info?.topic === 'Quadratic equations' && m.explanation === 'Explanation for q2.'; })());
check('a skipped question is marked skipped and a question without a topic has no info', (() => { const s = r.mistakes.find((x) => x.questionId === 'q3'); const u = r.mistakes.find((x) => x.questionId === 'q4'); return !!s && s.kind === 'skipped' && s.selected === null && !!u && u.info === null; })());
check('weak topics need enough answered questions', weakTopics(r.topics, 3).map((t) => t.topic).join() === 'Quadratic equations' && weakTopics(r.topics, 4).length === 0);
check('weak topics are ranked weakest first', (() => {
  const t = (name: string, c: number, w: number) => ({ subject: 's', chapter: 'c', topic: name, correct: c, wrong: w, skipped: 0, accuracy: Math.round((c / (c + w)) * 100), avgSeconds: null, expectedSeconds: null, paceRatio: null });
  return weakTopics([t('good', 9, 1), t('bad', 2, 8), t('middle', 5, 5)], 5).map((x) => x.topic).join() === 'bad,middle,good';
})());
check('with no attempts everything is empty', (() => { const e = analyse([], () => null); return e.totals.questions === 0 && e.topics.length === 0 && e.mistakes.length === 0; })());

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);

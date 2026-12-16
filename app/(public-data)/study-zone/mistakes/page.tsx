'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/features/auth/hooks';
import QuestionText from '@/components/mock/QuestionText';
import type { Mistake } from '@/lib/practice-analytics';

interface Data { mistakes: Mistake[] }
type View = 'open' | 'understood' | 'all';

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const sel = 'rounded-md border border-neutral-200 px-3 py-2 text-sm';
const keyOf = (m: Mistake) => m.attemptId + ':' + m.questionId;
const storeKey = (userId: string) => 'govmatch:understood:' + userId;

function readSet(userId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(storeKey(userId));
    const arr: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch { return new Set(); }
}
function writeSet(userId: string, set: Set<string>) {
  try { window.localStorage.setItem(storeKey(userId), JSON.stringify(Array.from(set).slice(-2000))); } catch { /* storage can be blocked */ }
}

export default function MistakesPage() {
  const { user, isLoggedIn, loading } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [view, setView] = useState<View>('open');
  const [showing, setShowing] = useState(30);
  const [understood, setUnderstood] = useState<Set<string>>(new Set());

  useEffect(() => { if (user?.id) setUnderstood(readSet(user.id)); }, [user?.id]);
  useEffect(() => {
    if (!user?.id) return;
    fetch('/api/users/' + user.id + '/practice-analytics')
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.message); return d; })
      .then(setData)
      .catch((e) => setError(e.message || 'Could not load your mistakes.'));
  }, [user?.id]);

  const toggle = (m: Mistake) => {
    if (!user?.id) return;
    const next = new Set(understood);
    const k = keyOf(m);
    if (next.has(k)) next.delete(k); else next.add(k);
    setUnderstood(next);
    writeSet(user.id, next);
  };

  const subjects = useMemo(() => Array.from(new Set((data?.mistakes ?? []).map((m) => m.info?.subject).filter((s): s is string => !!s))).sort(), [data]);
  const topics = useMemo(() => Array.from(new Set((data?.mistakes ?? []).filter((m) => !subject || m.info?.subject === subject).map((m) => m.info?.topic).filter((s): s is string => !!s))).sort(), [data, subject]);
  const list = useMemo(
    () => (data?.mistakes ?? []).filter((m) => (!subject || m.info?.subject === subject) && (!topic || m.info?.topic === topic) && (view === 'all' || (view === 'understood') === understood.has(keyOf(m)))),
    [data, subject, topic, view, understood],
  );
  const openCount = (data?.mistakes ?? []).filter((m) => !understood.has(keyOf(m))).length;

  if (loading) return <div className="page-x mx-auto max-w-3xl py-8 text-sm text-neutral-600">Loading...</div>;
  if (!isLoggedIn) return <div className="page-x mx-auto max-w-3xl py-8 text-sm text-neutral-700">Log in to review your mistakes. <Link href="/study-zone/practice" className="font-semibold text-primary-700 underline">Go to practice</Link></div>;
  if (error) return <div className="page-x mx-auto max-w-3xl py-8 text-sm text-danger">{error}</div>;
  if (!data) return <div className="page-x mx-auto max-w-3xl py-8 text-sm text-neutral-600">Loading your mistakes...</div>;

  const emptyText = data.mistakes.length === 0
    ? 'No mistakes yet. Finish a practice set and the questions you miss will be kept here.'
    : view === 'open' && !subject && !topic
      ? 'Everything is marked as understood. Choose "All" to see the questions again.'
      : 'No mistakes match these filters.';

  return (
    <div className="page-x mx-auto w-full max-w-3xl space-y-4 py-8">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Your mistakes</h1>
        <p className="mt-1 text-sm text-neutral-600">Questions you got wrong or skipped in your recent practice sets. {openCount} still to review. <Link href="/study-zone/analytics" className="font-semibold text-primary-700 underline">See your topics</Link></p>
        <p className="mt-1 text-xs text-neutral-600">What you mark as understood is saved on this device only.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Show" value={view} onChange={(e) => { setView(e.target.value as View); setShowing(30); }} className={sel}><option value="open">To review</option><option value="understood">Understood</option><option value="all">All</option></select>
        <select aria-label="Subject" value={subject} onChange={(e) => { setSubject(e.target.value); setTopic(''); setShowing(30); }} className={sel}><option value="">All subjects</option>{subjects.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        <select aria-label="Topic" value={topic} onChange={(e) => { setTopic(e.target.value); setShowing(30); }} className={sel}><option value="">All topics</option>{topics.map((s) => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      {list.length === 0 ? (
        <p className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-700">{emptyText}</p>
      ) : (
        <>
          <p className="text-xs text-neutral-600">{list.length} question{list.length === 1 ? '' : 's'}</p>
          {list.slice(0, showing).map((m) => {
            const done = understood.has(keyOf(m));
            return (
              <article key={keyOf(m)} className={'rounded-xl border p-4 ' + (done ? 'border-green-200 bg-green-50/40' : m.kind === 'wrong' ? 'border-red-200 bg-red-50/40' : 'border-neutral-200 bg-white')}>
                <div className="flex flex-wrap justify-between gap-2 text-xs text-neutral-600"><span className="font-semibold">{m.info ? m.info.topic + ' (' + m.info.subject + ')' : 'Topic not recorded'}</span><span>{fmt(m.date)}{m.kind === 'skipped' ? ' - skipped' : ''}</span></div>
                <div className="mt-2"><QuestionText text={m.text} size="sm" /></div>
                <ul className="mt-2 space-y-1">
                  {m.options.map((o, i) => {
                    const right = i === m.correctIndex, mine = i === m.selected;
                    return <li key={i} className={'rounded-md px-2 py-1 text-sm ' + (right ? 'bg-green-100 font-medium text-green-900' : mine ? 'bg-red-100 text-red-900' : 'text-neutral-700')}>{String.fromCharCode(65 + i)}. {o}{right ? '  (correct)' : ''}{mine ? '  (your answer)' : ''}</li>;
                  })}
                </ul>
                {m.explanation && <p className="mt-2 text-xs text-neutral-700"><span className="font-semibold">Explanation: </span>{m.explanation}</p>}
                <button type="button" aria-pressed={done} onClick={() => toggle(m)} className="mt-3 rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50">{done ? 'Move back to review' : 'I understand this now'}</button>
              </article>
            );
          })}
          {showing < list.length && <button type="button" onClick={() => setShowing(showing + 30)} className="rounded-md border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50">Show more</button>}
        </>
      )}
    </div>
  );
}

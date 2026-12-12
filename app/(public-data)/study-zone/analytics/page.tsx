'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks';
import type { Mistake, TopicStat } from '@/lib/practice-analytics';

interface Data { totals: { attempts: number; questions: number; correct: number; wrong: number; skipped: number }; topics: TopicStat[]; weak: TopicStat[]; mistakes: Mistake[] }

const pctText = (n: number | null) => (n === null ? '-' : n + '%');
const pace = (t: TopicStat) => (t.paceRatio === null ? '-' : t.paceRatio <= 1 ? 'On time' : t.paceRatio <= 1.5 ? 'A little slow' : 'Slow');

export default function PracticeAnalyticsPage() {
  const { user, isLoggedIn, loading } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    fetch('/api/users/' + user.id + '/practice-analytics')
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.message); return d; })
      .then(setData)
      .catch((e) => setError(e.message || 'Could not load your practice results.'));
  }, [user?.id]);

  if (loading) return <div className="page-x mx-auto max-w-4xl py-8 text-sm text-neutral-600">Loading...</div>;
  if (!isLoggedIn) return <div className="page-x mx-auto max-w-4xl py-8 text-sm text-neutral-700">Log in to see your practice results. <Link href="/study-zone/practice" className="font-semibold text-primary-700 underline">Go to practice</Link></div>;
  if (error) return <div className="page-x mx-auto max-w-4xl py-8 text-sm text-danger">{error}</div>;
  if (!data) return <div className="page-x mx-auto max-w-4xl py-8 text-sm text-neutral-600">Loading your results...</div>;

  const t = data.totals;
  const answered = t.correct + t.wrong;
  return (
    <div className="page-x mx-auto w-full max-w-4xl space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Your practice results</h1>
        <p className="mt-1 text-sm text-neutral-600">Based on your last {t.attempts} practice sets. Questions from older sets or imported papers are counted in the totals but not in the topics.</p>
      </div>

      {t.questions === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-700">
          You have not finished a practice set yet. <Link href="/study-zone/practice" className="font-semibold text-primary-700 underline">Start one</Link> and your results will appear here.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([['Questions', t.questions], ['Correct', t.correct], ['Wrong', t.wrong], ['Accuracy', answered > 0 ? Math.round((t.correct / answered) * 100) + '%' : '-']] as [string, string | number][]).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-neutral-50 p-3 text-center"><p className="text-2xs uppercase text-neutral-600">{k}</p><p className="mt-1 text-lg font-bold text-neutral-900">{v}</p></div>
            ))}
          </div>

          <section aria-labelledby="weak">
            <h2 id="weak" className="text-sm font-bold text-neutral-900">Topics to practise first</h2>
            {data.weak.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-600">Answer at least 5 questions in a topic and your weakest topics will be listed here.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.weak.map((w) => (
                  <li key={w.subject + w.chapter + w.topic} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white p-3">
                    <div><p className="text-sm font-semibold text-neutral-900">{w.topic}</p><p className="text-xs text-neutral-600">{w.subject} / {w.chapter}: {w.correct} right, {w.wrong} wrong</p></div>
                    <div className="flex items-center gap-3"><span className="text-sm font-bold text-red-700">{pctText(w.accuracy)}</span><Link href="/study-zone/practice" className="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700">Practise</Link></div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="all">
            <h2 id="all" className="text-sm font-bold text-neutral-900">All topics</h2>
            <div className="mt-2 overflow-x-auto rounded-lg border border-neutral-200">
              <table className="w-full text-sm">
                <thead><tr className="bg-neutral-50 text-left text-neutral-700">{['Topic', 'Right', 'Wrong', 'Skipped', 'Accuracy', 'Your time', 'Pace'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {data.topics.map((r) => (
                    <tr key={r.subject + r.chapter + r.topic} className="border-t border-neutral-100">
                      <td className="px-3 py-2"><span className="font-medium text-neutral-900">{r.topic}</span><span className="block text-xs text-neutral-600">{r.subject}</span></td>
                      <td className="px-3 py-2">{r.correct}</td><td className="px-3 py-2">{r.wrong}</td><td className="px-3 py-2">{r.skipped}</td>
                      <td className="px-3 py-2">{pctText(r.accuracy)}</td>
                      <td className="px-3 py-2">{r.avgSeconds === null ? '-' : r.avgSeconds + ' s'}{r.expectedSeconds !== null && <span className="block text-xs text-neutral-600">expected {r.expectedSeconds} s</span>}</td>
                      <td className="px-3 py-2">{pace(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <p className="text-sm"><Link href="/study-zone/mistakes" className="font-semibold text-primary-700 underline">Review your mistakes</Link> ({t.wrong + t.skipped} questions)</p>
        </>
      )}
    </div>
  );
}

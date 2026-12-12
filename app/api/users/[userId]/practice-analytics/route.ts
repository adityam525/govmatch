import { NextResponse } from 'next/server';
import { requireSelf } from '@/lib/require-user';
import { loadPracticeAnalysis } from '@/lib/practice-load';
import { weakTopics } from '@/lib/practice-analytics';

interface Params { params: Promise<{ userId: string }> }

export async function GET(_req: Request, { params }: Params) {
  const { userId } = await params;
  const guard = await requireSelf(userId);
  if (!guard.ok) return guard.response;
  try {
    const a = await loadPracticeAnalysis(userId);
    return NextResponse.json({ totals: a.totals, topics: a.topics, weak: weakTopics(a.topics, 5).slice(0, 8), mistakes: a.mistakes.slice(0, 300) });
  } catch (error) {
    console.error('Failed to load practice analytics:', error);
    return NextResponse.json({ message: 'Could not load your practice results.' }, { status: 500 });
  }
}

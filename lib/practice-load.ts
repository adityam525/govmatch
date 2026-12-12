import { prisma } from '@/lib/prisma';
import type { Snapshot } from '@/lib/mock-attempt';
import type { AnswerState } from '@/lib/mock-test';
import { analyse, type Analysis, type AttemptInput, type TopicInfo } from '@/lib/practice-analytics';

// Last 60 submitted practice attempts of a learner, with the topic of every question that came from a template.
export async function loadPracticeAnalysis(userId: string): Promise<Analysis> {
  const rows = await prisma.mockAttempt.findMany({
    where: { userId, submittedAt: { not: null }, test: { userId, source: 'PRACTICE' } },
    orderBy: { submittedAt: 'desc' },
    take: 60,
    select: { id: true, submittedAt: true, snapshot: true, answers: true },
  });
  const attempts: AttemptInput[] = rows.map((r) => ({
    id: r.id,
    submittedAt: (r.submittedAt as Date).toISOString(),
    snapshot: r.snapshot as unknown as Snapshot,
    answers: (r.answers ?? {}) as unknown as Record<string, AnswerState>,
  }));

  const ids = new Set<string>();
  for (const a of attempts) for (const s of a.snapshot.sections) for (const q of s.questions) ids.add(q.id);
  const stored = ids.size
    ? await prisma.mockQuestion.findMany({ where: { id: { in: Array.from(ids) }, templateId: { not: null } }, select: { id: true, templateId: true } })
    : [];
  const templateIds = Array.from(new Set(stored.map((s) => s.templateId as string)));
  const templates = templateIds.length
    ? await prisma.qbTemplate.findMany({
        where: { id: { in: templateIds } },
        select: { id: true, expectedSeconds: true, topic: { select: { name: true, chapter: { select: { name: true, subject: { select: { name: true } } } } } } },
      })
    : [];

  const infoByTemplate = new Map<string, TopicInfo>();
  for (const t of templates) {
    infoByTemplate.set(t.id, { subject: t.topic.chapter.subject.name, chapter: t.topic.chapter.name, topic: t.topic.name, expectedSeconds: t.expectedSeconds });
  }
  const infoByQuestion = new Map<string, TopicInfo>();
  for (const s of stored) {
    const info = infoByTemplate.get(s.templateId as string);
    if (info) infoByQuestion.set(s.id, info);
  }
  return analyse(attempts, (id) => infoByQuestion.get(id) ?? null);
}

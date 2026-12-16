import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/lib/admin-session';

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      authProvider: true,
      createdAt: true,
      profile: { select: { profileStrength: true } },
      subscription: { select: { plan: true, status: true, expiresAt: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(users);
}

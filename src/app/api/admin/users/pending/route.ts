// src/app/api/admin/users/pending/route.ts
import { NextResponse } from 'next/server';
import { getPendingUsers } from '@/lib/user-service';
// import { getCurrentUser } from '@/lib/session'; // Hypothetical for real auth

export async function GET(request: Request) {
  // In a real app, you'd verify admin status here:
  // const sessionUser = await getCurrentUser();
  // if (!sessionUser || sessionUser.role !== 'admin') {
  //   return NextResponse.json({ message: 'Unauthorized' }, { status: 403 });
  // }

  try {
    const pendingUsers = await getPendingUsers();
    return NextResponse.json(pendingUsers);
  } catch (error) {
    console.error('API Error fetching pending users:', error);
    return NextResponse.json({ message: 'Failed to fetch pending users', details: (error as Error).message }, { status: 500 });
  }
}

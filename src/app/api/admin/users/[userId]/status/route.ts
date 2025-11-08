// src/app/api/admin/users/[userId]/status/route.ts
import { NextResponse } from 'next/server';
import { updateUserStatus } from '@/lib/user-service';
import type { RegistrationStatus } from '@/lib/types';
// import { getCurrentUser } from '@/lib/session'; // Hypothetical for real auth

export async function PUT(request: Request, { params }: { params: { userId: string } }) {
  const userId = params.userId;

  // In a real app, verify admin status:
  // const sessionUser = await getCurrentUser();
  // if (!sessionUser || sessionUser.role !== 'admin') {
  //   return NextResponse.json({ message: 'Unauthorized' }, { status: 403 });
  // }

  try {
    const { status } = await request.json() as { status: RegistrationStatus };

    if (!userId) {
      return NextResponse.json({ message: 'User ID is required.' }, { status: 400 });
    }
    if (!status || !['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ message: 'Invalid status. Must be "approved" or "rejected".' }, { status: 400 });
    }

    const success = await updateUserStatus(userId, status);
    if (success) {
      return NextResponse.json({ message: `User status updated to ${status}.` });
    } else {
      return NextResponse.json({ message: 'User not found or status not updated.' }, { status: 404 });
    }
  } catch (error) {
    console.error(`API Error updating status for user ${userId}:`, error);
    return NextResponse.json({ message: 'Failed to update user status', details: (error as Error).message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { shareFormWithUser, unshareFormWithUser, getFormShares } from '@/lib/form-service';
import type { FormShareUser } from '@/lib/types';

// Handle POST requests to /api/forms/[formId]/share (share a form with users)
export async function POST(request: Request, { params }: { params: { formId: string } }) {
  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID' }, { status: 400 });
    }

    // Expecting an array of objects: { userId: string; permission: string }
    const shares: Array<{ userId: string; permission: string }> = await request.json();

    if (!Array.isArray(shares) || shares.length === 0) {
      return NextResponse.json({ message: 'Invalid request body. Requires an array of share objects, each with userId and permission.' }, { status: 400 });
    }

    // TODO: Add authorization check - ensure current user is admin or owner of the form.

    for (const share of shares) {
      if (typeof share.userId !== 'string' || typeof share.permission !== 'string') {
        return NextResponse.json({ message: 'Invalid share object format in the array. Each object must have a string userId and a string permission.' }, { status: 400 });
      }
      await shareFormWithUser(formIdNum, share.userId, share.permission);
    }

    return NextResponse.json({ message: 'Form shared successfully' });
  } catch (error) {
    console.error('Error sharing form:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error sharing form';
    return NextResponse.json({ message: 'Error sharing form', details: errorMessage }, { status: 500 });
  }
}

// Handle DELETE requests to /api/forms/[formId]/share (unshare a form from users)
export async function DELETE(request: Request, { params }: { params: { formId: string } }) {
  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID' }, { status: 400 });
    }

    // Expecting an array of user IDs (strings) or objects with userId and optional permission
    // For simplicity, let's expect an array of { userId: string, permission?: string }
    // If permission is not provided, all shares for that user for that form are removed.
    const unshares: Array<{ userId: string; permission?: string }> = await request.json();

    if (!Array.isArray(unshares) || unshares.length === 0) {
      return NextResponse.json({ message: 'Invalid request body. Requires an array of objects, each with a userId string and optional permission string.' }, { status: 400 });
    }
    
    // TODO: Add authorization check

    for (const unshare of unshares) {
       if (typeof unshare.userId !== 'string') {
         return NextResponse.json({ message: 'Invalid userId format in the array. Each userId must be a string.' }, { status: 400 });
      }
      await unshareFormWithUser(formIdNum, unshare.userId, unshare.permission);
    }

    return NextResponse.json({ message: 'Form unshared successfully' });
  } catch (error) {
    console.error('Error unsharing form:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error unsharing form';
    return NextResponse.json({ message: 'Error unsharing form', details: errorMessage }, { status: 500 });
  }
}

// Handle GET requests to /api/forms/[formId]/share (get users form is shared with)
export async function GET(request: Request, { params }: { params: { formId: string } }) {
  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID' }, { status: 400 });
    }

    // TODO: Add authorization check - ensure current user can view shares for this form.

    const sharedUsers: FormShareUser[] = await getFormShares(formIdNum);
    return NextResponse.json(sharedUsers);
  } catch (error) {
    console.error('Error fetching form shares:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error fetching form shares';
    return NextResponse.json({ message: 'Error fetching form shares', details: errorMessage }, { status: 500 });
  }
}

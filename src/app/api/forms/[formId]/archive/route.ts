// src/app/api/forms/[formId]/archive/route.ts
import { NextResponse } from 'next/server';
import { archiveForm, unarchiveForm } from '@/lib/form-service';
// import { getCurrentUser } from '@/lib/session'; // Hypothetical session utility

export async function POST(request: Request, { params }: { params: { formId: string } }) {
  // TODO: Add authentication and authorization check (e.g., ensure user is admin)
  // const user = await getCurrentUser();
  // if (!user || user.role !== 'admin') {
  //   return NextResponse.json({ message: 'Unauthorized' }, { status: 403 });
  // }

  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID format' }, { status: 400 });
    }

    const success = await archiveForm(formIdNum);
    if (success) {
      return NextResponse.json({ message: 'Form archived successfully' });
    } else {
      return NextResponse.json({ message: 'Form archive failed or form not found' }, { status: 404 });
    }
  } catch (error) {
    console.error(`Error archiving form ${params.formId}:`, error);
    return NextResponse.json({ message: 'Error archiving form', details: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { formId: string } }) {
  // TODO: Add authentication and authorization check
  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID format' }, { status: 400 });
    }

    const success = await unarchiveForm(formIdNum);
    if (success) {
      return NextResponse.json({ message: 'Form unarchived successfully' });
    } else {
      return NextResponse.json({ message: 'Form unarchive failed or form not found' }, { status: 404 });
    }
  } catch (error) {
    console.error(`Error unarchiving form ${params.formId}:`, error);
    return NextResponse.json({ message: 'Error unarchiving form', details: (error as Error).message }, { status: 500 });
  }
}

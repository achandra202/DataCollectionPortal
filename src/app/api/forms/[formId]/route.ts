import { NextResponse } from 'next/server';
import { getFormById, updateForm } from '@/lib/form-service';
import type { FormField } from '@/lib/types';

// Handle GET requests to /api/forms/[formId] (get a specific form)
export async function GET(request: Request, { params }: { params: { formId: string } }) {
  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID format' }, { status: 400 });
    }

    const form = await getFormById(formIdNum);
    if (form) {
      return NextResponse.json(form);
    } else {
      return NextResponse.json({ message: 'Form not found' }, { status: 404 });
    }
  } catch (error) {
    console.error(`Error fetching form ${params.formId}:`, error);
    return NextResponse.json({ message: 'Error fetching form', details: (error as Error).message }, { status: 500 });
  }
}

// Handle PUT requests to /api/forms/[formId] (update a specific form)
export async function PUT(request: Request, { params }: { params: { formId: string } }) {
  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID format' }, { status: 400 });
    }

    const { title, description, fields, updatedByUserId } = await request.json() as { title: string; description?: string; fields: FormField[]; updatedByUserId: string };

    if (!title || !fields || !updatedByUserId) {
      return NextResponse.json({ message: 'Missing required form data: title, fields, and updatedByUserId are required.' }, { status: 400 });
    }

    const success = await updateForm(formIdNum, title, description, fields, updatedByUserId);
    if (success) {
      return NextResponse.json({ message: 'Form updated successfully' });
    } else {
      // This case might not be reached if updateForm throws on failure
      return NextResponse.json({ message: 'Form update failed or form not found' }, { status: 404 });
    }
  } catch (error) {
    console.error(`Error updating form ${params.formId}:`, error);
    // Check if the error is due to form not found or other DB issue
    if ((error as Error).message.toLowerCase().includes('not found')) { // Simplistic check
        return NextResponse.json({ message: 'Form not found for update', details: (error as Error).message }, { status: 404 });
    }
    return NextResponse.json({ message: 'Error updating form', details: (error as Error).message }, { status: 500 });
  }
}

// DELETE handler can be added here if needed
// export async function DELETE(request: Request, { params }: { params: { formId: string } }) { ... }

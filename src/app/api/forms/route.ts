import { NextResponse } from 'next/server';
import { createForm, getAllForms } from '@/lib/form-service';
import type { FormField } from '@/lib/types'; // Ensure FormField is imported

// Handle GET requests to /api/forms (get all non-archived forms by default)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeArchived = searchParams.get('includeArchived') === 'true';

  try {
    const forms = await getAllForms(includeArchived);
    return NextResponse.json(forms);
  } catch (error) {
    console.error('Error fetching forms:', error);
    return NextResponse.json({ message: 'Error fetching forms', details: (error as Error).message }, { status: 500 });
  }
}

// Handle POST requests to /api/forms (create a new form)
export async function POST(request: Request) {
  try {
    // Adjust according to how user ID is obtained (e.g., from session, headers)
    // For now, assuming it might be part of the body or a default value
    const { title, description, fields, createdByUserId } = await request.json() as { title: string; description?: string; fields: FormField[]; createdByUserId: string};
    
    if (!title || !fields || !createdByUserId) {
      return NextResponse.json({ message: 'Missing required form data: title, fields, and createdByUserId are required.' }, { status: 400 });
    }

    const formId = await createForm(title, description, fields, createdByUserId);
    return NextResponse.json({ id: formId, message: 'Form created successfully' }, { status: 201 });
  } catch (error) {
    console.error('Error creating form:', error);
    return NextResponse.json({ message: 'Error creating form', details: (error as Error).message }, { status: 500 });
  }
}


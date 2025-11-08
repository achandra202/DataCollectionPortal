// src/app/api/forms/[formId]/submit/route.ts
import { NextResponse } from 'next/server';
import { submitFormData } from '@/lib/form-service';

export async function POST(request: Request, { params }: { params: { formId: string } }) {
  try {
    const formIdNum = parseInt(params.formId, 10);
    if (isNaN(formIdNum)) {
      return NextResponse.json({ message: 'Invalid form ID' }, { status: 400 });
    }

    const { data, submittedByUserId } = await request.json() as { data: Record<string, any>, submittedByUserId?: string };

    if (!data || Object.keys(data).length === 0) {
        return NextResponse.json({ message: 'Submission data cannot be empty.' }, { status: 400 });
    }

    const submissionId = await submitFormData(formIdNum, data, submittedByUserId);
    return NextResponse.json({ id: submissionId, message: 'Form submitted successfully' }, { status: 201 });
  } catch (error) {
    console.error(`Error submitting form ${params.formId}:`, error);
    return NextResponse.json({ message: 'Error submitting form', details: (error as Error).message }, { status: 500 });
  }
}

// src/app/api/forms/archived/route.ts
import { NextResponse } from 'next/server';
import { getArchivedForms } from '@/lib/form-service';

export async function GET() {
  try {
    const forms = await getArchivedForms();
    return NextResponse.json(forms);
  } catch (error) {
    console.error('Error fetching archived forms:', error);
    return NextResponse.json({ message: 'Error fetching archived forms', details: (error as Error).message }, { status: 500 });
  }
}

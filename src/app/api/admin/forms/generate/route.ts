// src/app/api/admin/forms/generate/route.ts
import { NextResponse } from 'next/server';
import { generateForm } from '@/ai/flows/generate-form-flow';
// In a real app, you'd add admin authentication here.

export async function POST(request: Request) {
  try {
    const { prompt } = (await request.json()) as { prompt: string };

    if (!prompt) {
      return NextResponse.json({ message: 'Prompt is required.' }, { status: 400 });
    }

    const generatedForm = await generateForm(prompt);

    return NextResponse.json(generatedForm);

  } catch (error) {
    console.error('Error in AI form generation route:', error);
    // Provide a more generic error message to the client
    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred.';
    return NextResponse.json({ message: 'Failed to generate form using AI.', details: errorMessage }, { status: 500 });
  }
}

// src/ai/flows/generate-form-flow.ts
'use server';
/**
 * @fileOverview A flow for generating a data collection form from a text prompt.
 *
 * - generateForm - A function that takes a text prompt and returns a structured form object.
 * - GeneratedForm - The output type for the generateForm function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GeneratedFormFieldOptionSchema = z.object({
  label: z.string().describe('The display label for the option.'),
  value: z.string().describe('The submission value for the option. Should be a simplified, lowercase version of the label (e.g., "option_1").'),
});

const GeneratedFormFieldSchema = z.object({
  label: z.string().describe('A descriptive, user-friendly label for the form field (e.g., "Full Name").'),
  type: z.enum(['text', 'textarea', 'dropdown', 'radio', 'checkbox', 'email', 'number', 'date']).describe('The type of the form field.'),
  required: z.boolean().optional().describe('Whether the field is mandatory.'),
  placeholder: z.string().optional().describe('Example text to display inside the input field.'),
  options: z.array(GeneratedFormFieldOptionSchema).optional().describe('An array of options for "dropdown" or "radio" field types. Should have at least 2 options if the type is dropdown or radio.'),
});

const GeneratedFormSchema = z.object({
  title: z.string().describe('A concise and descriptive title for the form.'),
  description: z.string().optional().describe('A brief description of the form\'s purpose.'),
  fields: z.array(GeneratedFormFieldSchema).describe('An array of field objects that make up the form.'),
});

export type GeneratedForm = z.infer<typeof GeneratedFormSchema>;

// This is the main function that will be called from the API route.
export async function generateForm(prompt: string): Promise<GeneratedForm> {
  return generateFormFlow(prompt);
}

const generateFormPrompt = ai.definePrompt({
  name: 'generateFormPrompt',
  input: { schema: z.string() },
  output: { schema: GeneratedFormSchema },
  prompt: `You are an expert in creating data collection forms. Based on the following prompt, generate a structured form object.

  Prompt: {{{input}}}

  Guidelines:
  - Create a clear and relevant title and an optional description.
  - Generate between 3 and 8 relevant form fields.
  - For each field, provide a descriptive label.
  - Choose the most appropriate field type ('text', 'textarea', 'dropdown', 'radio', 'checkbox', 'email', 'number', 'date').
  - If a field is for choosing one of several options (e.g., department, size, priority), use the 'dropdown' or 'radio' type and provide a list of options. Each option must have a 'label' and a 'value'.
  - Mark fields as 'required' if they seem essential.
  - Provide a 'placeholder' where it would be helpful.`,
});

const generateFormFlow = ai.defineFlow(
  {
    name: 'generateFormFlow',
    inputSchema: z.string(),
    outputSchema: GeneratedFormSchema,
  },
  async (prompt) => {
    const { output } = await generateFormPrompt(prompt);
    // The output is already validated against GeneratedFormSchema by the definePrompt call
    return output!;
  }
);

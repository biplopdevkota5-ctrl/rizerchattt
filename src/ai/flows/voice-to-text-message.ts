'use server';
/**
 * @fileOverview A Genkit flow for converting speech input to text.
 *
 * - voiceToText - A function that handles the speech-to-text conversion process.
 * - VoiceToTextSchemaInput - The input type for the voiceToText function.
 * - VoiceToTextSchemaOutput - The return type for the voiceToText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const VoiceToTextSchemaInput = z.object({
  audioDataUri: z
    .string()
    .describe(
      "Audio data as a data URI that must include a MIME type (e.g., 'audio/webm') and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type VoiceToTextSchemaInput = z.infer<typeof VoiceToTextSchemaInput>;

const VoiceToTextSchemaOutput = z.object({
  transcribedText: z.string().describe('The transcribed text from the audio input.'),
});
export type VoiceToTextSchemaOutput = z.infer<typeof VoiceToTextSchemaOutput>;

export async function voiceToText(input: VoiceToTextSchemaInput): Promise<VoiceToTextSchemaOutput> {
  return voiceToTextFlow(input);
}

const transcribeAudioPrompt = ai.definePrompt({
  name: 'transcribeAudioPrompt',
  input: {schema: VoiceToTextSchemaInput},
  output: {schema: VoiceToTextSchemaOutput},
  prompt: `Transcribe the following audio into text. Only output the transcribed text, nothing else.\n\nAudio: {{media url=audioDataUri}}`,
});

const voiceToTextFlow = ai.defineFlow(
  {
    name: 'voiceToTextFlow',
    inputSchema: VoiceToTextSchemaInput,
    outputSchema: VoiceToTextSchemaOutput,
  },
  async (input) => {
    // Call the prompt with the input. The prompt is already configured to handle media.
    const {output} = await transcribeAudioPrompt(input);
    return output!;
  }
);

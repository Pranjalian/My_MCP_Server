import { z } from 'zod';

export const DraftEmailSchema = z.object({
  to: z.array(z.string().email()),
  subject: z.string().min(1).max(998),
  body: z.string().min(1),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  isHtml: z.boolean().optional(),
});

export const SendEmailSchema = DraftEmailSchema;

export type DraftEmailParams = z.infer<typeof DraftEmailSchema>;
export type SendEmailParams = z.infer<typeof SendEmailSchema>;

export interface DraftResult {
  success: true;
  operation: 'gmail_create_draft';
  draftId: string;
  messageId: string;
  message: string;
}

export interface SendResult {
  success: true;
  operation: 'gmail_send_email';
  messageId: string;
  message: string;
}

import { z } from 'zod';

export const MAX_ATTACHMENTS = 10;
/** Total decoded size cap. Gmail's limit is 25 MB for the encoded message; base64 adds ~33%. */
export const MAX_TOTAL_ATTACHMENT_BYTES = 15 * 1024 * 1024;

const BASE64_RE = /^[A-Za-z0-9+/]*={0,2}$/;

export function decodedBase64Size(b64: string): number {
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

export const AttachmentSchema = z.object({
  filename: z
    .string()
    .min(1)
    .max(255)
    .refine((f) => !/[\x00-\x1f\x7f/\\"]/.test(f), 'filename must not contain control characters, slashes or quotes')
    .refine((f) => f.trim() !== '' && f !== '.' && f !== '..', 'invalid filename'),
  mimeType: z
    .string()
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9!#$&^_.+-]*\/[a-zA-Z0-9][a-zA-Z0-9!#$&^_.+-]*$/, 'invalid MIME type'),
  contentBase64: z
    .string()
    .min(1)
    .refine((s) => s.length % 4 === 0 && BASE64_RE.test(s), 'contentBase64 must be valid standard base64'),
});

export type Attachment = z.infer<typeof AttachmentSchema>;

export const DraftEmailSchema = z.object({
  to: z.array(z.string().email()),
  subject: z.string().min(1).max(998),
  body: z.string().min(1),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  isHtml: z.boolean().optional(),
  attachments: z
    .array(AttachmentSchema)
    .max(MAX_ATTACHMENTS)
    .refine(
      (list) => list.reduce((n, a) => n + decodedBase64Size(a.contentBase64), 0) <= MAX_TOTAL_ATTACHMENT_BYTES,
      `total attachment size must not exceed ${MAX_TOTAL_ATTACHMENT_BYTES / (1024 * 1024)} MB`
    )
    .optional(),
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

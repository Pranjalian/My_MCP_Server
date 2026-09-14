import { z } from 'zod';

export const TextStyleSchema = z.object({
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  fontSize: z.number().optional(),
});

export const ParagraphStyleSchema = z.object({
  alignment: z.enum(['START', 'CENTER', 'END', 'JUSTIFIED']).optional(),
});

export const HeadingBlockSchema = z.object({
  type: z.literal('heading'),
  level: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6)
  ]),
  text: z.string(),
});

export const ParagraphBlockSchema = z.object({
  type: z.literal('paragraph'),
  text: z.string(),
  textStyle: TextStyleSchema.optional(),
  paragraphStyle: ParagraphStyleSchema.optional(),
});

export const BulletListBlockSchema = z.object({
  type: z.literal('bulletList'),
  items: z.array(z.string()).min(1),
});

export const NumberedListBlockSchema = z.object({
  type: z.literal('numberedList'),
  items: z.array(z.string()).min(1),
});

export const ContentBlockSchema = z.discriminatedUnion('type', [
  HeadingBlockSchema,
  ParagraphBlockSchema,
  BulletListBlockSchema,
  NumberedListBlockSchema,
]);

export const AppendContentSchema = z.object({
  documentId: z.string().min(1),
  content: z.array(ContentBlockSchema).min(1),
});

export const CreateDocumentSchema = z.object({
  title: z.string().min(1),
  content: z.array(ContentBlockSchema).optional(),
});

export type TextStyle = z.infer<typeof TextStyleSchema>;
export type ParagraphStyle = z.infer<typeof ParagraphStyleSchema>;
export type HeadingBlock = z.infer<typeof HeadingBlockSchema>;
export type ParagraphBlock = z.infer<typeof ParagraphBlockSchema>;
export type BulletListBlock = z.infer<typeof BulletListBlockSchema>;
export type NumberedListBlock = z.infer<typeof NumberedListBlockSchema>;
export type ContentBlock = z.infer<typeof ContentBlockSchema>;
export type AppendContentParams = z.infer<typeof AppendContentSchema>;
export type CreateDocumentParams = z.infer<typeof CreateDocumentSchema>;

export interface AppendResult {
  success: true;
  operation: 'google_docs_append_content';
  documentId: string;
  message: string;
}

export interface CreateResult {
  success: true;
  operation: 'google_docs_create_document';
  documentId: string;
  documentUrl: string;
  message: string;
}

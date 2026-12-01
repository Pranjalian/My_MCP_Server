import { GmailService } from '../../services/gmailService.js';
import { DraftEmailParams } from '../../models/gmail.models.js';
import { ErrorHandler } from '../../errors/errorHandler.js';

export const gmailCreateDraftTool = {
  definition: {
    name: 'gmail_create_draft',
    description: `Creates a Gmail draft without sending it.
Use this tool to compose an email draft that can be reviewed before sending.
This operation does NOT send the email — it only saves it as a draft.
The draft can later be found in the user's Gmail Drafts folder.
Supports optional file attachments via the "attachments" array (filename, mimeType, base64 contentBase64).`,
    inputSchema: {
      type: 'object',
      properties: {
        to:      { type: 'array', items: { type: 'string' }, description: 'Recipient email addresses' },
        subject: { type: 'string', description: 'Email subject line' },
        body:    { type: 'string', description: 'Email body content' },
        cc:      { type: 'array', items: { type: 'string' }, description: 'CC recipients (optional)' },
        bcc:     { type: 'array', items: { type: 'string' }, description: 'BCC recipients (optional)' },
        isHtml:  { type: 'boolean', description: 'Whether body is HTML (default: false)' },
        attachments: {
          type: 'array',
          maxItems: 10,
          description: 'Optional file attachments (max 10, 15 MB total decoded)',
          items: {
            type: 'object',
            properties: {
              filename:      { type: 'string', description: 'File name, e.g. results.sarif (no path separators)' },
              mimeType:      { type: 'string', description: 'MIME type, e.g. application/json' },
              contentBase64: { type: 'string', description: 'Standard base64-encoded file content' },
            },
            required: ['filename', 'mimeType', 'contentBase64'],
          },
        },
      },
      required: ['to', 'subject', 'body'],
    },
  },
  handler: async (args: unknown, gmailService: GmailService) => {
    try {
      const result = await gmailService.createDraft(args as DraftEmailParams);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      };
    } catch (error) {
      const mcpError = ErrorHandler.handleError(error, 'gmail_create_draft');
      const mcpResponse = ErrorHandler.toMCPResponse(mcpError, 'gmail_create_draft');
      return {
        content: [{ type: 'text', text: JSON.stringify(mcpResponse, null, 2) }],
        isError: true
      };
    }
  }
};

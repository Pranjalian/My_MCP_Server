import { GmailService } from '../../services/gmailService.js';
import { SendEmailParams } from '../../models/gmail.models.js';
import { ErrorHandler } from '../../errors/errorHandler.js';

export const gmailSendEmailTool = {
  definition: {
    name: 'gmail_send_email',
    description: `Sends an email immediately using the authenticated Gmail account.
⚠️ WARNING: This operation SENDS a real email and cannot be undone.
Only invoke this tool when you have high confidence the user wants the email sent.
If unsure, use gmail_create_draft instead to save a draft for review.
The email will appear in the recipient's inbox immediately after sending.`,
    inputSchema: {
      type: 'object',
      properties: {
        to:      { type: 'array', items: { type: 'string' }, description: 'Recipient email addresses' },
        subject: { type: 'string', description: 'Email subject line' },
        body:    { type: 'string', description: 'Email body content' },
        cc:      { type: 'array', items: { type: 'string' }, description: 'CC recipients (optional)' },
        bcc:     { type: 'array', items: { type: 'string' }, description: 'BCC recipients (optional)' },
        isHtml:  { type: 'boolean', description: 'Whether body is HTML (default: false)' },
      },
      required: ['to', 'subject', 'body'],
    },
  },
  handler: async (args: unknown, gmailService: GmailService) => {
    try {
      const result = await gmailService.sendEmail(args as SendEmailParams);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      };
    } catch (error) {
      const mcpError = ErrorHandler.handleError(error, 'gmail_send_email');
      const mcpResponse = ErrorHandler.toMCPResponse(mcpError, 'gmail_send_email');
      return {
        content: [{ type: 'text', text: JSON.stringify(mcpResponse, null, 2) }],
        isError: true
      };
    }
  }
};

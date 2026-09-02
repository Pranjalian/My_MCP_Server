import { google } from 'googleapis';
import { GoogleOAuthService } from '../auth/googleOAuthService.js';
import { EmailValidator } from '../validation/emailValidator.js';
import { logger } from '../config/logger.js';
import { MimeBuilder } from './mimeBuilder.js';
import { DraftEmailParams, SendEmailParams, DraftResult, SendResult } from '../models/gmail.models.js';
import { GmailError, ErrorCodes } from '../errors/errors.js';

export class GmailService {
  constructor(
    private authService: GoogleOAuthService,
    private emailValidator: typeof EmailValidator,
    private loggerModule: typeof logger
  ) {}

  async createDraft(params: DraftEmailParams): Promise<DraftResult> {
    const validationErrors = this.emailValidator.validateDraftInput(params);
    if (validationErrors.length > 0) {
      throw validationErrors[0];
    }

    const authClient = await this.authService.getAuthenticatedClient();
    const gmail = google.gmail({ version: 'v1', auth: authClient as any });

    const mimeMessage = MimeBuilder.buildMimeMessage(params);
    const encodedMessage = MimeBuilder.encodeForGmailApi(mimeMessage);

    try {
      const response = await gmail.users.drafts.create({
        userId: 'me',
        requestBody: {
          message: {
            raw: encodedMessage,
          },
        },
      });

      this.loggerModule.info('Gmail draft created successfully', { 
        draftId: response.data.id, 
        messageId: response.data.message?.id 
      });

      return {
        success: true,
        operation: 'gmail_create_draft',
        draftId: response.data.id || '',
        messageId: response.data.message?.id || '',
        message: 'Draft created successfully',
      };
    } catch (error: any) {
      throw new GmailError(ErrorCodes.GMAIL_API_ERROR, `Failed to create draft: ${error.message}`, error.status || 500);
    }
  }

  async sendEmail(params: SendEmailParams): Promise<SendResult> {
    const validationErrors = this.emailValidator.validateSendInput(params);
    if (validationErrors.length > 0) {
      throw validationErrors[0];
    }

    const authClient = await this.authService.getAuthenticatedClient();
    const gmail = google.gmail({ version: 'v1', auth: authClient as any });

    const mimeMessage = MimeBuilder.buildMimeMessage(params);
    const encodedMessage = MimeBuilder.encodeForGmailApi(mimeMessage);

    try {
      const response = await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage,
        },
      });

      this.loggerModule.info('Email sent successfully', { 
        messageId: response.data.id 
      });

      return {
        success: true,
        operation: 'gmail_send_email',
        messageId: response.data.id || '',
        message: 'Email sent successfully',
      };
    } catch (error: any) {
      throw new GmailError(ErrorCodes.GMAIL_API_ERROR, `Failed to send email: ${error.message}`, error.status || 500);
    }
  }
}

import { google } from 'googleapis';
import { GoogleOAuthService } from '../auth/googleOAuthService.js';
import { GoogleDocsFormattingService } from './googleDocsFormattingService.js';
import { DocumentValidator } from '../validation/documentValidator.js';
import { logger } from '../config/logger.js';
import { AppendContentParams, AppendResult } from '../models/docs.models.js';
import { MCPError } from '../errors/errors.js';

export class GoogleDocsService {
  constructor(
    private authService: GoogleOAuthService,
    private formattingService: GoogleDocsFormattingService,
    private documentValidator: typeof DocumentValidator,
    private loggerInstance: typeof logger
  ) {}

  async appendContent(params: AppendContentParams): Promise<AppendResult> {
    try {
      // 1. Validate documentId and content via documentValidator
      const validationErrors = this.documentValidator.validateAppendContentInput(params);
      
      if (validationErrors.length > 0) {
        throw new MCPError(
          'VALIDATION_ERROR',
          `Validation failed: ${validationErrors.map(e => e.message).join(', ')}`
        );
      }

      // 2. Get authenticated client
      const authClient = await this.authService.getAuthenticatedClient();
      
      // 3. Create docs client: google.docs({ version: 'v1', auth: client })
      const docs = google.docs({ version: 'v1', auth: authClient as any });

      // 4. Retrieve current document
      const doc = await docs.documents.get({ documentId: params.documentId });

      if (!doc.data) {
        throw new MCPError('DOCUMENT_NOT_FOUND', `Document with ID ${params.documentId} not found or could not be read`);
      }

      // 5. Calculate insertion index
      const endIndex = GoogleDocsFormattingService.calculateEndOfDocumentIndex(doc.data);

      // 6. Convert content to batch requests
      const requests = this.formattingService.convertToRequests(params.content, endIndex);

      if (requests.length === 0) {
         return {
            success: true,
            operation: 'google_docs_append_content',
            documentId: params.documentId,
            message: 'No content to append'
         };
      }

      // 7. Execute batch update
      await docs.documents.batchUpdate({
        documentId: params.documentId,
        requestBody: { requests }
      });

      // 8. Log success (without document content)
      this.loggerInstance.info('Appended content to Google Doc successfully', {
        documentId: params.documentId,
        blocksCount: params.content.length
      });

      // 9. Return AppendResult
      return {
        success: true,
        operation: 'google_docs_append_content',
        documentId: params.documentId,
        message: 'Content appended successfully'
      };

    } catch (error: any) {
      if (error instanceof MCPError) {
        throw error;
      }

      this.loggerInstance.error('Failed to append content to Google Doc', error);
      
      const status = error.status || (error.response && error.response.status);
      if (status === 404) {
        throw new MCPError('DOCUMENT_NOT_FOUND', `Document with ID ${params.documentId} not found`);
      } else if (status === 403) {
        throw new MCPError('INSUFFICIENT_PERMISSIONS', `Permission denied to edit document with ID ${params.documentId}`);
      } else if (status === 401) {
        throw new MCPError('AUTHENTICATION_ERROR', `Authentication failed`);
      }
      
      throw new MCPError('GOOGLE_DOCS_API_ERROR', `Failed to append content: ${error.message || 'Unknown error'}`);
    }
  }

  async createDocument(params: import('../models/docs.models.js').CreateDocumentParams): Promise<import('../models/docs.models.js').CreateResult> {
    try {
      const validationErrors = this.documentValidator.validateCreateDocumentInput(params);
      
      if (validationErrors.length > 0) {
        throw new MCPError(
          'VALIDATION_ERROR',
          `Validation failed: ${validationErrors.map(e => e.message).join(', ')}`
        );
      }

      const authClient = await this.authService.getAuthenticatedClient();
      const docs = google.docs({ version: 'v1', auth: authClient as any });

      const response = await docs.documents.create({
        requestBody: {
          title: params.title
        }
      });

      const documentId = response.data.documentId;
      if (!documentId) {
        throw new MCPError('GOOGLE_DOCS_API_ERROR', 'Failed to retrieve document ID after creation');
      }

      if (params.content && params.content.length > 0) {
        await this.appendContent({
          documentId,
          content: params.content
        });
      }

      this.loggerInstance.info('Created new Google Doc', {
        documentId,
        title: params.title
      });

      return {
        success: true,
        operation: 'google_docs_create_document',
        documentId: documentId,
        documentUrl: `https://docs.google.com/document/d/${documentId}/edit`,
        message: 'Document created successfully' + (params.content ? ' and content appended' : '')
      };
    } catch (error: any) {
      if (error instanceof MCPError) {
        throw error;
      }
      this.loggerInstance.error('Failed to create Google Doc', error);
      
      const status = error.status || (error.response && error.response.status);
      if (status === 401) {
        throw new MCPError('AUTHENTICATION_ERROR', `Authentication failed`);
      }
      
      throw new MCPError('GOOGLE_DOCS_API_ERROR', `Failed to create document: ${error.message || 'Unknown error'}`);
    }
  }
}

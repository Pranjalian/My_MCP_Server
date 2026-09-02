import { GoogleDocsService } from '../../services/googleDocsService.js';
import { ErrorHandler } from '../../errors/errorHandler.js';

export const googleDocsAppendContentTool = {
  definition: {
    name: 'google_docs_append_content',
    description: `Appends formatted content to the end of an existing Google Doc.
All existing document content is preserved — this tool only adds new content at the end.
Supports headings, paragraphs (with optional text styling), bullet lists, and numbered lists.
The documentId can be found in the Google Doc URL: docs.google.com/document/d/{documentId}/edit`,
    inputSchema: {
      type: 'object',
      properties: {
        documentId: {
          type: 'string',
          description: 'The Google Document ID (from the document URL)'
        },
        content: {
          type: 'array',
          description: 'Array of content blocks to append',
          items: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                enum: ['heading', 'paragraph', 'bulletList', 'numberedList'],
                description: 'Content block type'
              },
              text:  { type: 'string', description: 'Text content (for heading/paragraph)' },
              level: { type: 'number', description: 'Heading level 1-6 (for heading type only)' },
              items: {
                type: 'array',
                items: { type: 'string' },
                description: 'List items (for bulletList/numberedList types)'
              },
              textStyle: {
                type: 'object',
                description: 'Optional text formatting',
                properties: {
                  bold:      { type: 'boolean' },
                  italic:    { type: 'boolean' },
                  underline: { type: 'boolean' },
                  fontSize:  { type: 'number' }
                }
              },
              paragraphStyle: {
                type: 'object',
                description: 'Optional paragraph formatting',
                properties: {
                  alignment: {
                    type: 'string',
                    enum: ['START', 'CENTER', 'END', 'JUSTIFIED']
                  }
                }
              }
            },
            required: ['type']
          }
        }
      },
      required: ['documentId', 'content']
    }
  },

  handler: async (args: any, googleDocsService: GoogleDocsService) => {
    try {
      const result = await googleDocsService.appendContent(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      };
    } catch (error) {
      const mcpError = ErrorHandler.handleError(error, 'google_docs_append_content');
      const mcpResponse = ErrorHandler.toMCPResponse(mcpError, 'google_docs_append_content');
      return {
        content: [{ type: 'text', text: JSON.stringify(mcpResponse, null, 2) }],
        isError: true
      };
    }
  }
};

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { GoogleDocsService } from '../../services/googleDocsService.js';
import { CreateDocumentParams } from '../../models/docs.models.js';

export const googleDocsCreateDocumentTool = {
  definition: {
    name: 'google_docs_create_document',
    description: 'Creates a new Google Document with a specific title and optional content.',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'The title of the new document'
        },
        content: {
          type: 'array',
          description: 'Optional content blocks to append immediately after creation',
          items: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                enum: ['heading', 'paragraph', 'bulletList', 'numberedList']
              },
              text: {
                type: 'string'
              },
              level: {
                type: 'number',
                description: 'For headings, the level (1-6)'
              },
              items: {
                type: 'array',
                items: { type: 'string' },
                description: 'For bullet or numbered lists'
              },
              textStyle: {
                type: 'object',
                properties: {
                  bold: { type: 'boolean' },
                  italic: { type: 'boolean' }
                }
              }
            },
            required: ['type']
          }
        }
      },
      required: ['title']
    }
  } as Tool,
  
  handler: async (args: any, docsService: GoogleDocsService) => {
    const params = args as CreateDocumentParams;
    const result = await docsService.createDocument(params);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }
};

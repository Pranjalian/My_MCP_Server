import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { configService } from '../config/config.js';
import { LocalTokenStore } from '../auth/localTokenStore.js';
import { GoogleOAuthService } from '../auth/googleOAuthService.js';
import { GmailService } from '../services/gmailService.js';
import { GoogleDocsFormattingService } from './../services/googleDocsFormattingService.js';
import { GoogleDocsService } from '../services/googleDocsService.js';
import { EmailValidator } from '../validation/emailValidator.js';
import { DocumentValidator } from '../validation/documentValidator.js';
import { logger } from '../config/logger.js';
import { MCPError } from '../errors/errors.js';

import { gmailCreateDraftTool } from '../tools/gmail/gmailCreateDraftTool.js';
import { gmailSendEmailTool } from '../tools/gmail/gmailSendEmailTool.js';
import { googleDocsAppendContentTool } from '../tools/google-docs/googleDocsAppendContentTool.js';

export class MCPServerApp {
  private server: Server;
  private authService: GoogleOAuthService;
  private gmailService: GmailService;
  private googleDocsService: GoogleDocsService;

  constructor() {
    // 1. Validate configuration
    // 1. Validate configuration (Done in ConfigService constructor)

    // 2. Initialize auth
    const tokenStoreLocation = configService.get('TOKEN_STORE_LOCATION');
    const tokenStore = new LocalTokenStore(tokenStoreLocation);
    this.authService = new GoogleOAuthService(configService, tokenStore);

    // 3. Initialize services (dependency injection)
    this.gmailService = new GmailService(this.authService, EmailValidator, logger);
    const formattingService = new GoogleDocsFormattingService();
    this.googleDocsService = new GoogleDocsService(
      this.authService, formattingService, DocumentValidator, logger
    );

    // 4. Create MCP server
    this.server = new Server(
      { 
        name: configService.get('MCP_SERVER_NAME') || 'google-workspace-mcp', 
        version: configService.get('MCP_SERVER_VERSION') || '1.0.0'
      },
      { capabilities: { tools: {} } }
    );
  }

  registerTools(): void {
    // Register tool list handler
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        gmailCreateDraftTool.definition,
        gmailSendEmailTool.definition,
        googleDocsAppendContentTool.definition,
      ]
    }));

    // Register tool call handler
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      switch (request.params.name) {
        case 'gmail_create_draft':
          return await gmailCreateDraftTool.handler(request.params.arguments, this.gmailService);
        case 'gmail_send_email':
          return await gmailSendEmailTool.handler(request.params.arguments, this.gmailService);
        case 'google_docs_append_content':
          return await googleDocsAppendContentTool.handler(request.params.arguments, this.googleDocsService);
        default:
          throw new MCPError('UNKNOWN_TOOL', `Unknown tool: ${request.params.name}`);
      }
    });
  }

  async start(): Promise<void> {
    this.registerTools();

    const transport = configService.get('MCP_TRANSPORT');
    if (transport === 'stdio') {
      const stdioTransport = new StdioServerTransport();
      await this.server.connect(stdioTransport);
    } else {
      throw new Error(`Unsupported transport: ${transport}`);
    }

    logger.info('MCP server started', {
      name: configService.get('MCP_SERVER_NAME'),
      transport,
      tools: ['gmail_create_draft', 'gmail_send_email', 'google_docs_append_content']
    });
  }

  async shutdown(): Promise<void> {
    await this.server.close();
    logger.info('MCP server shut down');
  }
}

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import type { Server as HttpServer } from 'node:http';

import { configService } from '../config/config.js';
import { LocalTokenStore } from '../auth/localTokenStore.js';
import { EnvTokenStore } from '../auth/envTokenStore.js';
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
import { googleDocsCreateDocumentTool } from '../tools/google-docs/googleDocsCreateDocumentTool.js';

export class MCPServerApp {
  private authService: GoogleOAuthService;
  private gmailService: GmailService;
  private googleDocsService: GoogleDocsService;
  
  // Stdio server instance
  private stdioServer?: Server;
  
  // HTTP server instances
  private expressApp?: express.Express;
  private httpServer?: HttpServer;
  
  // Map of active SSE transports for HTTP multi-client support
  private transports = new Map<string, SSEServerTransport>();

  constructor() {
    // 1. Initialize auth
    const tokenStoreType = configService.get('TOKEN_STORE_TYPE');
    let tokenStore;
    if (tokenStoreType === 'env') {
      tokenStore = new EnvTokenStore(configService.get('GOOGLE_TOKENS_JSON'));
    } else {
      const tokenStoreLocation = configService.get('TOKEN_STORE_LOCATION');
      tokenStore = new LocalTokenStore(tokenStoreLocation);
    }
    this.authService = new GoogleOAuthService(configService, tokenStore);

    // 2. Initialize services (dependency injection)
    this.gmailService = new GmailService(this.authService, EmailValidator, logger);
    const formattingService = new GoogleDocsFormattingService();
    this.googleDocsService = new GoogleDocsService(
      this.authService, formattingService, DocumentValidator, logger
    );
  }

  /**
   * Creates a new MCP Server instance with tools registered.
   * This allows us to instantiate a separate Server per SSE connection.
   */
  private createServerInstance(): Server {
    const server = new Server(
      { 
        name: configService.get('MCP_SERVER_NAME') || 'google-workspace-mcp', 
        version: configService.get('MCP_SERVER_VERSION') || '1.0.0'
      },
      { capabilities: { tools: {} } }
    );

    // Register tool list handler
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        gmailCreateDraftTool.definition,
        gmailSendEmailTool.definition,
        googleDocsAppendContentTool.definition,
        googleDocsCreateDocumentTool.definition,
      ]
    }));

    // Register tool call handler
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
      switch (request.params.name) {
        case 'gmail_create_draft':
          return await gmailCreateDraftTool.handler(request.params.arguments, this.gmailService);
        case 'gmail_send_email':
          return await gmailSendEmailTool.handler(request.params.arguments, this.gmailService);
        case 'google_docs_append_content':
          return await googleDocsAppendContentTool.handler(request.params.arguments, this.googleDocsService);
        case 'google_docs_create_document':
          return await googleDocsCreateDocumentTool.handler(request.params.arguments, this.googleDocsService);
        default:
          throw new MCPError('UNKNOWN_TOOL', `Unknown tool: ${request.params.name}`);
      }
    });

    return server;
  }

  async start(): Promise<void> {
    const transport = configService.get('MCP_TRANSPORT');
    
    if (transport === 'stdio') {
      this.stdioServer = this.createServerInstance();
      const stdioTransport = new StdioServerTransport();
      await this.stdioServer.connect(stdioTransport);
      
      logger.info('MCP server started', {
        name: configService.get('MCP_SERVER_NAME'),
        transport,
        tools: ['gmail_create_draft', 'gmail_send_email', 'google_docs_append_content', 'google_docs_create_document']
      });
      
    } else if (transport === 'http') {
      this.expressApp = express();
      
      // Basic Authentication Middleware (Production Grade)
      // For Railway, define API_KEY in the environment variables
      const apiKey = process.env.API_KEY;
      if (apiKey) {
        this.expressApp.use((req, res, next) => {
          const providedKey = req.headers['x-api-key'] || req.query.key;
          if (providedKey !== apiKey) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
          }
          next();
        });
      } else {
        logger.warn('No API_KEY environment variable set. The SSE endpoints will be public.');
      }

      this.expressApp.get('/sse', async (req, res) => {
        logger.info('New SSE connection established');
        const sseTransport = new SSEServerTransport('/messages', res);
        const serverInstance = this.createServerInstance();
        
        await serverInstance.connect(sseTransport);
        this.transports.set(sseTransport.sessionId, sseTransport);

        res.on('close', () => {
          logger.info(`SSE connection closed for session: ${sseTransport.sessionId}`);
          this.transports.delete(sseTransport.sessionId);
          serverInstance.close();
        });
      });

      this.expressApp.post('/messages', async (req, res) => {
        const sessionId = req.query.sessionId as string;
        const sseTransport = this.transports.get(sessionId);
        if (!sseTransport) {
          res.status(404).json({ error: 'Session not found' });
          return;
        }
        await sseTransport.handlePostMessage(req, res);
      });

      const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
      this.httpServer = this.expressApp.listen(port, () => {
        logger.info('MCP server started', { 
          transport: 'http', 
          port,
          tools: ['gmail_create_draft', 'gmail_send_email', 'google_docs_append_content', 'google_docs_create_document']
        });
      });
      
    } else {
      throw new Error(`Unsupported transport: ${transport}`);
    }
  }

  async shutdown(): Promise<void> {
    if (this.stdioServer) {
      await this.stdioServer.close();
    }
    
    if (this.httpServer) {
      this.httpServer.close();
    }
    
    logger.info('MCP server shut down');
  }
}

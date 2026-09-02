import { z } from 'zod';

export const ConfigSchema = z.object({
  MCP_SERVER_NAME: z.string().default('google-workspace-mcp'),
  MCP_SERVER_VERSION: z.string().default('1.0.0'),
  MCP_TRANSPORT: z.enum(['stdio', 'http']).default('stdio'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
  GOOGLE_CLIENT_SECRET: z.string().min(1, "GOOGLE_CLIENT_SECRET is required"),
  GOOGLE_REDIRECT_URI: z.string().url("GOOGLE_REDIRECT_URI must be a valid URL"),
  GOOGLE_GMAIL_SCOPES: z.string().default('https://www.googleapis.com/auth/gmail.compose'),
  GOOGLE_DOCS_SCOPES: z.string().default('https://www.googleapis.com/auth/documents'),
  TOKEN_STORE_TYPE: z.enum(['local', 'env']).default('env'),
  TOKEN_STORE_LOCATION: z.string().default('./tokens'),
  GOOGLE_TOKENS_JSON: z.string().optional(),
});

export type Config = z.infer<typeof ConfigSchema>;

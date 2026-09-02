import { DraftResult, SendResult } from './gmail.models.js';
import { AppendResult } from './docs.models.js';

export interface MCPErrorResponse {
  success: false;
  operation: string;
  error: {
    code: string;
    message: string;
  };
}

export type MCPToolResponse = DraftResult | SendResult | AppendResult | MCPErrorResponse;

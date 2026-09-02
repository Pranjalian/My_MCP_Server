import { MCPError, InternalServerError, GoogleApiError } from './errors.js';
import { logger } from '../config/logger.js';
import { MCPErrorResponse } from '../models/common.models.js';

export class ErrorHandler {
  static handleError(error: unknown, operation: string = 'unknown'): MCPError {
    logger.error(`Error in operation ${operation}`, { error });
    if (error instanceof MCPError) {
      return error;
    }
    
    if (error && typeof error === 'object' && 'code' in error && 'message' in error) {
      // Map basic google api errors
      return new GoogleApiError((error as any).code?.toString() || 'GOOGLE_API_ERROR', (error as any).message);
    }

    return new InternalServerError(error instanceof Error ? error.message : String(error));
  }

  static toMCPResponse(error: MCPError, operation: string): MCPErrorResponse {
    const sanitizedError = this.sanitize(error);
    return {
      success: false,
      operation,
      error: {
        code: sanitizedError.code,
        message: sanitizedError.message,
      },
    };
  }

  static sanitize(error: MCPError): MCPError {
    // Return a new object with only code and message, ensuring no stack traces or secrets are leaked.
    const sanitized = new MCPError(error.code, error.message, error.statusCode);
    sanitized.stack = undefined;
    return sanitized;
  }
}

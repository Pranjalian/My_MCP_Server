export class MCPError extends Error {
  constructor(public code: string, message: string, public statusCode: number = 500) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class ValidationError extends MCPError {
  constructor(message: string) {
    super(ErrorCodes.MISSING_REQUIRED_FIELD, message, 400); // Default to missing required field, can be overridden
  }
}
export class AuthenticationError extends MCPError {}
export class AuthorizationError extends MCPError {}
export class GoogleApiError extends MCPError {}
export class GmailError extends GoogleApiError {}
export class GoogleDocsError extends GoogleApiError {}
export class ConfigurationError extends MCPError {
  constructor(message: string) {
    super(ErrorCodes.MISSING_CONFIGURATION, message, 500);
  }
}
export class InternalServerError extends MCPError {
  constructor(message: string) {
    super(ErrorCodes.UNEXPECTED_ERROR, message, 500);
  }
}

export const ErrorCodes = {
  // Validation
  INVALID_EMAIL_ADDRESS: 'INVALID_EMAIL_ADDRESS',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  INVALID_DOCUMENT_ID: 'INVALID_DOCUMENT_ID',
  INVALID_CONTENT_STRUCTURE: 'INVALID_CONTENT_STRUCTURE',
  UNSUPPORTED_FORMATTING: 'UNSUPPORTED_FORMATTING',
  SUBJECT_TOO_LONG: 'SUBJECT_TOO_LONG',

  // Auth
  AUTHENTICATION_REQUIRED: 'AUTHENTICATION_REQUIRED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_REFRESH_FAILED: 'TOKEN_REFRESH_FAILED',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',

  // Google API
  GMAIL_API_ERROR: 'GMAIL_API_ERROR',
  GOOGLE_DOCS_API_ERROR: 'GOOGLE_DOCS_API_ERROR',
  DOCUMENT_NOT_FOUND: 'DOCUMENT_NOT_FOUND',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  GOOGLE_API_UNAVAILABLE: 'GOOGLE_API_UNAVAILABLE',

  // System
  MISSING_CONFIGURATION: 'MISSING_CONFIGURATION',
  INVALID_CONFIGURATION: 'INVALID_CONFIGURATION',
  UNEXPECTED_ERROR: 'UNEXPECTED_ERROR',
} as const;

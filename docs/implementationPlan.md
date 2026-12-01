# Implementation Plan — Generic Gmail & Google Docs MCP Server

> **Version:** 1.0  
> **Status:** Draft  
> **Derived from:**  
> - [problemStatement.md](file:///d:/GenAI/Practice/Pranju/My_MCP_server/docs/problemStatement.md)  
> - [architecture.md](file:///d:/GenAI/Practice/Pranju/My_MCP_server/docs/architecture.md)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Technology Stack](#2-technology-stack)
3. [Phase Overview](#3-phase-overview)
4. [Phase 1 — Repository Analysis & Project Setup](#4-phase-1--repository-analysis--project-setup)
5. [Phase 2 — Foundation & Cross-Cutting Concerns](#5-phase-2--foundation--cross-cutting-concerns)
6. [Phase 3 — Google OAuth 2.0 Authentication](#6-phase-3--google-oauth-20-authentication)
7. [Phase 4 — Gmail Integration](#7-phase-4--gmail-integration)
8. [Phase 5 — Google Docs Integration](#8-phase-5--google-docs-integration)
9. [Phase 6 — MCP Server Assembly & Integration](#9-phase-6--mcp-server-assembly--integration)
10. [Phase 7 — Testing & Quality Assurance](#10-phase-7--testing--quality-assurance)
11. [Phase 8 — Documentation & Deployment Readiness](#11-phase-8--documentation--deployment-readiness)
12. [Dependency Graph Between Phases](#12-dependency-graph-between-phases)
13. [Risk Register](#13-risk-register)
14. [Acceptance Criteria Checklist](#14-acceptance-criteria-checklist)

---

## 1. Executive Summary

This plan details the step-by-step implementation of a **generic MCP server** exposing three tools for Gmail and Google Docs. The work is organized into **8 sequential phases**, each building on the previous one. Every phase includes specific deliverables, files to create/modify, implementation steps, and verification criteria.

### Deliverables Summary

| Phase | Focus                        | Key Output                                              |
| ----- | ---------------------------- | ------------------------------------------------------- |
| 1     | Analysis & Project Setup     | Initialized project, dependencies, folder structure     |
| 2     | Foundation                   | Config, errors, logging, validation framework           |
| 3     | Authentication               | Working Google OAuth with token persistence             |
| 4     | Gmail                        | `gmail_create_draft` + `gmail_send_email` + tests       |
| 5     | Google Docs                  | `google_docs_append_content` + formatting + tests       |
| 6     | MCP Assembly                 | All tools registered, discoverable, end-to-end verified |
| 7     | Testing & QA                 | Full test suite, lint, type-check, build                |
| 8     | Docs & Deployment            | README, `.env.example`, Dockerfile, final polish        |

---

## 2. Technology Stack

> Finalize during Phase 1 based on repository inspection. The plan below assumes the recommended stack.

| Concern              | Choice                                | Package / Tool                        |
| -------------------- | ------------------------------------- | ------------------------------------- |
| Language             | TypeScript                            | `typescript` 5.x                      |
| Runtime              | Node.js 20 LTS+                       | —                                     |
| MCP SDK              | Official TypeScript SDK               | `@modelcontextprotocol/sdk`           |
| Google APIs          | Official Node.js client               | `googleapis`                          |
| Google Auth          | Official auth library                 | `google-auth-library`                 |
| Schema Validation    | Zod                                   | `zod`                                 |
| Testing              | Vitest (or Jest)                       | `vitest`                              |
| Linting              | ESLint + TypeScript plugin            | `eslint`, `@typescript-eslint/*`      |
| Build                | tsup or tsc                           | `tsup`                                |
| Environment          | dotenv                                | `dotenv`                              |
| Package Manager      | npm (or pnpm)                         | —                                     |

---

## 3. Phase Overview

```mermaid
graph LR
    P1["Phase 1<br/>Analysis &<br/>Setup"] --> P2["Phase 2<br/>Foundation"]
    P2 --> P3["Phase 3<br/>Auth"]
    P3 --> P4["Phase 4<br/>Gmail"]
    P3 --> P5["Phase 5<br/>Google Docs"]
    P4 --> P6["Phase 6<br/>MCP Assembly"]
    P5 --> P6
    P6 --> P7["Phase 7<br/>Testing & QA"]
    P7 --> P8["Phase 8<br/>Docs &<br/>Deployment"]
```

> **Note:** Phases 4 and 5 can run in parallel once Phase 3 is complete.

---

## 4. Phase 1 — Repository Analysis & Project Setup

### Objective

Inspect the existing repository, finalize the technology stack, initialize the project, install dependencies, and create the folder structure defined in the architecture.

### Pre-Conditions

- None (starting phase)

### Steps

#### Step 1.1 — Inspect Existing Repository

| Action | Details |
|--------|---------|
| Check for existing `package.json`, `tsconfig.json`, `pyproject.toml`, or `pom.xml` | Determine if a tech stack is already in place |
| Check for existing MCP implementation | Avoid replacing working code |
| Check for existing Google auth code | Reuse if compatible |
| Check for existing tests | Understand test framework in use |
| Document findings | Record what exists and what needs to be built |

#### Step 1.2 — Initialize the Project

```bash
# If no existing project
npm init -y
```

#### Step 1.3 — Install Dependencies

**Production dependencies:**

```bash
npm install @modelcontextprotocol/sdk googleapis google-auth-library zod dotenv
```

**Development dependencies:**

```bash
npm install -D typescript @types/node vitest eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin tsup
```

#### Step 1.4 — Configure TypeScript

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "declaration": true,
    "sourceMap": true,
    "resolveJsonModule": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

#### Step 1.5 — Create Project Structure

```
mcp-google-workspace-server/
├── src/
│   ├── server/
│   ├── tools/
│   │   ├── gmail/
│   │   └── google-docs/
│   ├── services/
│   ├── auth/
│   ├── models/
│   ├── validation/
│   ├── errors/
│   ├── config/
│   └── index.ts                  ← Entry point
├── tests/
│   ├── unit/
│   │   ├── validation/
│   │   ├── services/
│   │   └── formatting/
│   ├── mcp/
│   └── integration/
├── docs/
│   ├── problemStatement.md
│   ├── architecture.md
│   └── implementationPlan.md     ← This document
├── .env.example
├── .gitignore
├── tsconfig.json
├── package.json
└── README.md
```

#### Step 1.6 — Configure Package Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "build": "tsup src/index.ts --format esm --dts",
    "dev": "tsx src/index.ts",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:integration": "vitest run --config vitest.integration.config.ts",
    "lint": "eslint src/ tests/",
    "typecheck": "tsc --noEmit"
  }
}
```

#### Step 1.7 — Create `.gitignore`

```
node_modules/
dist/
.env
tokens/
*.log
```

### Deliverables

- [ ] Project initialized with `package.json`
- [ ] All dependencies installed
- [ ] `tsconfig.json` configured
- [ ] Complete folder structure created
- [ ] Build scripts configured
- [ ] `.gitignore` in place

### Verification

```bash
npm run typecheck   # Should pass (no source files yet, but config is valid)
npm run build       # Should succeed with empty entry point
```

---

## 5. Phase 2 — Foundation & Cross-Cutting Concerns

### Objective

Build the foundational layers that all subsequent phases depend on: configuration management, error handling framework, logging, and validation utilities.

### Pre-Conditions

- Phase 1 complete

### Steps

---

#### Step 2.1 — Configuration Service

**File:** `src/config/config.ts`

**Implementation:**

```
ConfigService
├── load()              → Read environment variables using dotenv
├── get(key: string)    → Retrieve typed config value
├── validate()          → Check all mandatory vars; throw on missing
└── getProfile()        → Return "development" | "production"
```

**Required Environment Variables:**

| Variable               | Required | Default                    |
|------------------------|----------|----------------------------|
| `MCP_SERVER_NAME`      | No       | `google-workspace-mcp`     |
| `MCP_SERVER_VERSION`   | No       | `1.0.0`                    |
| `MCP_TRANSPORT`        | No       | `stdio`                    |
| `LOG_LEVEL`            | No       | `info`                     |
| `GOOGLE_CLIENT_ID`     | Yes      | —                          |
| `GOOGLE_CLIENT_SECRET` | Yes      | —                          |
| `GOOGLE_REDIRECT_URI`  | Yes      | —                          |
| `GOOGLE_GMAIL_SCOPES`  | No       | `gmail.compose`            |
| `GOOGLE_DOCS_SCOPES`   | No       | `documents`                |
| `TOKEN_STORE_TYPE`     | No       | `local`                    |
| `TOKEN_STORE_LOCATION` | No       | `./tokens`                 |

**Behavior:**
- On startup, call `validate()`.
- If any **required** variable is missing → throw `ConfigurationError` with a clear message listing which variables are missing.
- Secrets (`GOOGLE_CLIENT_SECRET`) must never appear in logs or error messages.

**File:** `src/config/config.schema.ts`

Define a Zod schema for the full config shape:

```typescript
const ConfigSchema = z.object({
  MCP_SERVER_NAME: z.string().default('google-workspace-mcp'),
  MCP_SERVER_VERSION: z.string().default('1.0.0'),
  MCP_TRANSPORT: z.enum(['stdio', 'http']).default('stdio'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_REDIRECT_URI: z.string().url(),
  // ... remaining fields
});
```

---

#### Step 2.2 — Error Handling Framework

**File:** `src/errors/errors.ts`

Create the error class hierarchy:

```typescript
// Base error
class MCPError extends Error {
  code: string;
  statusCode: number;
}

// Specific errors
class ValidationError extends MCPError { }
class AuthenticationError extends MCPError { }
class AuthorizationError extends MCPError { }
class GoogleApiError extends MCPError { }
class GmailError extends GoogleApiError { }
class GoogleDocsError extends GoogleApiError { }
class ConfigurationError extends MCPError { }
class InternalServerError extends MCPError { }
```

**Error Codes — define as constants:**

```typescript
const ErrorCodes = {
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
```

**File:** `src/errors/errorHandler.ts`

```
ErrorHandler
├── handleError(error: unknown)           → MCPError
├── toMCPResponse(error: MCPError)        → sanitized JSON response
├── mapGoogleApiError(error)              → MCPError subclass
└── sanitize(error: MCPError)             → strip secrets/stack traces
```

**Sanitization rules:**
- Never include `stack` in MCP responses.
- Never include tokens, client secrets, or refresh tokens.
- Include only `code`, `message`, and `operation`.

---

#### Step 2.3 — Logging Framework

**File:** `src/config/logger.ts`

**Implementation:**

```typescript
// Structured logger wrapping console or a logging library
const logger = {
  debug(message: string, context?: Record<string, unknown>),
  info(message: string, context?: Record<string, unknown>),
  warn(message: string, context?: Record<string, unknown>),
  error(message: string, context?: Record<string, unknown>),
};
```

**Log entry shape:**

```json
{
  "timestamp": "2026-09-02T12:30:00Z",
  "level": "info",
  "message": "Tool invoked",
  "tool": "gmail_create_draft",
  "requestId": "req-abc123",
  "durationMs": 342,
  "success": true
}
```

**Redaction rules — implement a `redact()` helper:**

| Field Pattern              | Action        |
|---------------------------|---------------|
| `*token*`, `*secret*`     | Replace value with `[REDACTED]` |
| `*password*`              | Replace value with `[REDACTED]` |
| `body` (email body)       | Replace value with `[REDACTED]` |
| `content` (doc content)   | Replace value with `[REDACTED]` |

**Log level** is driven by `LOG_LEVEL` environment variable.

---

#### Step 2.4 — Validation Utilities

**File:** `src/validation/emailValidator.ts`

```typescript
class EmailValidator {
  static validateEmailAddresses(addresses: string[], fieldName: string): void;
  static validateSubject(subject: string): void;
  static validateBody(body: string): void;
  static validateContentType(isHtml?: boolean): void;

  // Validates all fields together, returns list of errors
  static validateDraftInput(input: DraftEmailParams): ValidationError[];
  static validateSendInput(input: SendEmailParams): ValidationError[];
}
```

**Email validation rules:**
- Use RFC 5322 simplified regex or a validation library.
- Reject empty `to` array.
- Reject empty or missing `subject`.
- Reject empty or missing `body`.
- Subject max length: 998 characters (RFC 2822 line length limit).

**File:** `src/validation/documentValidator.ts`

```typescript
class DocumentValidator {
  static validateDocumentId(documentId: string): void;
  static validateContent(content: ContentBlock[]): void;
  static validateContentBlock(block: ContentBlock): void;
  static validateHeadingBlock(block: HeadingBlock): void;
  static validateParagraphBlock(block: ParagraphBlock): void;
  static validateListBlock(block: BulletListBlock | NumberedListBlock): void;
}
```

**Document validation rules:**
- `documentId` must be non-empty string.
- `content` must be non-empty array.
- Each block must have a valid `type`.
- Heading `level` must be 1–6.
- List `items` must be non-empty array of strings.

---

#### Step 2.5 — Data Models

**File:** `src/models/gmail.models.ts`

```typescript
// Input models
interface DraftEmailParams {
  to: string[];
  subject: string;
  body: string;
  cc?: string[];
  bcc?: string[];
  isHtml?: boolean;
}

interface SendEmailParams extends DraftEmailParams { }

// Output models
interface DraftResult {
  success: true;
  operation: 'gmail_create_draft';
  draftId: string;
  messageId: string;
  message: string;
}

interface SendResult {
  success: true;
  operation: 'gmail_send_email';
  messageId: string;
  message: string;
}
```

Define corresponding Zod schemas for runtime validation.

**File:** `src/models/docs.models.ts`

```typescript
// Content block discriminated union
type ContentBlock = HeadingBlock | ParagraphBlock | BulletListBlock | NumberedListBlock;

interface HeadingBlock {
  type: 'heading';
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

interface ParagraphBlock {
  type: 'paragraph';
  text: string;
  textStyle?: TextStyle;
  paragraphStyle?: ParagraphStyle;
}

interface BulletListBlock {
  type: 'bulletList';
  items: string[];
}

interface NumberedListBlock {
  type: 'numberedList';
  items: string[];
}

interface TextStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: number;
}

interface ParagraphStyle {
  alignment?: 'START' | 'CENTER' | 'END' | 'JUSTIFIED';
}

// Input
interface AppendContentParams {
  documentId: string;
  content: ContentBlock[];
}

// Output
interface AppendResult {
  success: true;
  operation: 'google_docs_append_content';
  documentId: string;
  message: string;
}
```

Define corresponding Zod schemas.

**File:** `src/models/common.models.ts`

```typescript
// Generic error response
interface MCPErrorResponse {
  success: false;
  operation: string;
  error: {
    code: string;
    message: string;
  };
}

// Union response type
type MCPToolResponse = DraftResult | SendResult | AppendResult | MCPErrorResponse;
```

---

#### Step 2.6 — Create `.env.example`

**File:** `.env.example`

```env
# MCP Server Configuration
MCP_SERVER_NAME=google-workspace-mcp
MCP_SERVER_VERSION=1.0.0
MCP_TRANSPORT=stdio
LOG_LEVEL=info

# Google OAuth 2.0
GOOGLE_CLIENT_ID=your-client-id-here
GOOGLE_CLIENT_SECRET=your-client-secret-here
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth/callback

# Google API Scopes
GOOGLE_GMAIL_SCOPES=https://www.googleapis.com/auth/gmail.compose
GOOGLE_DOCS_SCOPES=https://www.googleapis.com/auth/documents

# Token Storage
TOKEN_STORE_TYPE=local
TOKEN_STORE_LOCATION=./tokens
```

---

### Deliverables

- [ ] `src/config/config.ts` — ConfigService with validation
- [ ] `src/config/config.schema.ts` — Zod schema for configuration
- [ ] `src/config/logger.ts` — Structured logger with redaction
- [ ] `src/errors/errors.ts` — Error class hierarchy
- [ ] `src/errors/errorHandler.ts` — Centralized error handler
- [ ] `src/validation/emailValidator.ts` — Email validation utilities
- [ ] `src/validation/documentValidator.ts` — Document validation utilities
- [ ] `src/models/gmail.models.ts` — Gmail type definitions + Zod schemas
- [ ] `src/models/docs.models.ts` — Google Docs type definitions + Zod schemas
- [ ] `src/models/common.models.ts` — Shared response types
- [ ] `.env.example` — Template environment file

### Verification

```bash
npm run typecheck              # All types resolve correctly
npm run test -- validation     # Validator unit tests pass
npm run test -- errors         # Error handler tests pass
npm run test -- config         # Config validation tests pass
```

### Unit Tests for Phase 2

**File:** `tests/unit/validation/emailValidator.test.ts`

| Test Case                             | Expected Result         |
| ------------------------------------- | ----------------------- |
| Valid single recipient                | Pass                    |
| Valid multiple recipients             | Pass                    |
| Empty `to` array                      | `ValidationError`       |
| Invalid email format `not-an-email`   | `ValidationError`       |
| Missing `@` symbol                    | `ValidationError`       |
| Empty subject                         | `ValidationError`       |
| Subject exceeding 998 chars           | `ValidationError`       |
| Empty body                            | `ValidationError`       |
| Valid CC/BCC                          | Pass                    |
| Invalid CC address                    | `ValidationError`       |

**File:** `tests/unit/validation/documentValidator.test.ts`

| Test Case                             | Expected Result         |
| ------------------------------------- | ----------------------- |
| Valid document ID                     | Pass                    |
| Empty document ID                     | `ValidationError`       |
| Valid heading block                   | Pass                    |
| Heading with level 0                  | `ValidationError`       |
| Heading with level 7                  | `ValidationError`       |
| Valid paragraph block                 | Pass                    |
| Empty content array                   | `ValidationError`       |
| Unknown block type                    | `ValidationError`       |
| Bullet list with empty items          | `ValidationError`       |
| Valid numbered list                   | Pass                    |

**File:** `tests/unit/config/config.test.ts`

| Test Case                             | Expected Result         |
| ------------------------------------- | ----------------------- |
| All required vars present             | Config loads            |
| Missing `GOOGLE_CLIENT_ID`            | `ConfigurationError`    |
| Missing `GOOGLE_CLIENT_SECRET`        | `ConfigurationError`    |
| Invalid `MCP_TRANSPORT` value         | `ConfigurationError`    |
| Invalid `LOG_LEVEL` value             | `ConfigurationError`    |
| Default values applied correctly      | Pass                    |

---

## 6. Phase 3 — Google OAuth 2.0 Authentication

### Objective

Implement a centralized authentication service that provides authenticated Google API clients to all services. Implement token persistence with a swappable storage backend.

### Pre-Conditions

- Phase 2 complete (config, errors, models)

### Steps

---

#### Step 3.1 — TokenStore Interface & Local Implementation

**File:** `src/auth/tokenStore.ts`

```typescript
interface TokenStore {
  saveTokens(tokens: GoogleTokens): Promise<void>;
  loadTokens(): Promise<GoogleTokens | null>;
  deleteTokens(): Promise<void>;
  hasValidTokens(): Promise<boolean>;
}

interface GoogleTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date?: number;
  token_type: string;
  scope: string;
}
```

**File:** `src/auth/localTokenStore.ts`

```typescript
class LocalTokenStore implements TokenStore {
  constructor(private storagePath: string);

  async saveTokens(tokens: GoogleTokens): Promise<void>;
  // Write to file at storagePath as encrypted/JSON
  // Ensure directory exists
  // Set restrictive file permissions (0600)

  async loadTokens(): Promise<GoogleTokens | null>;
  // Read from file, return null if not found

  async deleteTokens(): Promise<void>;
  // Remove token file

  async hasValidTokens(): Promise<boolean>;
  // Load tokens, check if access_token exists
  // Check if expiry_date > now (with buffer)
}
```

**Security requirements:**
- Token file must have restrictive permissions (owner-only read/write).
- Token directory must be in `.gitignore`.
- Never log token values.

---

#### Step 3.2 — GoogleOAuthService

**File:** `src/auth/googleOAuthService.ts`

```typescript
class GoogleOAuthService {
  private oauth2Client: OAuth2Client;
  private tokenStore: TokenStore;

  constructor(config: ConfigService, tokenStore: TokenStore);

  // Initialize OAuth2 client from config
  async initialize(): Promise<void>;

  // Generate authorization URL for user consent
  getAuthorizationUrl(): string;
  // Include scopes for both Gmail and Docs
  // Use access_type: 'offline' for refresh token
  // Use prompt: 'consent' on first auth

  // Handle OAuth callback — exchange code for tokens
  async handleCallback(authorizationCode: string): Promise<void>;
  // Exchange code for tokens via oauth2Client
  // Save tokens via tokenStore
  // Validate received scopes

  // Get an authenticated client (auto-refresh if needed)
  async getAuthenticatedClient(): Promise<OAuth2Client>;
  // Load tokens from store
  // If no tokens → throw AuthenticationError
  // If expired → refresh and save new tokens
  // Set credentials on oauth2Client
  // Return ready-to-use client

  // Force token refresh
  async refreshToken(): Promise<void>;
  // Load current tokens
  // Use refresh_token to get new access_token
  // Save updated tokens
  // If refresh fails → throw AuthenticationError

  // Revoke access
  async revokeAccess(): Promise<void>;
  // Revoke token via Google API
  // Delete tokens from store
}
```

**Error handling for auth:**

| Scenario                    | Error                                | Recovery                     |
| --------------------------- | ------------------------------------ | ---------------------------- |
| No tokens stored            | `AuthenticationError` (AUTH_REQUIRED)| User must authenticate       |
| Access token expired        | Auto-refresh via refresh token       | Transparent to caller        |
| Refresh token expired/invalid| `AuthenticationError` (REFRESH_FAILED)| User must re-authenticate  |
| Invalid client credentials  | `ConfigurationError`                 | Fix config and restart       |
| Insufficient scopes         | `AuthorizationError`                 | Re-authenticate with scopes  |

---

#### Step 3.3 — Authentication CLI Helper (Optional)

**File:** `src/auth/authSetup.ts`

Create a simple CLI script to guide first-time authentication:

```
1. Start a temporary local HTTP server on GOOGLE_REDIRECT_URI port
2. Open browser to authorization URL
3. User grants consent → Google redirects with auth code
4. Exchange code for tokens
5. Save tokens via TokenStore
6. Print success message
7. Shut down temporary server
```

This can be invoked as:

```bash
npm run auth
```

Add to `package.json` scripts:

```json
"auth": "tsx src/auth/authSetup.ts"
```

---

### Deliverables

- [ ] `src/auth/tokenStore.ts` — TokenStore interface + GoogleTokens type
- [ ] `src/auth/localTokenStore.ts` — File-based token storage
- [ ] `src/auth/googleOAuthService.ts` — OAuth flow management
- [ ] `src/auth/authSetup.ts` — CLI authentication helper

### Verification

| Test                                  | Method                            |
| ------------------------------------- | --------------------------------- |
| Token store saves and loads correctly | Unit test with temp directory     |
| Token store handles missing file      | Unit test (returns null)          |
| OAuth service initializes correctly   | Unit test with mock config        |
| Auth URL contains correct scopes      | Unit test                         |
| Token refresh is triggered when expired | Unit test with mock tokens     |
| Auth errors are handled correctly     | Unit test for each error scenario |
| `npm run auth` completes successfully | Manual test with test Google project |

### Unit Tests for Phase 3

**File:** `tests/unit/auth/localTokenStore.test.ts`

| Test Case                             | Expected Result         |
| ------------------------------------- | ----------------------- |
| Save tokens creates file              | File exists with content |
| Load tokens reads correctly           | Returns saved tokens    |
| Load tokens returns null if no file   | Returns `null`          |
| Delete tokens removes file            | File no longer exists   |
| hasValidTokens returns true for fresh | `true`                  |
| hasValidTokens returns false for expired | `false`               |

**File:** `tests/unit/auth/googleOAuthService.test.ts`

| Test Case                             | Expected Result           |
| ------------------------------------- | ------------------------- |
| Auth URL includes required scopes     | URL contains scope params |
| Auth URL uses offline access type     | URL contains `access_type=offline` |
| handleCallback saves tokens           | TokenStore.save called    |
| getAuthenticatedClient with valid tokens | Returns client          |
| getAuthenticatedClient with no tokens | Throws `AuthenticationError` |
| getAuthenticatedClient refreshes expired | Refresh + save called  |
| refreshToken with invalid refresh token | Throws `AuthenticationError` |

---

## 7. Phase 4 — Gmail Integration

### Objective

Implement the Gmail service and both Gmail MCP tools: `gmail_create_draft` and `gmail_send_email`.

### Pre-Conditions

- Phase 2 complete (validation, models, errors)
- Phase 3 complete (authentication)

### Steps

---

#### Step 4.1 — MIME Message Builder

**File:** `src/services/mimeBuilder.ts`

```typescript
class MimeBuilder {
  static buildMimeMessage(params: DraftEmailParams): string;
  // Construct RFC 2822 MIME message:
  // - Set From (authenticated user)
  // - Set To (join with commas)
  // - Set CC if provided
  // - Set BCC if provided
  // - Set Subject
  // - Set Content-Type: text/plain or text/html based on isHtml
  // - Set body
  // Return raw MIME string

  static encodeForGmailApi(mimeMessage: string): string;
  // Base64url encode the MIME string
  // Gmail API requires web-safe base64 encoding
}
```

---

#### Step 4.2 — GmailService

**File:** `src/services/gmailService.ts`

```typescript
class GmailService {
  constructor(
    private authService: GoogleOAuthService,
    private emailValidator: typeof EmailValidator,
    private logger: Logger
  );

  async createDraft(params: DraftEmailParams): Promise<DraftResult> {
    // 1. Validate all inputs via emailValidator
    // 2. Get authenticated client from authService
    // 3. Create gmail client: google.gmail({ version: 'v1', auth: client })
    // 4. Build MIME message via MimeBuilder
    // 5. Base64url encode the message
    // 6. Call gmail.users.drafts.create({
    //      userId: 'me',
    //      requestBody: { message: { raw: encodedMessage } }
    //    })
    // 7. Extract draftId and messageId from response
    // 8. Log success (without email content)
    // 9. Return DraftResult
    //
    // Error handling:
    // - Validation failures → throw ValidationError
    // - Auth failures → throw AuthenticationError
    // - Gmail API failures → map to GmailError via ErrorHandler
  }

  async sendEmail(params: SendEmailParams): Promise<SendResult> {
    // 1. Validate all inputs via emailValidator
    // 2. Get authenticated client
    // 3. Build MIME message
    // 4. Base64url encode
    // 5. Call gmail.users.messages.send({
    //      userId: 'me',
    //      requestBody: { raw: encodedMessage }
    //    })
    // 6. Extract messageId
    // 7. Log success (without email content)
    // 8. Return SendResult
    //
    // CRITICAL: NO automatic retry on failure (duplicate-send risk)
    // Error handling same as createDraft
  }
}
```

---

#### Step 4.3 — Gmail Create Draft Tool

**File:** `src/tools/gmail/gmailCreateDraftTool.ts`

```typescript
// MCP Tool Definition
const gmailCreateDraftTool = {
  name: 'gmail_create_draft',
  description: `Creates a Gmail draft without sending it.
Use this tool to compose an email draft that can be reviewed before sending.
This operation does NOT send the email — it only saves it as a draft.
The draft can later be found in the user's Gmail Drafts folder.`,
  inputSchema: {
    type: 'object',
    properties: {
      to:      { type: 'array', items: { type: 'string' }, description: 'Recipient email addresses' },
      subject: { type: 'string', description: 'Email subject line' },
      body:    { type: 'string', description: 'Email body content' },
      cc:      { type: 'array', items: { type: 'string' }, description: 'CC recipients (optional)' },
      bcc:     { type: 'array', items: { type: 'string' }, description: 'BCC recipients (optional)' },
      isHtml:  { type: 'boolean', description: 'Whether body is HTML (default: false)' },
    },
    required: ['to', 'subject', 'body'],
  },

  handler: async (args) => {
    // 1. Parse and validate input via Zod schema
    // 2. Call gmailService.createDraft(validatedArgs)
    // 3. Return structured MCP response
    // 4. Catch errors → return MCPErrorResponse via errorHandler
  }
};
```

---

#### Step 4.4 — Gmail Send Email Tool

**File:** `src/tools/gmail/gmailSendEmailTool.ts`

```typescript
const gmailSendEmailTool = {
  name: 'gmail_send_email',
  description: `Sends an email immediately using the authenticated Gmail account.
⚠️ WARNING: This operation SENDS a real email and cannot be undone.
Only invoke this tool when you have high confidence the user wants the email sent.
If unsure, use gmail_create_draft instead to save a draft for review.
The email will appear in the recipient's inbox immediately after sending.`,
  inputSchema: {
    // Same schema as gmail_create_draft
  },

  handler: async (args) => {
    // 1. Parse and validate input
    // 2. Call gmailService.sendEmail(validatedArgs)
    // 3. Return structured MCP response
    // 4. Catch errors → MCPErrorResponse
  }
};
```

> **⚠ Safety:** The tool description must explicitly warn about the side effect. The description is the primary mechanism for an AI agent to understand the risk.

---

### Deliverables

- [ ] `src/services/mimeBuilder.ts` — MIME message construction + encoding
- [ ] `src/services/gmailService.ts` — Gmail business logic
- [ ] `src/tools/gmail/gmailCreateDraftTool.ts` — MCP tool definition + handler
- [ ] `src/tools/gmail/gmailSendEmailTool.ts` — MCP tool definition + handler

### Unit Tests for Phase 4

**File:** `tests/unit/services/mimeBuilder.test.ts`

| Test Case                                 | Expected Result                         |
| ----------------------------------------- | --------------------------------------- |
| Plain text message with single recipient  | Valid MIME with `text/plain`             |
| HTML message                              | Valid MIME with `text/html`              |
| Multiple recipients                       | Comma-separated To header               |
| CC and BCC included                       | Correct MIME headers                    |
| Special characters in subject             | Properly encoded                        |
| Base64url encoding                        | URL-safe encoding (no `+`, `/`, `=`)    |

**File:** `tests/unit/services/gmailService.test.ts`

| Test Case                                 | Expected Result                         |
| ----------------------------------------- | --------------------------------------- |
| createDraft with valid input              | Returns `DraftResult` with IDs          |
| createDraft with invalid email            | Throws `ValidationError`               |
| createDraft with auth failure             | Throws `AuthenticationError`            |
| createDraft with Gmail API error          | Throws `GmailError`                     |
| sendEmail with valid input                | Returns `SendResult` with messageId     |
| sendEmail with missing subject            | Throws `ValidationError`               |
| sendEmail does NOT retry on failure       | Single API call only                    |
| createDraft does NOT send email           | API called is `drafts.create`, not `messages.send` |

**Mock strategy:**
- Mock `google.gmail()` client.
- Mock `GoogleOAuthService.getAuthenticatedClient()`.
- Verify correct API methods are called with expected payloads.

---

## 8. Phase 5 — Google Docs Integration

### Objective

Implement the Google Docs formatting service, Docs service, and the `google_docs_append_content` MCP tool.

### Pre-Conditions

- Phase 2 complete (validation, models, errors)
- Phase 3 complete (authentication)
- Can run in parallel with Phase 4

### Steps

---

#### Step 5.1 — Google Docs Formatting Service

**File:** `src/services/googleDocsFormattingService.ts`

This is the most complex component. It converts structured `ContentBlock[]` into Google Docs API `batchUpdate` requests.

```typescript
class GoogleDocsFormattingService {

  // Main conversion method
  convertToRequests(
    content: ContentBlock[],
    startIndex: number
  ): docs_v1.Schema$Request[] {
    const requests: docs_v1.Schema$Request[] = [];
    let currentIndex = startIndex;

    for (const block of content) {
      switch (block.type) {
        case 'heading':
          requests.push(...this.createHeadingRequests(block, currentIndex));
          currentIndex += block.text.length + 1; // +1 for newline
          break;
        case 'paragraph':
          requests.push(...this.createParagraphRequests(block, currentIndex));
          currentIndex += block.text.length + 1;
          break;
        case 'bulletList':
          requests.push(...this.createBulletListRequests(block, currentIndex));
          currentIndex += this.calculateListLength(block.items);
          break;
        case 'numberedList':
          requests.push(...this.createNumberedListRequests(block, currentIndex));
          currentIndex += this.calculateListLength(block.items);
          break;
      }
    }
    return requests;
  }

  // Per-block request generators
  private createHeadingRequests(block: HeadingBlock, index: number): Request[];
  // 1. InsertTextRequest: insert text + newline at index
  // 2. UpdateParagraphStyleRequest: set namedStyleType to HEADING_1..HEADING_6

  private createParagraphRequests(block: ParagraphBlock, index: number): Request[];
  // 1. InsertTextRequest: insert text + newline at index
  // 2. UpdateParagraphStyleRequest: set alignment if specified
  // 3. UpdateTextStyleRequest: set bold/italic/underline/fontSize if specified

  private createBulletListRequests(block: BulletListBlock, index: number): Request[];
  // For each item:
  //   1. InsertTextRequest: insert item text + newline
  // Then:
  //   2. CreateParagraphBulletsRequest for the range of all items

  private createNumberedListRequests(block: NumberedListBlock, index: number): Request[];
  // Same as bullet list but with NUMBERED bullet preset

  // Utility
  private calculateListLength(items: string[]): number;
  // Sum of (item.length + 1) for each item (newline per item)

  static calculateEndOfDocumentIndex(document: docs_v1.Schema$Document): number;
  // Parse document.body.content to find the endIndex of the last segment
  // Subtract 1 because Google Docs endIndex is exclusive and includes
  // the trailing newline that cannot be written before
}
```

**Critical implementation details:**

1. **Index management:** Google Docs uses 1-based segment indexes. The body starts at index 1. Each character occupies one index. Newlines count as one index. When building batch requests, each insertion shifts all subsequent indexes by the length of inserted text.

2. **Insertion order:** Requests must be ordered carefully. Text must be inserted before styles can be applied to it. The Google Docs API processes `batchUpdate` requests sequentially.

3. **Request ordering pattern for each block:**
   ```
   InsertTextRequest           (insert the content)
        ↓
   UpdateParagraphStyleRequest (apply paragraph formatting)
        ↓
   UpdateTextStyleRequest      (apply character formatting)
        ↓
   CreateParagraphBulletsRequest (if applicable)
   ```

---

#### Step 5.2 — GoogleDocsService

**File:** `src/services/googleDocsService.ts`

```typescript
class GoogleDocsService {
  constructor(
    private authService: GoogleOAuthService,
    private formattingService: GoogleDocsFormattingService,
    private documentValidator: typeof DocumentValidator,
    private logger: Logger
  );

  async appendContent(params: AppendContentParams): Promise<AppendResult> {
    // 1. Validate documentId and content via documentValidator
    //
    // 2. Get authenticated client
    //
    // 3. Create docs client: google.docs({ version: 'v1', auth: client })
    //
    // 4. Retrieve current document:
    //    const doc = await docs.documents.get({ documentId: params.documentId });
    //
    // 5. Calculate insertion index:
    //    const endIndex = GoogleDocsFormattingService.calculateEndOfDocumentIndex(doc.data);
    //
    // 6. Convert content to batch requests:
    //    const requests = this.formattingService.convertToRequests(params.content, endIndex);
    //
    // 7. Execute batch update:
    //    await docs.documents.batchUpdate({
    //      documentId: params.documentId,
    //      requestBody: { requests }
    //    });
    //
    // 8. Log success (without document content)
    //
    // 9. Return AppendResult
    //
    // Error handling:
    // - documentId not found → DOCUMENT_NOT_FOUND
    // - Permission denied → INSUFFICIENT_PERMISSIONS
    // - API error → GOOGLE_DOCS_API_ERROR
  }
}
```

---

#### Step 5.3 — Google Docs Append Content Tool

**File:** `src/tools/google-docs/googleDocsAppendContentTool.ts`

```typescript
const googleDocsAppendContentTool = {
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
  },

  handler: async (args) => {
    // 1. Parse and validate input via Zod schema
    // 2. Call googleDocsService.appendContent(validatedArgs)
    // 3. Return structured MCP response
    // 4. Catch errors → MCPErrorResponse
  }
};
```

---

### Deliverables

- [ ] `src/services/googleDocsFormattingService.ts` — Content → API request conversion
- [ ] `src/services/googleDocsService.ts` — Docs business logic
- [ ] `src/tools/google-docs/googleDocsAppendContentTool.ts` — MCP tool definition + handler

### Unit Tests for Phase 5

**File:** `tests/unit/services/googleDocsFormattingService.test.ts`

| Test Case                                    | Expected Result                                     |
| -------------------------------------------- | --------------------------------------------------- |
| Single heading block                         | InsertText + UpdateParagraphStyle (HEADING_N)        |
| Heading level 1–6 maps correctly             | Correct `namedStyleType` per level                  |
| Paragraph with no styles                     | InsertText only                                     |
| Paragraph with bold + italic                 | InsertText + UpdateTextStyle with bold/italic        |
| Paragraph with alignment                     | InsertText + UpdateParagraphStyle with alignment     |
| Bullet list with 3 items                     | 3x InsertText + CreateParagraphBullets              |
| Numbered list with 2 items                   | 2x InsertText + CreateParagraphBullets (NUMBERED)   |
| Mixed content (heading + paragraph + list)   | Correct combined requests with proper indexes        |
| Index calculation after multiple insertions  | Indexes shift correctly per inserted text length    |
| Empty text in paragraph                      | Handled correctly (or validation rejects)           |
| calculateEndOfDocumentIndex                  | Returns correct index from sample document structure |

**File:** `tests/unit/services/googleDocsService.test.ts`

| Test Case                                    | Expected Result                                     |
| -------------------------------------------- | --------------------------------------------------- |
| Append to valid document                     | `AppendResult` with documentId                      |
| Invalid document ID format                   | Throws `ValidationError`                            |
| Document not found (404)                     | Throws `GoogleDocsError` (DOCUMENT_NOT_FOUND)       |
| Permission denied (403)                      | Throws `AuthorizationError`                         |
| Auth failure                                 | Throws `AuthenticationError`                        |
| Existing content is preserved                | Verify insertion index is at end-of-document        |
| Multiple content blocks appended in order    | Requests ordered correctly                          |
| Empty content array                          | Throws `ValidationError`                            |

**Mock strategy:**
- Mock `google.docs()` client.
- Mock `documents.get()` to return a sample document structure.
- Mock `documents.batchUpdate()` to capture requests and verify structure.
- Mock `GoogleOAuthService.getAuthenticatedClient()`.

---

## 9. Phase 6 — MCP Server Assembly & Integration

### Objective

Create the MCP server core, register all tools, wire up dependency injection, and verify end-to-end tool discovery and invocation.

### Pre-Conditions

- Phases 4 and 5 complete (all tools implemented)

### Steps

---

#### Step 6.1 — MCP Server Core

**File:** `src/server/mcpServer.ts`

```typescript
class MCPServerApp {
  private server: Server;  // from @modelcontextprotocol/sdk
  private config: ConfigService;
  private authService: GoogleOAuthService;
  private gmailService: GmailService;
  private googleDocsService: GoogleDocsService;

  constructor() {
    // 1. Load and validate configuration
    this.config = new ConfigService();
    this.config.validate();

    // 2. Initialize auth
    const tokenStore = new LocalTokenStore(this.config.get('TOKEN_STORE_LOCATION'));
    this.authService = new GoogleOAuthService(this.config, tokenStore);

    // 3. Initialize services (dependency injection)
    this.gmailService = new GmailService(this.authService, EmailValidator, logger);
    const formattingService = new GoogleDocsFormattingService();
    this.googleDocsService = new GoogleDocsService(
      this.authService, formattingService, DocumentValidator, logger
    );

    // 4. Create MCP server
    this.server = new Server(
      { name: this.config.get('MCP_SERVER_NAME'), version: this.config.get('MCP_SERVER_VERSION') },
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
          return gmailCreateDraftTool.handler(request.params.arguments, this.gmailService);
        case 'gmail_send_email':
          return gmailSendEmailTool.handler(request.params.arguments, this.gmailService);
        case 'google_docs_append_content':
          return googleDocsAppendContentTool.handler(request.params.arguments, this.googleDocsService);
        default:
          throw new MCPError(`Unknown tool: ${request.params.name}`);
      }
    });
  }

  async start(): Promise<void> {
    this.registerTools();

    const transport = this.config.get('MCP_TRANSPORT');
    if (transport === 'stdio') {
      const stdioTransport = new StdioServerTransport();
      await this.server.connect(stdioTransport);
    } else if (transport === 'http') {
      // HTTP transport setup (if supported by SDK)
    }

    logger.info('MCP server started', {
      name: this.config.get('MCP_SERVER_NAME'),
      transport,
      tools: ['gmail_create_draft', 'gmail_send_email', 'google_docs_append_content']
    });
  }

  async shutdown(): Promise<void> {
    await this.server.close();
    logger.info('MCP server shut down');
  }
}
```

---

#### Step 6.2 — Application Entry Point

**File:** `src/index.ts`

```typescript
import { MCPServerApp } from './server/mcpServer.js';

async function main() {
  try {
    const app = new MCPServerApp();
    await app.start();

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      await app.shutdown();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      await app.shutdown();
      process.exit(0);
    });
  } catch (error) {
    console.error('Failed to start MCP server:', error);
    process.exit(1);
  }
}

main();
```

---

#### Step 6.3 — Wire Up Dependency Injection

**Dependency wiring diagram:**

```
ConfigService
    │
    ├──► LocalTokenStore
    │         │
    ├──► GoogleOAuthService ◄── TokenStore
    │         │
    │    ┌────┴────┐
    │    │         │
    ▼    ▼         ▼
GmailService   GoogleDocsService
    │              │
    │         GoogleDocsFormattingService
    │              │
    ▼              ▼
GmailCreateDraftTool    GoogleDocsAppendContentTool
GmailSendEmailTool
    │              │
    └──────┬───────┘
           ▼
      MCPServerApp
```

All dependencies flow downward. No circular dependencies. Each component receives its dependencies through its constructor.

---

#### Step 6.4 — Verify Tool Discovery

After starting the server, verify:

| Check                                       | Expected                                        |
| ------------------------------------------- | ----------------------------------------------- |
| Server starts without errors                | Clean startup log                               |
| `tools/list` returns 3 tools                | All tool names present                          |
| Each tool has a name                        | Correct naming convention                       |
| Each tool has a description                 | Human-readable, agent-friendly                  |
| Each tool has a valid input schema          | JSON Schema with required/optional fields       |
| Invalid tool name returns error             | Clear "unknown tool" error                      |

---

### Deliverables

- [ ] `src/server/mcpServer.ts` — MCP server with tool registration and DI
- [ ] `src/index.ts` — Application entry point with graceful shutdown
- [ ] All tools wired and discoverable

### Verification

```bash
# Build the project
npm run build

# Start the server
npm run dev

# Test with MCP Inspector (if available)
npx @modelcontextprotocol/inspector

# Or test manually via stdio
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | npm run dev
```

### MCP Tool Tests for Phase 6

**File:** `tests/mcp/tools/gmailTools.test.ts`

| Test Case                                    | Expected Result                                |
| -------------------------------------------- | ---------------------------------------------- |
| List tools returns gmail_create_draft        | Tool present with correct schema               |
| List tools returns gmail_send_email          | Tool present with correct schema               |
| Call gmail_create_draft with valid input      | Success response with draftId                  |
| Call gmail_create_draft with invalid email    | Error response with INVALID_EMAIL_ADDRESS      |
| Call gmail_create_draft with missing subject  | Error response with MISSING_REQUIRED_FIELD     |
| Call gmail_send_email with valid input        | Success response with messageId                |
| Call gmail_send_email with empty `to`         | Error response with MISSING_REQUIRED_FIELD     |
| Call unknown tool name                       | Error response                                 |

**File:** `tests/mcp/tools/googleDocsTools.test.ts`

| Test Case                                    | Expected Result                                |
| -------------------------------------------- | ---------------------------------------------- |
| List tools returns google_docs_append_content | Tool present with correct schema              |
| Call with valid heading content              | Success response with documentId               |
| Call with valid mixed content                | Success response                               |
| Call with empty documentId                   | Error response with INVALID_DOCUMENT_ID        |
| Call with empty content array                | Error response with INVALID_CONTENT_STRUCTURE  |
| Call with unknown content type               | Error response with UNSUPPORTED_FORMATTING     |
| Call with invalid heading level              | Error response                                 |

---

## 10. Phase 7 — Testing & Quality Assurance

### Objective

Run the full test suite, achieve sufficient coverage, fix all lint and type errors, and verify the build succeeds.

### Pre-Conditions

- Phase 6 complete (all tools registered and wired)

### Steps

---

#### Step 7.1 — Run All Unit Tests

```bash
npm run test
```

**Expected test file inventory:**

```
tests/
├── unit/
│   ├── config/
│   │   └── config.test.ts
│   ├── validation/
│   │   ├── emailValidator.test.ts
│   │   └── documentValidator.test.ts
│   ├── auth/
│   │   ├── localTokenStore.test.ts
│   │   └── googleOAuthService.test.ts
│   ├── services/
│   │   ├── mimeBuilder.test.ts
│   │   ├── gmailService.test.ts
│   │   ├── googleDocsService.test.ts
│   │   └── googleDocsFormattingService.test.ts
│   └── errors/
│       └── errorHandler.test.ts
├── mcp/
│   └── tools/
│       ├── gmailTools.test.ts
│       └── googleDocsTools.test.ts
└── integration/
    ├── gmail/
    │   └── gmail.integration.test.ts
    └── docs/
        └── docs.integration.test.ts
```

---

#### Step 7.2 — Run Lint

```bash
npm run lint
```

Fix all lint errors. Common issues to check:
- Unused imports
- Missing return types
- `any` type usage (minimize)
- Consistent naming conventions

---

#### Step 7.3 — Run Type Checking

```bash
npm run typecheck
```

Fix all type errors. Ensure:
- No implicit `any` types
- All function signatures are fully typed
- All model interfaces are used correctly
- Zod schemas match TypeScript types

---

#### Step 7.4 — Run Build

```bash
npm run build
```

Ensure:
- Build completes without errors
- `dist/` directory is created
- Output is runnable: `node dist/index.js`

---

#### Step 7.5 — Integration Tests (If Configured)

```bash
npm run test:integration
```

> **Note:** Integration tests require a test Google Cloud project with:
> - Gmail API enabled
> - Google Docs API enabled
> - OAuth credentials configured
> - A test document for Docs operations

Integration tests should be:
- Separated from unit tests
- Skipped by default in CI unless credentials are present
- Using a dedicated test Google account (not production)

**Integration test scenarios:**

| Test                                        | Pre-Condition                    | Verification                     |
| ------------------------------------------- | -------------------------------- | -------------------------------- |
| Create a Gmail draft                        | Valid OAuth tokens               | Draft appears in Gmail           |
| Send a test email                           | Valid OAuth tokens               | Email received at test address   |
| Append heading to test doc                  | Test document exists             | Heading visible in document      |
| Append paragraph with formatting            | Test document exists             | Styled text visible              |
| Append bullet list                          | Test document exists             | Bullets visible in document      |
| Append to non-existent document             | Invalid document ID              | Error returned (not crash)       |
| Operate with expired tokens                 | Intentionally expire token       | Auto-refresh + operation succeeds |

---

#### Step 7.6 — Security Review Checklist

| Check                                                      | Status |
| ---------------------------------------------------------- | ------ |
| No hard-coded credentials in source code                   | [ ]    |
| `grep -r "GOOGLE_CLIENT_SECRET" src/` returns no values    | [ ]    |
| Token files are in `.gitignore`                            | [ ]    |
| Logger redaction is working (test with debug logging)      | [ ]    |
| Error responses don't contain tokens or secrets            | [ ]    |
| Error responses don't contain stack traces                 | [ ]    |
| OAuth scopes are minimal (gmail.compose, documents)        | [ ]    |
| Token file permissions are restrictive                     | [ ]    |

---

### Deliverables

- [ ] All unit tests pass
- [ ] All MCP tool tests pass
- [ ] Lint produces zero errors
- [ ] Type check produces zero errors
- [ ] Build succeeds
- [ ] Integration tests documented (and pass if configured)
- [ ] Security review completed

### Verification

```bash
npm run typecheck && npm run lint && npm run test && npm run build
# All four commands must succeed with zero errors
```

---

## 11. Phase 8 — Documentation & Deployment Readiness

### Objective

Create comprehensive documentation, Dockerfile, and ensure the project is ready for use by any MCP-compatible client.

### Pre-Conditions

- Phase 7 complete (all tests pass, build succeeds)

### Steps

---

#### Step 8.1 — README.md

**File:** `README.md`

Create a comprehensive README with these sections:

```markdown
# Google Workspace MCP Server

## Overview
## Architecture
## Prerequisites
  - Node.js 20+
  - Google Cloud project
  - Gmail API enabled
  - Google Docs API enabled
## Google Cloud Setup
  ### Create/Select a Google Cloud Project
  ### Enable Gmail API
  ### Enable Google Docs API
  ### Configure OAuth Consent Screen
  ### Create OAuth Credentials
  ### Download Credentials
## Installation
  ```bash
  npm install
  ```
## Configuration
  ### Environment Variables (table)
  ### .env Setup
## Authentication
  ```bash
  npm run auth
  ```
## Running the Server
  ### stdio mode
  ```bash
  npm run dev
  ```
  ### HTTP mode
  ```bash
  MCP_TRANSPORT=http npm run dev
  ```
## Connecting an MCP Client
  ### Example: Cursor / Antigravity configuration
  ### Example: Custom client
## Available Tools
  ### gmail_create_draft
    - Description
    - Parameters (table)
    - Example input
    - Example output
  ### gmail_send_email
    - Description + ⚠️ Warning
    - Parameters (table)
    - Example input
    - Example output
  ### google_docs_append_content
    - Description
    - Parameters (table)
    - Content block types (table)
    - Example input with mixed content
    - Example output
## Development
  ### Running tests
  ### Building
  ### Linting
## Docker
  ### Build
  ### Run
## Troubleshooting
  - Authentication issues
  - Missing scopes
  - Token refresh failures
  - Rate limiting
## Security Considerations
## License
```

---

#### Step 8.2 — Dockerfile

**File:** `Dockerfile`

```dockerfile
# Build stage
FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# Production stage
FROM node:20-slim
WORKDIR /app

# Security: non-root user
RUN groupadd -r mcpuser && useradd -r -g mcpuser mcpuser

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package*.json ./

# No secrets in the image
# All config via environment variables

USER mcpuser

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

**File:** `.dockerignore`

```
node_modules
dist
.env
tokens/
.git
docs/
tests/
*.md
```

---

#### Step 8.3 — MCP Client Configuration Examples

**For stdio-based clients (Cursor, Antigravity):**

```json
{
  "mcpServers": {
    "google-workspace": {
      "command": "node",
      "args": ["path/to/dist/index.js"],
      "env": {
        "GOOGLE_CLIENT_ID": "your-client-id",
        "GOOGLE_CLIENT_SECRET": "your-client-secret",
        "GOOGLE_REDIRECT_URI": "http://localhost:3000/oauth/callback"
      }
    }
  }
}
```

---

#### Step 8.4 — Final `.env.example` Review

Ensure `.env.example` includes all variables with clear comments.

---

#### Step 8.5 — Final Walkthrough

Perform a manual end-to-end test:

| Step | Action                                              | Expected Result                         |
| ---- | --------------------------------------------------- | --------------------------------------- |
| 1    | Clone project from scratch                          | —                                       |
| 2    | `npm install`                                       | Dependencies installed                  |
| 3    | Copy `.env.example` to `.env`, fill in values       | —                                       |
| 4    | `npm run auth`                                      | Browser opens, user grants consent      |
| 5    | `npm run dev`                                       | Server starts, logs tools registered    |
| 6    | Connect MCP client                                  | 3 tools discoverable                    |
| 7    | Call `gmail_create_draft`                            | Draft created in Gmail                  |
| 8    | Call `gmail_send_email`                              | Email sent successfully                 |
| 9    | Call `google_docs_append_content` with mixed content | Content appended with formatting        |
| 10   | Call with invalid input                             | Clean error response                    |
| 11   | `docker build -t mcp-gws .`                         | Image builds successfully               |
| 12   | `docker run --env-file .env mcp-gws`                | Container starts                        |

---

### Deliverables

- [ ] `README.md` — Comprehensive documentation
- [ ] `Dockerfile` — Multi-stage production build
- [ ] `.dockerignore` — Proper exclusions
- [ ] MCP client configuration examples
- [ ] Final `.env.example` reviewed
- [ ] End-to-end walkthrough completed

---

## 12. Dependency Graph Between Phases

```mermaid
graph TD
    P1["Phase 1: Setup"] --> P2["Phase 2: Foundation"]
    P2 --> P3["Phase 3: Auth"]
    P3 --> P4["Phase 4: Gmail"]
    P3 --> P5["Phase 5: Google Docs"]
    P4 --> P6["Phase 6: MCP Assembly"]
    P5 --> P6
    P6 --> P7["Phase 7: Testing & QA"]
    P7 --> P8["Phase 8: Docs & Deploy"]

    style P1 fill:#e1f5fe
    style P2 fill:#e8f5e9
    style P3 fill:#fff3e0
    style P4 fill:#fce4ec
    style P5 fill:#f3e5f5
    style P6 fill:#e0f2f1
    style P7 fill:#fff8e1
    style P8 fill:#efebe9
```

### Critical Path

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 6 → Phase 7 → Phase 8
                                   ↗
                     Phase 5 ─────┘
```

> Phases 4 and 5 can execute in parallel after Phase 3 completes.

---

## 13. Risk Register

| Risk                                          | Likelihood | Impact | Mitigation                                                        |
| --------------------------------------------- | ---------- | ------ | ----------------------------------------------------------------- |
| Google OAuth consent screen verification delays | Medium   | High   | Use "Testing" mode for development; only publish for production   |
| Google Docs index calculation bugs            | High       | High   | Extensive unit tests with real document structures; test edge cases |
| MCP SDK breaking changes                      | Low        | Medium | Pin SDK version; test against specific version                    |
| Token refresh race conditions                 | Low        | Medium | Serialize token operations; use file locking if needed            |
| Gmail duplicate send on network timeout       | Medium     | High   | Never retry send; document risk; future idempotency key           |
| Rate limiting during integration tests        | Medium     | Low    | Add delays between API calls; use exponential backoff             |
| Incorrect MIME encoding                       | Medium     | Medium | Test with various character sets; use battle-tested MIME libraries |
| Google Docs batch update ordering bugs        | High       | High   | Verify request order in tests; test with multi-block content      |

---

## 14. Acceptance Criteria Checklist

This checklist must be fully satisfied before the implementation is considered complete.

### MCP Server

- [ ] MCP server starts successfully
- [ ] MCP protocol is implemented using `@modelcontextprotocol/sdk`
- [ ] Tools are discoverable via `tools/list`
- [ ] Tool schemas are valid JSON Schema
- [ ] Tool descriptions are clear and agent-friendly
- [ ] Unknown tool names return a proper error

### Gmail

- [ ] Google OAuth works for Gmail scope
- [ ] `gmail_create_draft` creates a draft in Gmail
- [ ] Creating a draft does NOT send an email
- [ ] `gmail_send_email` sends an email
- [ ] Invalid recipient addresses are rejected before API call
- [ ] Missing required fields are rejected
- [ ] Gmail API failures return clean error responses
- [ ] Authentication failures are handled
- [ ] Email content is not logged

### Google Docs

- [ ] Google OAuth works for Docs scope
- [ ] `google_docs_append_content` accepts a valid document ID
- [ ] Content is appended (not replacing existing content)
- [ ] Headings are supported (levels 1–6)
- [ ] Paragraphs are supported
- [ ] Bold, italic, underline text styles are supported
- [ ] Font size is supported
- [ ] Paragraph alignment is supported
- [ ] Bullet lists are supported
- [ ] Numbered lists are supported
- [ ] Invalid document IDs return a clean error
- [ ] Document not found returns a clean error

### Security

- [ ] No credentials are hard-coded in source
- [ ] Secrets are not logged
- [ ] Tokens are securely stored (file-based with restricted permissions)
- [ ] Least-privilege scopes are used
- [ ] Error responses do not contain tokens or secrets
- [ ] Error responses do not contain stack traces

### Quality

- [ ] Unit tests exist and pass
- [ ] MCP tool tests exist and pass
- [ ] Integration tests are documented
- [ ] README is complete with all sections
- [ ] `.env.example` exists with all variables
- [ ] Dockerfile exists and builds
- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm run build` succeeds
- [ ] Application is configurable without source-code changes

---

## Summary of All Files to Create

| Phase | File Path                                                    | Purpose                              |
| ----- | ------------------------------------------------------------ | ------------------------------------ |
| 1     | `package.json`                                               | Project manifest                     |
| 1     | `tsconfig.json`                                              | TypeScript configuration             |
| 1     | `.gitignore`                                                 | Git ignore rules                     |
| 2     | `src/config/config.ts`                                       | Configuration service                |
| 2     | `src/config/config.schema.ts`                                | Zod config schema                    |
| 2     | `src/config/logger.ts`                                       | Structured logging                   |
| 2     | `src/errors/errors.ts`                                       | Error class hierarchy                |
| 2     | `src/errors/errorHandler.ts`                                 | Error → MCP response mapping         |
| 2     | `src/validation/emailValidator.ts`                           | Email input validation               |
| 2     | `src/validation/documentValidator.ts`                        | Document input validation            |
| 2     | `src/models/gmail.models.ts`                                 | Gmail types + Zod schemas            |
| 2     | `src/models/docs.models.ts`                                  | Docs types + Zod schemas             |
| 2     | `src/models/common.models.ts`                                | Shared response types                |
| 2     | `.env.example`                                               | Environment template                 |
| 3     | `src/auth/tokenStore.ts`                                     | TokenStore interface                 |
| 3     | `src/auth/localTokenStore.ts`                                | File-based token storage             |
| 3     | `src/auth/googleOAuthService.ts`                             | OAuth 2.0 flow                       |
| 3     | `src/auth/authSetup.ts`                                      | CLI auth helper                      |
| 4     | `src/services/mimeBuilder.ts`                                | MIME message construction            |
| 4     | `src/services/gmailService.ts`                               | Gmail business logic                 |
| 4     | `src/tools/gmail/gmailCreateDraftTool.ts`                    | MCP tool: create draft               |
| 4     | `src/tools/gmail/gmailSendEmailTool.ts`                      | MCP tool: send email                 |
| 5     | `src/services/googleDocsFormattingService.ts`                | Content → Docs API conversion        |
| 5     | `src/services/googleDocsService.ts`                          | Docs business logic                  |
| 5     | `src/tools/google-docs/googleDocsAppendContentTool.ts`       | MCP tool: append content             |
| 6     | `src/server/mcpServer.ts`                                    | MCP server core + DI wiring          |
| 6     | `src/index.ts`                                               | Application entry point              |
| 7     | `tests/unit/validation/emailValidator.test.ts`               | Email validator tests                |
| 7     | `tests/unit/validation/documentValidator.test.ts`            | Document validator tests             |
| 7     | `tests/unit/config/config.test.ts`                           | Config service tests                 |
| 7     | `tests/unit/auth/localTokenStore.test.ts`                    | Token store tests                    |
| 7     | `tests/unit/auth/googleOAuthService.test.ts`                 | OAuth service tests                  |
| 7     | `tests/unit/services/mimeBuilder.test.ts`                    | MIME builder tests                   |
| 7     | `tests/unit/services/gmailService.test.ts`                   | Gmail service tests                  |
| 7     | `tests/unit/services/googleDocsService.test.ts`              | Docs service tests                   |
| 7     | `tests/unit/services/googleDocsFormattingService.test.ts`    | Formatting service tests             |
| 7     | `tests/unit/errors/errorHandler.test.ts`                     | Error handler tests                  |
| 7     | `tests/mcp/tools/gmailTools.test.ts`                         | Gmail MCP tool tests                 |
| 7     | `tests/mcp/tools/googleDocsTools.test.ts`                    | Docs MCP tool tests                  |
| 8     | `README.md`                                                  | Project documentation                |
| 8     | `Dockerfile`                                                 | Container build                      |
| 8     | `.dockerignore`                                              | Docker exclusions                    |


---

## Enhancements

### 2026-12-01 — Gmail attachments

- `gmail_send_email` and `gmail_create_draft` accept an optional `attachments` array of `{ filename, mimeType, contentBase64 }`.
- `src/models/gmail.models.ts`: `AttachmentSchema` with validation (max 10 files, 15 MB total decoded, safe filenames, valid MIME type and base64).
- `src/services/mimeBuilder.ts`: builds `multipart/mixed` (body + file parts) when attachments are present; unchanged single-part output otherwise.
- Tests: `tests/unit/services/mimeBuilder.test.ts`.
- No change to Gmail OAuth scopes, tokens or Railway variables.

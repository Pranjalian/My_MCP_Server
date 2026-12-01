# Architecture — Generic Gmail & Google Docs MCP Server

> **Version:** 1.0  
> **Status:** Draft  
> **Derived from:** [problemStatement.md](file:///d:/GenAI/Practice/Pranju/My_MCP_server/docs/problemStatement.md)

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture Principles](#2-architecture-principles)
3. [High-Level Architecture](#3-high-level-architecture)
4. [Layered Architecture](#4-layered-architecture)
5. [Component Design](#5-component-design)
   - 5.1 [MCP Server Core](#51-mcp-server-core)
   - 5.2 [Tool Registration Layer](#52-tool-registration-layer)
   - 5.3 [Validation Layer](#53-validation-layer)
   - 5.4 [Service Layer](#54-service-layer)
   - 5.5 [Authentication Layer](#55-authentication-layer)
   - 5.6 [Configuration Layer](#56-configuration-layer)
   - 5.7 [Error Handling Layer](#57-error-handling-layer)
6. [MCP Tools Specification](#6-mcp-tools-specification)
7. [Data Flow Diagrams](#7-data-flow-diagrams)
8. [Data Models](#8-data-models)
9. [Authentication & Security Architecture](#9-authentication--security-architecture)
10. [Transport Architecture](#10-transport-architecture)
11. [Error Taxonomy](#11-error-taxonomy)
12. [Logging & Observability](#12-logging--observability)
13. [Concurrency & Rate Limiting](#13-concurrency--rate-limiting)
14. [Configuration Management](#14-configuration-management)
15. [Project Structure](#15-project-structure)
16. [Testing Architecture](#16-testing-architecture)
17. [Deployment Architecture](#17-deployment-architecture)
18. [Extensibility Strategy](#18-extensibility-strategy)
19. [Technology Recommendations](#19-technology-recommendations)
20. [Implementation Phases](#20-implementation-phases)

---

## 1. System Overview

This system is a **generic, reusable Model Context Protocol (MCP) server** that acts as an integration layer between AI agents and Google Workspace services. It exposes well-defined MCP tools that any MCP-compatible client can discover and invoke.

### Scope (v1)

| Capability        | Tools                                           |
| ----------------- | ----------------------------------------------- |
| **Gmail**         | `gmail_create_draft`, `gmail_send_email`         |
| **Google Docs**   | `google_docs_append_content`                     |

### Core Design Constraint

The MCP server is an **integration server**, not an AI agent. It:

- **Does NOT** decide what emails to write or whether to send them.
- **Does NOT** generate content using an LLM.
- **Does NOT** maintain conversational memory.
- **Does NOT** implement agent-specific workflows or business logic.

```
AI Agent  ──decides what to do──►  MCP Server  ──executes──►  Google Workspace
```

---

## 2. Architecture Principles

| Principle                    | Description                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| **MCP Compliance**           | Full adherence to the MCP protocol via the official SDK                                         |
| **Generic & Reusable**       | No agent-specific code; any MCP-compatible client can connect                                   |
| **Layered Separation**       | MCP protocol ↔ Tool definitions ↔ Business services ↔ Google API clients                       |
| **Dependency Injection**     | Tools depend on service interfaces, not concrete Google API clients                             |
| **Least Privilege**          | Request only the minimum Google API scopes required                                             |
| **Fail Fast**                | Validate all inputs before making external API calls; fail on missing config at startup          |
| **Security First**           | Never hard-code, log, or expose secrets/tokens                                                  |
| **Stateless Tool Layer**     | No conversational state in the MCP server; auth tokens managed separately                       |
| **Extensibility**            | New tools/services can be added without restructuring existing components                       |
| **Testability**              | All external dependencies are mockable via interfaces                                           |

---

## 3. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    AI Agent / MCP Client                        │
│  (Cursor, Antigravity, Custom Agent, IDE, Enterprise Agent)    │
└────────────────────────────┬────────────────────────────────────┘
                             │  MCP Protocol (stdio / HTTP)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                       MCP SERVER                                │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Tool Registration Layer                      │  │
│  │   gmail_create_draft │ gmail_send_email │ gdocs_append    │  │
│  └───────────────┬──────┴────────┬─────────┴────────┬────────┘  │
│                  │               │                   │           │
│  ┌───────────────▼───────────────▼───────────────────▼────────┐  │
│  │              Input Validation Layer                        │  │
│  │     EmailValidator  │  DocumentValidator  │  SchemaCheck   │  │
│  └───────────────┬──────┴────────┬───────────┴────────┬───────┘  │
│                  │               │                     │         │
│  ┌───────────────▼───────────────▼─────────────────────▼──────┐  │
│  │                    Service Layer                           │  │
│  │  GmailService  │  GoogleDocsService  │  FormattingService  │  │
│  └───────┬────────┴──────────┬──────────┴──────────┬──────────┘  │
│          │                   │                     │             │
│  ┌───────▼───────────────────▼─────────────────────▼──────────┐  │
│  │              Authentication Layer                          │  │
│  │              GoogleOAuthService                            │  │
│  │              TokenStore (abstracted)                       │  │
│  └───────┬───────────────────┬─────────────────────┬──────────┘  │
│          │                   │                     │             │
│  ┌───────▼───────────────────▼─────────────────────▼──────────┐  │
│  │              Configuration Layer                           │  │
│  │              Environment Variables / Profiles              │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │         Cross-Cutting: Error Handling │ Logging            │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────────────┬───────────────────────────────────┘
                              │  Google APIs (HTTPS)
                              ▼
              ┌───────────────────────────────┐
              │       Google Workspace        │
              │   Gmail API  │  Docs API      │
              │        Google OAuth 2.0       │
              └───────────────────────────────┘
```

---

## 4. Layered Architecture

The system follows a strict **4-tier layered architecture** with clear dependency direction (top → down only):

```
┌──────────────────────────────────────┐
│  Layer 1: MCP Protocol / Transport   │  ← stdio or streamable HTTP
├──────────────────────────────────────┤
│  Layer 2: Tool Definitions           │  ← schema, description, input/output
├──────────────────────────────────────┤
│  Layer 3: Application Services       │  ← business logic, formatting, validation
├──────────────────────────────────────┤
│  Layer 4: Google API Integration     │  ← Gmail API, Docs API, OAuth
└──────────────────────────────────────┘
```

### Layer Responsibilities

| Layer | Responsibility | Knows About |
|-------|---------------|-------------|
| **L1 — Transport** | MCP protocol handling, request routing, response serialization | MCP SDK, Tool Registry |
| **L2 — Tools** | Tool registration, schema definitions, input parsing, response formatting | Validators, Services |
| **L3 — Services** | Gmail operations, Docs operations, formatting conversion, validation logic | Auth, Google API clients |
| **L4 — Integration** | OAuth flow, token management, raw Google API calls | Google APIs only |

> **Rule:** No layer may skip a level. Tools must NOT call Google APIs directly.

---

## 5. Component Design

### 5.1 MCP Server Core

**Responsibility:** Initialize and start the MCP server, register tools, configure transport.

```
MCPServer
├── initialize()          → Load config, set up auth, register tools
├── registerTools()       → Discover and register all tool definitions
├── start()               → Begin listening on configured transport
└── shutdown()            → Graceful shutdown
```

- Uses the official MCP SDK for the chosen language.
- Transport is configurable via `MCP_TRANSPORT` environment variable (`stdio` | `http`).
- Metadata exposed: server name, version, capabilities.

---

### 5.2 Tool Registration Layer

Each tool is a self-contained module providing:

| Property          | Description                                                     |
| ----------------- | --------------------------------------------------------------- |
| **Name**          | Unique, provider-oriented identifier (e.g., `gmail_create_draft`) |
| **Description**   | AI-agent-friendly explanation of purpose, constraints, side effects |
| **Input Schema**  | Strongly typed JSON Schema with required/optional fields         |
| **Handler**       | Delegates to the service layer; never contains Google API logic  |
| **Response**      | Structured JSON with `success`, operation metadata, or error     |

#### Tool Naming Convention

```
{provider}_{action}_{resource}
```

| Current Tools                  | Future Examples                      |
| ------------------------------ | ------------------------------------ |
| `gmail_create_draft`           | `gmail_search_messages`              |
| `gmail_send_email`             | `gmail_get_message`                  |
| `google_docs_append_content`   | `google_docs_create_document`        |

---

### 5.3 Validation Layer

Validation runs **before** any Google API call is made.

#### Gmail Validation

```
EmailValidator
├── validateEmailAddresses(to, cc, bcc)   → RFC 5322 format check
├── validateSubject(subject)              → Presence and length check
├── validateBody(body)                    → Non-empty check
└── validateContentType(isHtml)           → Boolean type check
```

#### Google Docs Validation

```
DocumentValidator
├── validateDocumentId(documentId)        → Non-empty, format check
├── validateContent(content)              → Array presence, structure check
├── validateContentBlock(block)           → Type-specific validation
└── validateFormatting(format)            → Supported options check
```

> **Principle:** Return a `ValidationError` immediately if any input is invalid. Never call a Google API with known-bad inputs.

---

### 5.4 Service Layer

#### GmailService

```
GmailService
├── createDraft(params: DraftEmailParams)    → DraftResult
│   ├── validate inputs
│   ├── construct MIME message
│   ├── call Gmail API: users.drafts.create
│   └── return draft ID + message ID
│
└── sendEmail(params: SendEmailParams)       → SendResult
    ├── validate inputs
    ├── construct MIME message
    ├── encode per Gmail API requirements
    ├── call Gmail API: users.messages.send
    └── return message ID
```

> **Safety:** `createDraft` MUST NOT send the email. `sendEmail` MUST NOT silently convert to a draft. These are strictly separate operations.

#### GoogleDocsService

```
GoogleDocsService
├── appendContent(params: AppendContentParams)  → AppendResult
│   ├── validate document ID and content
│   ├── authenticate with Google
│   ├── retrieve current document state (for end-index)
│   ├── delegate to FormattingService for batch requests
│   ├── execute batch update via Docs API
│   └── return success + document ID
```

#### GoogleDocsFormattingService

```
GoogleDocsFormattingService
├── convertToRequests(content[], startIndex)  → BatchUpdateRequest[]
│   ├── heading     → InsertText + UpdateParagraphStyle (HEADING_N)
│   ├── paragraph   → InsertText + UpdateParagraphStyle + UpdateTextStyle
│   ├── bulletList  → InsertText + CreateParagraphBullets
│   ├── numberedList→ InsertText + CreateParagraphBullets (NUMBERED)
│   └── (extensible for future types)
│
└── calculateInsertionIndex(document)         → number
```

**Supported Formatting (v1):**

| Type           | Properties                                     |
| -------------- | ---------------------------------------------- |
| `heading`      | `level` (1–6), `text`                          |
| `paragraph`    | `text`, optional `textStyle`, `paragraphStyle`  |
| `bulletList`   | `items[]`                                       |
| `numberedList` | `items[]`                                       |

**Text Style Properties:**

```
bold, italic, underline, fontSize
```

**Paragraph Style Properties:**

```
alignment: START | CENTER | END | JUSTIFIED
```

> **Index Management:** The formatting service must carefully maintain insertion indexes when building batch update requests. Indexes shift as text is inserted — each subsequent operation must account for characters already inserted.

---

### 5.5 Authentication Layer

```
GoogleOAuthService
├── loadClientConfig()                → Load client ID, secret from env
├── getAuthorizationUrl()             → Generate OAuth consent URL
├── handleCallback(code)              → Exchange auth code for tokens
├── getAuthenticatedClient(scopes)    → Return ready-to-use API client
├── refreshTokenIfNeeded()            → Auto-refresh expired access tokens
└── revokeAccess()                    → Revoke stored tokens
```

```
TokenStore (interface)
├── saveTokens(tokens)
├── loadTokens()
├── deleteTokens()
└── hasValidTokens()

  Implementations:
  ├── LocalTokenStore       → File-based (development)
  └── SecureTokenStore      → Vault/SecretsManager (production)
```

**Design Rules:**
- Gmail and Google Docs services **never** implement OAuth logic themselves.
- Both depend on `GoogleOAuthService` for authenticated API clients.
- Token storage is behind an interface for swappable backends.

**OAuth Scopes (Least Privilege):**

| Service      | Scope                                                      |
| ------------ | ---------------------------------------------------------- |
| Gmail        | `https://www.googleapis.com/auth/gmail.compose`            |
| Google Docs  | `https://www.googleapis.com/auth/documents`                |

---

### 5.6 Configuration Layer

```
ConfigService
├── load()                    → Read and validate all config
├── get(key)                  → Retrieve specific config value
├── validate()                → Fail fast if mandatory values missing
└── getProfile()              → Return current profile (dev/prod)
```

All configuration is externalized via environment variables:

```
# MCP Server
MCP_SERVER_NAME=google-workspace-mcp
MCP_SERVER_VERSION=1.0.0
MCP_TRANSPORT=stdio                    # stdio | http
LOG_LEVEL=info                         # debug | info | warn | error

# Google OAuth
GOOGLE_CLIENT_ID=<client-id>
GOOGLE_CLIENT_SECRET=<client-secret>
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth/callback

# Scopes
GOOGLE_GMAIL_SCOPES=https://www.googleapis.com/auth/gmail.compose
GOOGLE_DOCS_SCOPES=https://www.googleapis.com/auth/documents

# Token Storage
TOKEN_STORE_TYPE=local                 # local | secretsmanager | vault
TOKEN_STORE_LOCATION=./tokens
```

> **Fail Fast:** The server MUST refuse to start if any mandatory configuration value is missing or invalid.

---

### 5.7 Error Handling Layer

```
MCPErrorHandler
├── handleValidationError(error)
├── handleAuthenticationError(error)
├── handleGoogleApiError(error)
├── handleInternalError(error)
└── toMCPResponse(error)              → Sanitized error for MCP client
```

Error response contract:

```json
{
  "success": false,
  "operation": "gmail_send_email",
  "error": {
    "code": "INVALID_EMAIL_ADDRESS",
    "message": "The recipient email address 'not-an-email' is invalid."
  }
}
```

> **Security:** Error responses MUST NOT expose OAuth tokens, client secrets, refresh tokens, internal stack traces, or sensitive Google API details.

---

## 6. MCP Tools Specification

### 6.1 `gmail_create_draft`

| Property     | Value                                                          |
| ------------ | -------------------------------------------------------------- |
| **Purpose**  | Create a Gmail draft without sending it                        |
| **Side Effects** | None (draft only)                                          |

**Input Schema:**

```json
{
  "to":      { "type": "array",   "items": "string", "required": true  },
  "subject": { "type": "string",  "required": true  },
  "body":    { "type": "string",  "required": true  },
  "cc":      { "type": "array",   "items": "string", "required": false },
  "bcc":     { "type": "array",   "items": "string", "required": false },
  "isHtml":  { "type": "boolean", "required": false, "default": false  },
  "attachments": {
    "type": "array", "required": false, "maxItems": 10,
    "items": { "filename": "string", "mimeType": "string", "contentBase64": "string" }
  }
}
```

When `attachments` is present, `MimeBuilder` emits a `multipart/mixed` message (body part + one base64 part per file). Limits: 10 files, 15 MB total decoded; filenames reject control characters, slashes and quotes.

**Success Response:**

```json
{
  "success": true,
  "operation": "gmail_create_draft",
  "draftId": "r123456789",
  "messageId": "msg-987654321",
  "message": "Email draft created successfully."
}
```

---

### 6.2 `gmail_send_email`

| Property     | Value                                                          |
| ------------ | -------------------------------------------------------------- |
| **Purpose**  | Send an email immediately via the authenticated Gmail account  |
| **Side Effects** | **Sends an actual email** — irreversible                  |

**Input Schema:** Same as `gmail_create_draft`.

**Success Response:**

```json
{
  "success": true,
  "operation": "gmail_send_email",
  "messageId": "msg-987654321",
  "message": "Email sent successfully."
}
```

> **⚠ Safety:** The tool description must clearly warn AI agents that this operation sends a real email. Agents should only invoke it when there is sufficient confidence the user intends the email to be sent.

---

### 6.3 `google_docs_append_content`

| Property     | Value                                                          |
| ------------ | -------------------------------------------------------------- |
| **Purpose**  | Append formatted content to the end of an existing Google Doc  |
| **Side Effects** | Modifies document (append-only, preserves existing content) |

**Input Schema:**

```json
{
  "documentId": { "type": "string", "required": true },
  "content": {
    "type": "array",
    "required": true,
    "items": {
      "oneOf": [
        { "type": "heading",      "properties": { "level": "number", "text": "string" } },
        { "type": "paragraph",    "properties": { "text": "string", "textStyle": "object", "paragraphStyle": "object" } },
        { "type": "bulletList",   "properties": { "items": "string[]" } },
        { "type": "numberedList", "properties": { "items": "string[]" } }
      ]
    }
  }
}
```

**Success Response:**

```json
{
  "success": true,
  "operation": "google_docs_append_content",
  "documentId": "1AbCdEfGhIj",
  "message": "Content appended successfully."
}
```

---

## 7. Data Flow Diagrams

### 7.1 Gmail — Create Draft

```
AI Agent
  │
  │  MCP call: gmail_create_draft
  │  { to, subject, body, cc?, bcc?, isHtml? }
  ▼
Tool Handler
  │
  ├── EmailValidator.validate(inputs)
  │       │ fail → ValidationError response
  │       ▼ pass
  ├── GmailService.createDraft(params)
  │       │
  │       ├── GoogleOAuthService.getAuthenticatedClient()
  │       │       │ fail → AuthenticationError response
  │       │       ▼ pass
  │       ├── Construct MIME message (RFC 2822)
  │       ├── Gmail API: users.drafts.create
  │       │       │ fail → GoogleApiError response
  │       │       ▼ pass
  │       └── Return { draftId, messageId }
  │
  ▼
Structured MCP Response → AI Agent
```

### 7.2 Gmail — Send Email

```
AI Agent
  │
  │  MCP call: gmail_send_email
  │  { to, subject, body, cc?, bcc?, isHtml? }
  ▼
Tool Handler
  │
  ├── EmailValidator.validate(inputs)
  │       │ fail → ValidationError
  │       ▼ pass
  ├── GmailService.sendEmail(params)
  │       │
  │       ├── GoogleOAuthService.getAuthenticatedClient()
  │       ├── Construct MIME message
  │       ├── Base64url encode
  │       ├── Gmail API: users.messages.send
  │       │       │ fail → GoogleApiError (NO automatic retry)
  │       │       ▼ pass
  │       └── Return { messageId }
  │
  ▼
Structured MCP Response → AI Agent
```

### 7.3 Google Docs — Append Content

```
AI Agent
  │
  │  MCP call: google_docs_append_content
  │  { documentId, content[] }
  ▼
Tool Handler
  │
  ├── DocumentValidator.validate(inputs)
  │       │ fail → ValidationError
  │       ▼ pass
  ├── GoogleDocsService.appendContent(params)
  │       │
  │       ├── GoogleOAuthService.getAuthenticatedClient()
  │       ├── Docs API: documents.get → retrieve end-of-body index
  │       ├── FormattingService.convertToRequests(content, endIndex)
  │       │       ├── For each content block:
  │       │       │   ├── Generate InsertTextRequest
  │       │       │   ├── Generate UpdateParagraphStyleRequest
  │       │       │   ├── Generate UpdateTextStyleRequest
  │       │       │   └── Generate CreateParagraphBulletsRequest (if list)
  │       │       └── Return ordered BatchUpdateRequest[]
  │       ├── Docs API: documents.batchUpdate(requests)
  │       │       │ fail → GoogleApiError
  │       │       ▼ pass
  │       └── Return { documentId }
  │
  ▼
Structured MCP Response → AI Agent
```

---

## 8. Data Models

### 8.1 Gmail Models

```
DraftEmailParams
├── to:      string[]      (required)
├── subject: string        (required)
├── body:    string        (required)
├── cc:      string[]      (optional)
├── bcc:     string[]      (optional)
├── isHtml:  boolean       (optional, default: false)
└── attachments: { filename, mimeType, contentBase64 }[]  (optional, max 10, 15 MB total)

SendEmailParams
├── (same as DraftEmailParams)

DraftResult
├── success:   boolean
├── draftId:   string
├── messageId: string
└── message:   string

SendResult
├── success:   boolean
├── messageId: string
└── message:   string
```

### 8.2 Google Docs Models

```
AppendContentParams
├── documentId: string                    (required)
└── content:    ContentBlock[]            (required)

ContentBlock (discriminated union on "type")
├── HeadingBlock
│   ├── type:  "heading"
│   ├── level: number (1-6)
│   └── text:  string
├── ParagraphBlock
│   ├── type:           "paragraph"
│   ├── text:           string
│   ├── textStyle?:     TextStyle
│   └── paragraphStyle?: ParagraphStyle
├── BulletListBlock
│   ├── type:  "bulletList"
│   └── items: string[]
└── NumberedListBlock
    ├── type:  "numberedList"
    └── items: string[]

TextStyle
├── bold?:      boolean
├── italic?:    boolean
├── underline?: boolean
└── fontSize?:  number

ParagraphStyle
└── alignment?: "START" | "CENTER" | "END" | "JUSTIFIED"

AppendResult
├── success:    boolean
├── documentId: string
└── message:    string
```

---

## 9. Authentication & Security Architecture

### 9.1 OAuth 2.0 Flow

```
┌──────────┐     1. Auth URL      ┌──────────────────┐
│   User   │ ◄──────────────────── │ GoogleOAuthService│
│ (Browser)│                       │                  │
│          │ ──2. Consent Grant──► │                  │
│          │                       │  3. Exchange     │
│          │                       │  code → tokens   │
└──────────┘                       │                  │
                                   │  4. Store tokens │
                                   │     via          │
                                   │  TokenStore      │
                                   └────────┬─────────┘
                                            │
                               5. Provide authenticated
                                  API clients to services
                                            │
                                   ┌────────▼─────────┐
                                   │ GmailService     │
                                   │ GoogleDocsService │
                                   └──────────────────┘
```

### 9.2 Token Storage Abstraction

```
          TokenStore (interface)
               │
       ┌───────┴────────┐
       ▼                ▼
LocalTokenStore    SecureTokenStore
(file-based,       (AWS Secrets Manager,
 development)       HashiCorp Vault,
                    encrypted DB — production)
```

### 9.3 Security Checklist

| Requirement                                  | Enforcement Point           |
| -------------------------------------------- | --------------------------- |
| No hard-coded secrets                        | ConfigService (env vars)    |
| No secrets in logs                           | Logging middleware          |
| No tokens in MCP responses                   | ErrorHandler + Response layer|
| HTTPS for remote deployments                 | Transport / deployment      |
| Validate all external inputs                 | Validation layer            |
| Least-privilege Google scopes                | OAuth config                |
| Sanitized error messages                     | ErrorHandler                |
| No internal stack traces exposed             | ErrorHandler                |
| Secure token storage                         | TokenStore abstraction      |
| Validate redirect URIs                       | OAuth config                |

---

## 10. Transport Architecture

The MCP server supports pluggable transport, configured via environment variable:

```
MCP_TRANSPORT=stdio    # Default — for local MCP clients / IDE integrations
MCP_TRANSPORT=http     # For remote / cloud-based deployments
```

```
┌──────────────────────────────────────────┐
│            Transport Layer               │
│                                          │
│  ┌────────────┐    ┌──────────────────┐  │
│  │   stdio    │    │  Streamable HTTP │  │
│  │ (default)  │    │  (configurable)  │  │
│  └─────┬──────┘    └────────┬─────────┘  │
│        └────────┬───────────┘            │
│                 ▼                        │
│       MCP Protocol Handler              │
│       (shared across transports)        │
└──────────────────────────────────────────┘
```

> Tools, services, and business logic remain **identical** regardless of transport. Only the I/O layer changes.

---

## 11. Error Taxonomy

```
MCPError (base)
├── ValidationError
│   ├── INVALID_EMAIL_ADDRESS
│   ├── MISSING_REQUIRED_FIELD
│   ├── INVALID_DOCUMENT_ID
│   ├── INVALID_CONTENT_STRUCTURE
│   ├── UNSUPPORTED_FORMATTING
│   └── SUBJECT_TOO_LONG
│
├── AuthenticationError
│   ├── AUTHENTICATION_REQUIRED
│   ├── TOKEN_EXPIRED
│   └── TOKEN_REFRESH_FAILED
│
├── AuthorizationError
│   ├── INSUFFICIENT_PERMISSIONS
│   └── SCOPE_NOT_GRANTED
│
├── GoogleApiError
│   ├── GMAIL_API_ERROR
│   ├── GOOGLE_DOCS_API_ERROR
│   ├── DOCUMENT_NOT_FOUND
│   ├── RATE_LIMIT_EXCEEDED
│   └── GOOGLE_API_UNAVAILABLE
│
├── ConfigurationError
│   ├── MISSING_CONFIGURATION
│   └── INVALID_CONFIGURATION
│
└── InternalServerError
    └── UNEXPECTED_ERROR
```

### Google API Error Mapping

| Google API Error             | MCP Error Code            | Retryable? |
| ---------------------------- | ------------------------- | ---------- |
| 401 Unauthorized             | `AUTHENTICATION_REQUIRED` | Yes (token refresh) |
| 403 Forbidden                | `INSUFFICIENT_PERMISSIONS`| No         |
| 404 Not Found                | `DOCUMENT_NOT_FOUND`      | No         |
| 429 Too Many Requests        | `RATE_LIMIT_EXCEEDED`     | Yes (backoff) |
| 500 Internal Server Error    | `GOOGLE_API_UNAVAILABLE`  | Yes (backoff) |
| 503 Service Unavailable      | `GOOGLE_API_UNAVAILABLE`  | Yes (backoff) |

> **⚠ Email Send Retry Policy:** `gmail_send_email` MUST NOT be automatically retried to avoid duplicate emails. If a send fails ambiguously, return an error and let the AI agent/user decide.

---

## 12. Logging & Observability

### 12.1 Structured Logging

Every log entry includes:

```json
{
  "timestamp": "2026-09-02T12:30:00Z",
  "level": "info",
  "tool": "gmail_create_draft",
  "operation": "createDraft",
  "requestId": "req-abc123",
  "durationMs": 342,
  "success": true
}
```

### 12.2 Logging Rules

| ✅ DO Log                        | ❌ NEVER Log                      |
| -------------------------------- | --------------------------------- |
| Tool invocation (name, timing)   | Email body content                |
| Operation success/failure        | OAuth tokens (access/refresh)     |
| Error category and code          | Client secrets                    |
| Request/correlation IDs          | Document content                  |
| Google API latency               | Personally identifiable info      |

### 12.3 Observability Metrics (Future-Ready)

The architecture supports emitting these metrics when monitoring infrastructure is added:

```
mcp_tool_invocations_total{tool, status}
gmail_operations_total{operation, status}
google_docs_operations_total{operation, status}
google_api_latency_ms{service}
auth_failures_total{reason}
validation_failures_total{tool, field}
```

---

## 13. Concurrency & Rate Limiting

### 13.1 Concurrency Model

- The tool layer is **stateless** — multiple concurrent invocations are safe.
- **No mutable global state** — each request gets its own execution context.
- Authentication state is managed through the `TokenStore` abstraction (thread-safe implementations required).
- Google Docs batch updates are **per-document** — concurrent modifications to the same document should be considered carefully.

### 13.2 Rate Limiting Strategy

```
Google API Call
      │
      ├── Success → return result
      │
      ├── 429 Rate Limited
      │       │
      │       ▼
      │   Exponential backoff (max 3 retries)
      │   Only for idempotent operations
      │
      ├── 5xx Transient Error
      │       │
      │       ▼
      │   Exponential backoff (max 2 retries)
      │   Only for idempotent operations
      │
      └── gmail_send_email
              │
              ▼
          NO automatic retry → return error to agent
```

### 13.3 Idempotency

- `gmail_create_draft` — safe to retry (creates duplicate drafts, but not destructive).
- `gmail_send_email` — **NOT safe to retry** (could send duplicate emails).
- `google_docs_append_content` — retry may duplicate content; treat with caution.
- Future support for optional `idempotencyKey` parameter to prevent duplicate operations.

---

## 14. Configuration Management

### 14.1 Configuration Profiles

```
┌─────────────┬─────────────────────────────────────────────┐
│  Profile    │  Characteristics                            │
├─────────────┼─────────────────────────────────────────────┤
│ development │ Local token store, debug logging,           │
│             │ stdio transport, test OAuth credentials     │
├─────────────┼─────────────────────────────────────────────┤
│ production  │ Secure token store (Vault/SM), info logging,│
│             │ HTTP transport, production OAuth credentials│
└─────────────┴─────────────────────────────────────────────┘
```

### 14.2 Configuration Hierarchy

```
1. Environment variables         (highest priority)
2. .env file (profile-specific)  (if supported)
3. Default values in code        (lowest priority)
```

### 14.3 Startup Validation

On startup, the server validates:

```
✓ MCP_SERVER_NAME         is set
✓ GOOGLE_CLIENT_ID        is set and non-empty
✓ GOOGLE_CLIENT_SECRET    is set and non-empty
✓ GOOGLE_REDIRECT_URI     is valid URL
✓ TOKEN_STORE_TYPE        is recognized value
✓ MCP_TRANSPORT           is "stdio" or "http"
✗ Any missing mandatory → fail immediately with clear error message
```

---

## 15. Project Structure

```
mcp-google-workspace-server/
│
├── src/
│   ├── server/
│   │   └── MCPServer                  # Server initialization & lifecycle
│   │
│   ├── tools/
│   │   ├── gmail/
│   │   │   ├── GmailCreateDraftTool   # Tool definition + handler
│   │   │   └── GmailSendEmailTool     # Tool definition + handler
│   │   │
│   │   └── google-docs/
│   │       └── GoogleDocsAppendTool   # Tool definition + handler
│   │
│   ├── services/
│   │   ├── GmailService               # Gmail business logic
│   │   ├── GoogleDocsService           # Docs business logic
│   │   └── GoogleDocsFormattingService # Content → Docs API conversion
│   │
│   ├── auth/
│   │   ├── GoogleOAuthService          # OAuth 2.0 flow management
│   │   ├── TokenStore                  # Interface / base class
│   │   └── LocalTokenStore             # File-based implementation
│   │
│   ├── models/
│   │   ├── gmail.models                # DraftEmailParams, SendResult, etc.
│   │   └── docs.models                 # ContentBlock, AppendParams, etc.
│   │
│   ├── validation/
│   │   ├── EmailValidator              # Email-specific validation
│   │   └── DocumentValidator           # Document-specific validation
│   │
│   ├── errors/
│   │   ├── MCPError                    # Base error class
│   │   ├── ValidationError
│   │   ├── AuthenticationError
│   │   ├── GoogleApiError
│   │   └── ErrorHandler                # Central error → MCP response mapping
│   │
│   └── config/
│       └── ConfigService               # Environment loading & validation
│
├── tests/
│   ├── unit/
│   │   ├── validation/                 # Validator tests
│   │   ├── services/                   # Service tests (mocked APIs)
│   │   └── formatting/                 # Formatting conversion tests
│   │
│   ├── mcp/
│   │   └── tools/                      # MCP tool integration tests
│   │
│   └── integration/
│       ├── gmail/                      # Real Gmail API tests
│       └── docs/                       # Real Docs API tests
│
├── docs/
│   ├── problemStatement.md
│   └── architecture.md                 # ← This document
│
├── .env.example
├── Dockerfile
├── README.md
└── package.json / pyproject.toml / pom.xml
```

---

## 16. Testing Architecture

### 16.1 Test Pyramid

```
        ┌──────────────┐
        │  Integration │  ← Real Google APIs (test account)
        │    Tests     │     Separated, not run by default
        ├──────────────┤
        │   MCP Tool   │  ← Full tool invocation with mocked services
        │    Tests     │     Valid + invalid inputs
        ├──────────────┤
        │  Unit Tests  │  ← Validators, services, formatters
        │              │     All Google clients mocked
        └──────────────┘
```

### 16.2 Mockable Interfaces

```
MockGmailClient          → Simulates Gmail API responses
MockGoogleDocsClient     → Simulates Docs API responses
MockTokenStore           → In-memory token storage
MockGoogleOAuthService   → Returns pre-configured auth clients
```

### 16.3 Test Coverage Targets

| Component             | Coverage Target | Key Test Cases                                  |
| --------------------- | --------------- | ----------------------------------------------- |
| EmailValidator        | High            | Valid/invalid emails, edge cases, empty fields   |
| DocumentValidator     | High            | Valid/invalid IDs, malformed content blocks      |
| GmailService          | High            | MIME construction, draft creation, send flow     |
| FormattingService     | High            | Each content type, index calculations            |
| GoogleDocsService     | High            | Append flow, preserve existing content           |
| Error mapping         | High            | Every error category maps correctly              |
| Config validation     | Medium          | Missing vars, invalid values, fail-fast          |
| OAuth service         | Medium          | Token refresh, expiry handling                   |

---

## 17. Deployment Architecture

### 17.1 Local Development

```
Developer Machine
├── .env (local config)
├── tokens/ (local token store)
└── MCP Server (stdio transport)
     │
     ▼
  AI Agent / IDE (connects via stdio)
```

### 17.2 Containerized Deployment

```dockerfile
# Minimal base image
FROM node:20-slim  # or python:3.12-slim

# Non-root user
RUN useradd -m mcpuser
USER mcpuser

# No secrets baked in — all via environment variables
ENV MCP_TRANSPORT=http
EXPOSE 3000

CMD ["node", "src/server/index.js"]  # or equivalent
```

### 17.3 Cloud Deployment (Future)

```
┌──────────────────────────────────────────────────┐
│  Cloud Environment (AWS / GCP / Azure / K8s)     │
│                                                  │
│  ┌────────────┐    ┌─────────────────────────┐   │
│  │ MCP Server │◄──►│  Secrets Manager         │   │
│  │ Container  │    │  (tokens, OAuth config)  │   │
│  └─────┬──────┘    └─────────────────────────┘   │
│        │ HTTPS                                   │
│        ▼                                         │
│  ┌────────────────┐                              │
│  │  Load Balancer  │  ← MCP clients connect here │
│  └────────────────┘                              │
└──────────────────────────────────────────────────┘
```

> **Cloud-Agnostic:** The core MCP implementation has no cloud-provider-specific dependencies. Cloud integrations (Secrets Manager, monitoring) are injected via configuration and interface implementations.

---

## 18. Extensibility Strategy

### 18.1 Adding a New Tool

To add a new tool (e.g., `gmail_search_messages`):

1. **Create tool definition** in `src/tools/gmail/GmailSearchMessagesTool`
2. **Add service method** in `GmailService.searchMessages()`
3. **Add validation** in `EmailValidator` (if needed)
4. **Add models** for input/output
5. **Register tool** in `MCPServer.registerTools()`
6. **Add tests** — unit, MCP tool, integration

> No existing tools or services need to be modified.

### 18.2 Adding a New Google Workspace Service

To add a new service (e.g., Google Sheets):

```
src/tools/google-sheets/
    └── GoogleSheetsAppendRowTool

src/services/
    └── GoogleSheetsService

src/models/
    └── sheets.models

src/validation/
    └── SheetValidator
```

The OAuth service gains a new scope; no other existing components change.

### 18.3 Future Tool Roadmap

```
Phase    Tools
─────    ─────────────────────────────────
 v1      gmail_create_draft
         gmail_send_email
         google_docs_append_content

 v2      gmail_search_messages
         gmail_get_message
         gmail_reply_to_message
         google_docs_get_document

 v3      google_sheets_append_row
         google_sheets_read_range
         google_drive_list_files
         google_calendar_create_event
```

---

## 19. Technology Recommendations

| Concern               | Recommended Option                  | Rationale                                          |
| ---------------------- | ----------------------------------- | -------------------------------------------------- |
| **Language**           | TypeScript / Node.js                | Most mature MCP SDK (`@modelcontextprotocol/sdk`), strong Google API libraries, excellent async model |
| **MCP SDK**            | `@modelcontextprotocol/sdk`         | Official, well-maintained, TypeScript-native        |
| **Google APIs**        | `googleapis` npm package            | Official Google client library for Node.js          |
| **OAuth**              | `google-auth-library`               | Official Google auth library                        |
| **Validation**         | `zod`                               | TypeScript-native schema validation with inference  |
| **Testing**            | `vitest` or `jest`                  | Fast, TypeScript support, good mocking              |
| **Linting**            | `eslint` + `typescript-eslint`      | Standard TypeScript linting                         |
| **Build**              | `tsup` or `tsc`                     | Simple TypeScript compilation                       |
| **Runtime**            | Node.js 20 LTS+                     | Long-term support, modern features                  |

> **Alternative:** Python with `mcp` SDK is also viable. The architecture is language-agnostic — only the project structure and tooling details change.

---

## 20. Implementation Phases

```mermaid
gantt
    title Implementation Phases
    dateFormat  YYYY-MM-DD
    section Phase 1 - Analyze
    Inspect repository & tech stack       :p1a, 2026-09-03, 1d
    Document implementation plan          :p1b, after p1a, 1d
    section Phase 2 - Foundation
    Project setup & config                :p2a, after p1b, 1d
    Error handling framework              :p2b, after p2a, 1d
    Validation framework                  :p2c, with p2b, 1d
    section Phase 3 - Authentication
    GoogleOAuthService                    :p3a, after p2b, 2d
    TokenStore (local)                    :p3b, with p3a, 1d
    Verify Gmail & Docs access            :p3c, after p3a, 1d
    section Phase 4 - Gmail
    GmailService                          :p4a, after p3c, 2d
    gmail_create_draft tool               :p4b, after p4a, 1d
    gmail_send_email tool                 :p4c, after p4b, 1d
    Gmail unit tests                      :p4d, after p4c, 1d
    section Phase 5 - Google Docs
    GoogleDocsFormattingService           :p5a, after p4d, 2d
    GoogleDocsService                     :p5b, after p5a, 1d
    google_docs_append_content tool       :p5c, after p5b, 1d
    Docs unit tests                       :p5d, after p5c, 1d
    section Phase 6 - Integration
    MCP tool registration & verification  :p6a, after p5d, 1d
    MCP tool tests                        :p6b, after p6a, 1d
    section Phase 7 - Polish
    README & documentation                :p7a, after p6b, 1d
    Dockerfile                            :p7b, with p7a, 1d
    Full test pass & lint                 :p7c, after p7a, 1d
```

### Phase Summary

| Phase | Focus | Key Deliverables |
|-------|-------|-----------------|
| **1 — Analyze** | Understand repo, tech stack | Implementation plan |
| **2 — Foundation** | Project skeleton, cross-cutting concerns | Config, errors, validation framework |
| **3 — Auth** | Google OAuth 2.0 | Working authentication, token persistence |
| **4 — Gmail** | Email tools | `gmail_create_draft`, `gmail_send_email` + tests |
| **5 — Docs** | Document tools | `google_docs_append_content` + formatting + tests |
| **6 — Integration** | MCP server assembly | All tools registered, discoverable, tested end-to-end |
| **7 — Polish** | Production readiness | README, Dockerfile, full test pass, lint clean |

---

## Appendix A: Dependency Graph

```mermaid
graph TD
    A[MCPServer] --> B[GmailCreateDraftTool]
    A --> C[GmailSendEmailTool]
    A --> D[GoogleDocsAppendTool]
    
    B --> E[EmailValidator]
    B --> F[GmailService]
    
    C --> E
    C --> F
    
    D --> G[DocumentValidator]
    D --> H[GoogleDocsService]
    
    H --> I[GoogleDocsFormattingService]
    
    F --> J[GoogleOAuthService]
    H --> J
    
    J --> K[TokenStore]
    
    F --> L[Gmail API]
    H --> M[Docs API]
    J --> N[Google OAuth 2.0]
    
    A --> O[ConfigService]
    A --> P[ErrorHandler]
```

## Appendix B: Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Separate draft and send tools | Two distinct tools | Prevents accidental email sending; clear intent |
| Structured content model (not Markdown/HTML) | JSON content blocks | More predictable formatting; easier for AI agents to construct |
| Token storage behind interface | Abstracted `TokenStore` | Swappable between dev (file) and prod (secrets manager) |
| No retry on email send | Fail and report error | Prevents duplicate emails |
| Batch updates for Docs | Single `batchUpdate` call | Efficient; maintains index consistency |
| Transport as config | Environment variable | Same codebase serves stdio and HTTP clients |
| Formatting as separate service | `GoogleDocsFormattingService` | Isolated complexity; independently testable |

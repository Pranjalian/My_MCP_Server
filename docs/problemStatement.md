# Problem Statement — Generic Gmail & Google Docs MCP Server

## 1. Project Overview

Build a **generic Model Context Protocol (MCP) server** that exposes tools for AI agents to interact with **Gmail** and **Google Docs**.

The MCP server will act as a reusable integration layer between AI agents and Google Workspace services.

The initial version must support two core capabilities:

1. **Gmail**
   - Draft emails
   - Send emails

2. **Google Docs**
   - Append content to an existing Google Doc
   - Apply proper formatting while appending content

The MCP server must be designed as a **generic, reusable MCP server** so that it can be used by multiple AI agents and MCP-compatible clients, not just one specific AI agent.

The implementation must follow MCP standards and expose the capabilities as well-defined MCP tools with clear schemas, descriptions, validation, error handling, and authentication.

---

# 2. Primary Goals

The MCP server must:

- Implement a standards-compliant MCP server.
- Provide reusable Gmail tools.
- Provide reusable Google Docs tools.
- Support OAuth 2.0 authentication with Google.
- Securely manage Google credentials and access tokens.
- Provide strongly typed tool inputs.
- Validate all tool inputs before executing operations.
- Return structured and meaningful responses.
- Handle Google API errors gracefully.
- Prevent accidental email sending wherever possible.
- Support email drafting independently from email sending.
- Append formatted content to an existing Google Doc.
- Preserve existing Google Doc content when appending.
- Be usable by any MCP-compatible AI agent/client.
- Be configurable through environment variables.
- Be suitable for local development and cloud deployment.
- Keep Google API-specific implementation details isolated from MCP tool definitions.

---

# 3. Non-Goals

The first version does NOT need to implement:

- Gmail inbox management.
- Reading arbitrary Gmail messages.
- Deleting emails.
- Moving emails between Gmail labels.
- Gmail search.
- Gmail attachments unless explicitly required later.
- Creating new Google Docs.
- Deleting Google Docs.
- Editing arbitrary portions of existing Google Docs.
- Google Sheets integration.
- Google Calendar integration.
- Google Drive file management beyond what is required to access the target Google Doc.
- User management.
- Multi-tenant SaaS functionality.
- Agent-specific business logic.

These capabilities may be added later, but the architecture should allow them to be introduced without major restructuring.

---

# 4. High-Level Architecture

The system should follow a layered architecture.

```text
                    AI Agent / MCP Client
                            |
                            | MCP Protocol
                            v
              +-----------------------------+
              |        MCP Server            |
              |                              |
              |  Tool Registration Layer     |
              |          |                   |
              |          v                   |
              |  Tool Validation Layer       |
              |          |                   |
              |          v                   |
              |  Service Layer               |
              |      /          \            |
              |     /            \           |
              v    v              v          |
          Gmail Service       Google Docs     |
              |                  Service      |
              |                    |           |
              v                    v           |
        Gmail API             Google Docs API |
              |                    |           |
              +---------+----------+           |
                        |                      |
                  Google OAuth 2.0             |
```

Recommended logical layers:

```text
mcp/
 ├── tools/
 │    ├── gmail/
 │    └── google-docs/
 │
 ├── services/
 │    ├── GmailService
 │    └── GoogleDocsService
 │
 ├── auth/
 │    └── GoogleOAuthService
 │
 ├── models/
 │    ├── Gmail models
 │    └── Google Docs models
 │
 ├── validation/
 │
 ├── config/
 │
 ├── errors/
 │
 └── server/
```

The exact package/module structure can be adjusted according to the selected programming language and framework.

---

# 5. MCP Server Requirements

## 5.1 MCP Compliance

The server must implement the current MCP protocol appropriately for the selected SDK.

The implementation should use the official/recommended MCP SDK for the chosen programming language.

The server must expose tools using MCP's standard tool mechanism.

Each tool must provide:

- Tool name
- Human-readable description
- Input schema
- Validation
- Structured response
- Error handling

Tool descriptions must be sufficiently clear for an AI agent to understand:

- What the tool does
- When it should be used
- Required parameters
- Optional parameters
- Important behavioral constraints
- Possible errors

---

# 6. Gmail Functionality

The Gmail integration must initially expose two tools.

## 6.1 Tool: Draft Email

Suggested MCP tool name:

```text
gmail_create_draft
```

Purpose:

Create a Gmail draft without sending it.

### Required Inputs

```text
to
subject
body
```

### Optional Inputs

```text
cc
bcc
isHtml
```

Future optional parameters may include:

```text
replyTo
attachments
threadId
```

but these should not be implemented unless required.

### Example Input

```json
{
  "to": ["user@example.com"],
  "subject": "Project Status Update",
  "body": "The project is progressing as planned.",
  "isHtml": false
}
```

### Expected Behavior

The server should:

1. Validate the email addresses.
2. Validate the subject.
3. Validate the body.
4. Construct a valid MIME email.
5. Create a Gmail draft using the Gmail API.
6. Return the Gmail draft identifier.
7. Return useful metadata about the created draft.

Example response:

```json
{
  "success": true,
  "draftId": "123456789",
  "messageId": "987654321",
  "message": "Email draft created successfully."
}
```

The draft operation MUST NOT send the email.

---

# 7. Gmail Send Email

Suggested MCP tool name:

```text
gmail_send_email
```

Purpose:

Send an email through the authenticated Gmail account.

### Required Inputs

```text
to
subject
body
```

### Optional Inputs

```text
cc
bcc
isHtml
```

### Example Input

```json
{
  "to": ["user@example.com"],
  "subject": "Project Status Update",
  "body": "The project is progressing as planned.",
  "isHtml": false
}
```

### Expected Behavior

The server should:

1. Validate all email addresses.
2. Validate subject and body.
3. Construct a valid MIME message.
4. Encode the message according to Gmail API requirements.
5. Send the email using the Gmail API.
6. Return the Gmail message identifier.
7. Return a clear success response.

Example:

```json
{
  "success": true,
  "messageId": "987654321",
  "message": "Email sent successfully."
}
```

---

# 8. Email Safety Requirements

Email sending is a potentially destructive/external side-effect operation.

The MCP tool description must clearly state that:

```text
gmail_send_email
```

actually sends an email and should only be invoked when the AI agent has sufficient confidence that the user intends the email to be sent.

The server should NOT silently convert a send request into a draft.

Drafting and sending must remain separate operations.

The server should return an error instead of sending an email when required information is missing or invalid.

---

# 9. Google Docs Functionality

The initial Google Docs functionality must support appending content to an existing Google Doc.

Suggested MCP tool name:

```text
google_docs_append_content
```

Purpose:

Append content to the end of an existing Google Doc while applying appropriate formatting.

---

# 10. Google Docs Tool Inputs

Required:

```text
documentId
content
```

Optional:

```text
format
```

The format parameter may support a structured representation such as:

```json
{
  "textStyle": {
    "bold": false,
    "italic": false,
    "fontSize": 11
  },
  "paragraphStyle": {
    "alignment": "START"
  }
}
```

The exact schema should be designed based on the capabilities of the Google Docs API.

---

# 11. Google Docs Formatting

Formatting is a key requirement.

The implementation must NOT simply append plain text without considering formatting.

The tool should support common formatting such as:

- Plain text
- Headings
- Bold
- Italic
- Underline
- Font size
- Paragraph alignment
- Bullet lists
- Numbered lists
- Line breaks
- Paragraph separation

The architecture should make it possible to add additional formatting capabilities later.

---

# 12. Recommended Structured Content Model

Rather than making formatting dependent entirely on HTML or Markdown parsing, the implementation should consider a structured content model.

Example:

```json
{
  "documentId": "1AbCdEfGhIj",
  "content": [
    {
      "type": "heading",
      "level": 2,
      "text": "Project Status"
    },
    {
      "type": "paragraph",
      "text": "The project is progressing as planned."
    },
    {
      "type": "paragraph",
      "text": "Key accomplishments:"
    },
    {
      "type": "bulletList",
      "items": [
        "Completed API implementation",
        "Completed MCP integration",
        "Started integration testing"
      ]
    }
  ]
}
```

The exact schema may be simplified for the initial implementation, but the design should support structured formatting.

---

# 13. Google Docs Append Behavior

When the tool is called:

```text
google_docs_append_content
```

the implementation must:

1. Validate the document ID.
2. Validate the supplied content.
3. Authenticate with Google.
4. Retrieve the current document state if required.
5. Determine the correct insertion location at the end of the document.
6. Insert the new content.
7. Apply formatting.
8. Preserve all existing content.
9. Return a success response.

Example response:

```json
{
  "success": true,
  "documentId": "1AbCdEfGhIj",
  "message": "Content appended successfully."
}
```

---

# 14. Preserve Existing Document Content

The append operation must never overwrite existing document content.

For example, if the document contains:

```text
Project Status

Completed:
- API development
```

and the agent appends:

```text
Next Steps:
- Integration testing
```

the final document should contain both the existing and newly appended content.

The implementation must be careful when calculating Google Docs API insertion indexes.

---

# 15. Google Authentication

The server must use Google OAuth 2.0.

Required Google API scopes should be limited to the minimum necessary permissions.

Expected scopes will include permissions required for:

```text
Gmail
Google Docs
```

The implementation should follow the principle of least privilege.

Do not request unrelated Google Workspace permissions.

---

# 16. Authentication Architecture

Create a dedicated authentication component, for example:

```text
GoogleOAuthService
```

Responsibilities:

- Load Google OAuth client configuration.
- Authenticate the user.
- Obtain authorization code/token as required.
- Store credentials securely.
- Refresh expired access tokens.
- Provide authenticated Google API clients.
- Handle authentication failures.

The Gmail and Google Docs services must NOT independently implement OAuth logic.

They should depend on the common authentication service.

---

# 17. Credential Management

Do not hard-code:

- Client ID
- Client secret
- Access tokens
- Refresh tokens
- API keys

Use environment variables or a secure secret-management mechanism.

Example configuration:

```text
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI
GOOGLE_TOKEN_STORAGE
```

The exact environment variable names may be adjusted.

Secrets must never be logged.

---

# 18. Token Storage

For local development, a secure local token store may be implemented.

For production, the architecture should allow token storage to be replaced with a secure store such as:

- AWS Secrets Manager
- AWS Parameter Store
- HashiCorp Vault
- Database-backed encrypted storage
- Another secure secret-management system

The token-storage implementation should therefore be abstracted behind an interface.

Example:

```text
TokenStore
    |
    +-- LocalTokenStore
    |
    +-- ProductionTokenStore
```

---

# 19. Configuration

All configurable values must be externalized.

Example:

```text
MCP_SERVER_NAME
MCP_SERVER_VERSION
LOG_LEVEL

GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI

GOOGLE_GMAIL_SCOPES
GOOGLE_DOCS_SCOPES

TOKEN_STORE_TYPE
TOKEN_STORE_LOCATION
```

The application should fail fast during startup if mandatory configuration is missing.

---

# 20. Error Handling

The server must implement centralized error handling.

Errors should be categorized appropriately.

Example categories:

```text
ValidationError
AuthenticationError
AuthorizationError
GoogleApiError
GmailError
GoogleDocsError
ConfigurationError
InternalServerError
```

MCP clients should receive useful error messages.

Example:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_EMAIL_ADDRESS",
    "message": "The recipient email address is invalid."
  }
}
```

Do not expose:

- OAuth client secrets
- Access tokens
- Refresh tokens
- Internal stack traces
- Sensitive Google API information

to the MCP client.

---

# 21. Google API Error Handling

Handle common Google API failures gracefully, including:

- Invalid credentials
- Expired credentials
- Insufficient permissions
- Invalid document ID
- Document not found
- Gmail API failure
- Google Docs API failure
- Rate limiting
- Temporary Google API failures
- Network failures

Transient failures should be handled appropriately.

Retries should only be implemented where safe.

Email sending must receive special consideration because blindly retrying a send operation could potentially result in duplicate emails.

---

# 22. Logging

Implement structured logging.

Log useful operational information such as:

```text
timestamp
log level
tool name
operation
request/correlation ID
execution duration
success/failure
error category
```

Do NOT log:

- Email body
- OAuth tokens
- Client secrets
- Refresh tokens
- Sensitive document contents
- Personally sensitive information

Logs should make troubleshooting possible without exposing user data.

---

# 23. Observability

The architecture should support future integration with monitoring systems.

At minimum, capture metrics conceptually for:

```text
MCP tool invocation count
Successful Gmail operations
Failed Gmail operations
Successful Google Docs operations
Failed Google Docs operations
Google API latency
Authentication failures
Validation failures
```

Actual metrics infrastructure can be added later if not required for the first release.

---

# 24. Input Validation

Every MCP tool must validate its inputs.

### Gmail validation

Validate:

- Recipient email addresses
- CC addresses
- BCC addresses
- Subject length
- Body presence
- HTML/plain-text mode

### Google Docs validation

Validate:

- Document ID
- Content
- Formatting structure
- Unsupported formatting options

Invalid input must fail before making a Google API call.

---

# 25. Idempotency and Duplicate Operations

The design should consider duplicate tool invocation.

This is particularly important for:

```text
gmail_send_email
```

because sending the same email twice may be undesirable.

The architecture should allow an idempotency mechanism to be introduced.

For example:

```text
idempotencyKey
```

may optionally be supported in the future.

The first version should document the duplicate-send risk clearly.

---

# 26. MCP Tool Naming

Use clear, provider-oriented tool names.

Recommended initial tools:

```text
gmail_create_draft
gmail_send_email
google_docs_append_content
```

The naming convention should remain consistent when additional tools are introduced.

Future examples:

```text
gmail_search_messages
gmail_get_message
gmail_reply_to_message

google_docs_get_document
google_docs_replace_content
google_docs_insert_content
```

---

# 27. Generic MCP Design

The server MUST NOT contain logic specific to a particular AI agent.

Avoid code such as:

```text
if agent == "MyAgent"
```

or:

```text
if request came from Cursor
```

or:

```text
if request came from Antigravity
```

The MCP server should only expose standardized MCP tools.

Any MCP-compatible client should be able to connect to it.

Potential clients include:

- Custom AI agents
- Coding agents
- Desktop AI applications
- MCP-compatible IDEs
- Enterprise AI agents
- Future MCP clients

---

# 28. Transport

The implementation should support the MCP transport recommended by the selected MCP SDK.

The architecture should make transport configurable.

For example:

```text
stdio
streamable HTTP
```

If both are practical with the selected SDK, support them through configuration rather than maintaining separate implementations of the tools.

Example:

```text
MCP_TRANSPORT=stdio
```

or:

```text
MCP_TRANSPORT=http
```

---

# 29. Stateless vs Stateful Design

The MCP tool layer should remain as stateless as practical.

Authentication/token state may be persisted separately.

Avoid storing unnecessary conversational state inside the MCP server.

The AI agent remains responsible for conversational context.

The MCP server is responsible for:

```text
Tool execution
Google authentication
Google API interaction
Validation
Error handling
```

---

# 30. Security Requirements

Security is a first-class requirement.

The implementation must:

- Never hard-code secrets.
- Never log secrets.
- Never expose OAuth tokens through MCP responses.
- Use HTTPS for remote deployments.
- Validate all external inputs.
- Use least-privilege Google scopes.
- Secure token storage.
- Avoid unnecessarily broad Google permissions.
- Sanitize error messages.
- Avoid exposing internal stack traces.
- Validate redirect URIs.
- Protect OAuth callback endpoints if HTTP OAuth flow is implemented.

---

# 31. API Separation

Separate MCP-specific code from Google API-specific code.

Recommended design:

```text
MCP Tool
   |
   v
Application Service
   |
   v
Google Integration Service
   |
   v
Google API Client
```

For example:

```text
gmail_send_email
       |
       v
GmailService.sendEmail()
       |
       v
Gmail API
```

and:

```text
google_docs_append_content
       |
       v
GoogleDocsService.appendContent()
       |
       v
Google Docs API
```

This separation makes the system easier to test and extend.

---

# 32. Dependency Injection

Use dependency injection where supported by the chosen language/framework.

The MCP tools should depend on interfaces/services rather than directly constructing Google API clients.

For example:

```text
GmailTool
   |
   v
GmailService
   |
   v
GoogleApiClient
```

This will make unit testing significantly easier.

---

# 33. Testing Requirements

The project must include automated tests.

## Unit Tests

Test:

- Email validation
- MIME message generation
- Gmail service
- Google Docs formatting conversion
- Google Docs insertion index calculation
- Configuration validation
- Error mapping
- OAuth service behavior

## MCP Tool Tests

Test:

```text
gmail_create_draft
gmail_send_email
google_docs_append_content
```

Test both valid and invalid inputs.

## Integration Tests

Where practical, provide integration tests against Google APIs using a test Google account/project.

Integration tests should be separated from normal unit tests.

They should NOT require production credentials.

---

# 34. Testability

The implementation must allow Google API clients to be mocked.

For example:

```text
MockGmailClient
MockGoogleDocsClient
MockTokenStore
```

Tests should not require real Gmail or Google Docs access unless explicitly marked as integration tests.

---

# 35. Project Documentation

Create a comprehensive:

```text
README.md
```

The README must explain:

1. Project purpose
2. Architecture
3. Prerequisites
4. Google Cloud project setup
5. Enabling Gmail API
6. Enabling Google Docs API
7. OAuth configuration
8. Environment variables
9. Authentication setup
10. Running the MCP server
11. Connecting an MCP client
12. Available tools
13. Tool parameters
14. Example tool calls
15. Troubleshooting
16. Security considerations
17. Deployment instructions

---

# 36. Google Cloud Setup Documentation

Document the required Google Cloud configuration.

The documentation should explain how to:

1. Create/select a Google Cloud project.
2. Enable Gmail API.
3. Enable Google Docs API.
4. Configure OAuth consent screen.
5. Configure OAuth credentials.
6. Configure authorized redirect URIs.
7. Download/configure credentials.
8. Authenticate the MCP server.

The implementation should clearly distinguish:

```text
Development
```

from:

```text
Production
```

OAuth configuration.

---

# 37. Example MCP Tool Definitions

The MCP server should expose tools conceptually similar to:

### gmail_create_draft

```text
Creates a Gmail draft without sending it.
```

Input:

```json
{
  "to": ["recipient@example.com"],
  "cc": [],
  "bcc": [],
  "subject": "Subject",
  "body": "Email content",
  "isHtml": false
}
```

### gmail_send_email

```text
Sends an email using the authenticated Gmail account.
This operation has an external side effect and sends the email immediately.
```

Input:

```json
{
  "to": ["recipient@example.com"],
  "subject": "Subject",
  "body": "Email content",
  "isHtml": false
}
```

### google_docs_append_content

```text
Appends formatted content to the end of an existing Google Doc.
Existing document content is preserved.
```

Input:

```json
{
  "documentId": "GOOGLE_DOCUMENT_ID",
  "content": [
    {
      "type": "heading",
      "level": 2,
      "text": "Meeting Notes"
    },
    {
      "type": "paragraph",
      "text": "Discussion completed successfully."
    }
  ]
}
```

---

# 38. Response Design

Tool responses should be concise but useful to AI agents.

Successful response example:

```json
{
  "success": true,
  "operation": "gmail_create_draft",
  "draftId": "12345",
  "messageId": "67890"
}
```

Error response:

```json
{
  "success": false,
  "operation": "gmail_create_draft",
  "error": {
    "code": "AUTHENTICATION_REQUIRED",
    "message": "Google authentication is required."
  }
}
```

Responses must not contain OAuth secrets or unnecessary sensitive information.

---

# 39. Formatting Strategy for Google Docs

The implementation should establish a clear internal conversion layer:

```text
Structured Content
       |
       v
Document Formatting Model
       |
       v
Google Docs API Requests
```

Do not scatter formatting logic throughout the MCP tool implementation.

For example:

```text
GoogleDocsFormattingService
```

could convert:

```text
heading
paragraph
bold
italic
bulletList
numberedList
```

into appropriate Google Docs API batch update requests.

---

# 40. Google Docs Batch Updates

Where appropriate, use Google Docs API batch update functionality so that multiple document changes can be sent efficiently.

For example:

```text
Insert text
      ↓
Apply paragraph style
      ↓
Apply text style
      ↓
Create list formatting
```

The implementation must ensure indexes remain correct when multiple operations are performed.

---

# 41. Concurrency Considerations

The implementation should consider the possibility that multiple AI agents may use the MCP server simultaneously.

The architecture should avoid relying on mutable global state.

Authentication state must be handled safely.

Google Docs operations should be designed carefully to avoid corrupting or unexpectedly overwriting document content when concurrent modifications occur.

---

# 42. Rate Limiting

Google APIs have usage limits.

The server should provide an abstraction where rate limiting/retry policies can be introduced.

Do not implement aggressive retries.

Use appropriate exponential backoff for retryable Google API failures.

Do not blindly retry non-idempotent email-send operations.

---

# 43. Configuration Profiles

Support at least:

```text
development
production
```

The configuration mechanism should make it possible to use different:

- OAuth settings
- Token stores
- Logging levels
- Transport settings
- Security settings

without modifying source code.

---

# 44. Containerization

Provide a Dockerfile if practical.

The container must:

- Use a suitable minimal base image.
- Run as a non-root user where practical.
- Accept configuration through environment variables.
- Not contain secrets.
- Have a predictable startup command.

Example:

```text
docker build
docker run
```

instructions should be included in the README.

---

# 45. Deployment Readiness

The application should be designed so it can later be deployed to cloud environments such as:

- AWS
- Google Cloud
- Azure
- Kubernetes
- Docker-based infrastructure

Do not introduce cloud-provider-specific dependencies into the core MCP implementation unless explicitly required.

---

# 46. Project Structure

Use a clean project structure similar to:

```text
mcp-google-workspace-server/
│
├── src/
│   ├── server/
│   │   └── MCPServer
│   │
│   ├── tools/
│   │   ├── gmail/
│   │   │   ├── GmailCreateDraftTool
│   │   │   └── GmailSendEmailTool
│   │   │
│   │   └── google-docs/
│   │       └── GoogleDocsAppendContentTool
│   │
│   ├── services/
│   │   ├── GmailService
│   │   ├── GoogleDocsService
│   │   └── GoogleDocsFormattingService
│   │
│   ├── auth/
│   │   ├── GoogleOAuthService
│   │   └── TokenStore
│   │
│   ├── models/
│   │
│   ├── validation/
│   │
│   ├── errors/
│   │
│   └── config/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── mcp/
│
├── docs/
│
├── .env.example
├── Dockerfile
├── README.md
└── problemStatement.md
```

The exact structure can be adapted to the selected technology stack.

---

# 47. Technology Selection

Before implementation, inspect the existing project/repository if one is provided.

If no technology stack is specified, select a mature technology with:

- Strong MCP SDK support
- Strong Google API support
- Good OAuth support
- Good testing ecosystem
- Good production support

Possible choices include:

```text
TypeScript / Node.js
Python
Java
```

Prefer the technology that provides the most mature MCP SDK and cleanest implementation for this project.

Do NOT introduce unnecessary frameworks.

---

# 48. Implementation Instructions for the Coding Agent

The coding agent must follow this sequence.

## Phase 1 — Analyze

Before writing code:

1. Inspect the repository.
2. Identify the existing technology stack.
3. Identify existing build configuration.
4. Identify existing dependencies.
5. Check whether an MCP implementation already exists.
6. Check whether Google authentication already exists.
7. Avoid unnecessarily replacing existing architecture.

Provide a short implementation plan before making major changes.

---

## Phase 2 — Architecture

Design:

```text
MCP Server
   |
   +-- Gmail Tools
   |
   +-- Google Docs Tools
   |
   +-- Authentication
   |
   +-- Services
   |
   +-- Validation
   |
   +-- Error Handling
```

Keep the architecture modular.

---

## Phase 3 — Authentication

Implement Google OAuth.

Verify:

- Gmail access
- Google Docs access
- Token refresh
- Token persistence
- Authentication errors

---

## Phase 4 — Gmail

Implement:

```text
gmail_create_draft
gmail_send_email
```

Test both independently.

---

## Phase 5 — Google Docs

Implement:

```text
google_docs_append_content
```

Support structured formatting.

Verify that existing document content remains unchanged.

---

## Phase 6 — MCP Integration

Register all tools with the MCP server.

Verify that:

- Tool names are correct.
- Tool descriptions are AI-agent friendly.
- Schemas are valid.
- Invalid requests are rejected.
- Successful requests return structured responses.
- Errors are represented clearly.

---

## Phase 7 — Testing

Run:

```text
unit tests
MCP tool tests
integration tests where configured
build
lint
type checking
```

Fix all failures before considering the implementation complete.

---

# 49. Acceptance Criteria

The implementation is considered complete only when all of the following are satisfied.

### MCP

- [ ] MCP server starts successfully.
- [ ] MCP protocol is implemented using an appropriate SDK.
- [ ] Tools are discoverable by MCP clients.
- [ ] Tool schemas are valid.
- [ ] Tool descriptions are clear.

### Gmail

- [ ] Gmail OAuth works.
- [ ] `gmail_create_draft` creates a Gmail draft.
- [ ] Creating a draft does NOT send an email.
- [ ] `gmail_send_email` sends an email.
- [ ] Invalid recipient addresses are rejected.
- [ ] Gmail API failures are handled.
- [ ] Authentication failures are handled.
- [ ] Email content is not logged.

### Google Docs

- [ ] Google Docs OAuth works.
- [ ] `google_docs_append_content` accepts a valid document ID.
- [ ] Content is appended rather than replacing existing content.
- [ ] Formatting is applied correctly.
- [ ] Headings are supported.
- [ ] Paragraphs are supported.
- [ ] Basic text styling is supported.
- [ ] Lists are supported if included in the implemented schema.
- [ ] Invalid document IDs are handled correctly.

### Security

- [ ] No credentials are hard-coded.
- [ ] Secrets are not logged.
- [ ] Tokens are securely stored.
- [ ] Least-privilege scopes are used.
- [ ] Sensitive information is not returned to MCP clients.

### Quality

- [ ] Unit tests exist.
- [ ] MCP tool tests exist.
- [ ] Integration tests are documented.
- [ ] README is complete.
- [ ] `.env.example` exists.
- [ ] Docker support is provided where practical.
- [ ] Application can be configured without source-code changes.

---

# 50. Future Extensibility

The architecture should allow future tools to be added without redesigning the server.

Potential future Gmail tools:

```text
gmail_search_messages
gmail_get_message
gmail_reply_to_message
gmail_forward_message
gmail_list_drafts
gmail_delete_draft
```

Potential future Google Docs tools:

```text
google_docs_get_document
google_docs_insert_content
google_docs_replace_content
google_docs_update_formatting
google_docs_create_document
```

Potential future Google Workspace integrations:

```text
Google Drive
Google Sheets
Google Calendar
Google Meet
```

These should be implemented as additional MCP tools/services rather than modifying the existing Gmail/Google Docs functionality.

---

# 51. Important Design Principle

The MCP server is an **integration server**, not an AI agent.

It should NOT:

- Decide what email should be written.
- Decide whether an email should be sent based on business logic.
- Generate email content using an LLM.
- Decide what content belongs in a Google Doc.
- Maintain conversational memory.
- Implement agent-specific workflows.

Instead:

```text
AI Agent
   |
   | decides what to do
   v
MCP Server
   |
   | executes requested operation
   v
Google Workspace
```

The AI agent decides **what action is required**.

The MCP server securely and reliably performs the action.

---

# 52. Final Expected Result

At the end of implementation, there should be a reusable MCP server that any compatible AI agent can connect to and discover tools similar to:

```text
gmail_create_draft
gmail_send_email
google_docs_append_content
```

A generic AI agent should be able to perform workflows such as:

```text
User
 |
 | "Draft an email summarizing today's project status"
 v
AI Agent
 |
 | calls gmail_create_draft
 v
MCP Server
 |
 v
Gmail
```

and:

```text
User
 |
 | "Append these meeting notes to my project document"
 v
AI Agent
 |
 | calls google_docs_append_content
 v
MCP Server
 |
 v
Google Docs
```

The MCP server should remain completely independent of the identity, implementation, or framework of the AI agent using it.

The final system should therefore be treated as a **Generic Google Workspace MCP Server**, with Gmail and Google Docs as the first supported integrations.

---

## Enhancements

### 2026-12-01 — Gmail attachments

**Need:** Send files (e.g. a SARIF report) by email, which the original text-only `gmail_send_email` could not do.

**Change:** `gmail_send_email` and `gmail_create_draft` now accept optional attachments (filename, MIME type, base64 content), validated for count (10), total size (15 MB) and filename safety. Calls without attachments behave as before. No new Gmail permissions are required.

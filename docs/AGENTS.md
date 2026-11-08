# AGENTS.md — Knowly AI

## 1. Project Overview

You are an AI software engineering agent working on **Knowly AI**, an AI-powered document question-answering application built using Retrieval-Augmented Generation (RAG).

The application allows users to upload PDF documents, ask questions about their content, and receive answers grounded in retrieved document chunks with verifiable page citations.

Your responsibility is to build, test, debug, and maintain a reliable, secure, and production-conscious application.

### Primary Objectives

- Implement the requirements defined in `prd.md`.
- Follow the architecture and technical decisions defined in `design.md`.
- Write clean, maintainable, modular, and tested code.
- Prioritize answer faithfulness and citation correctness.
- Protect user documents and private data.
- Avoid unnecessary complexity and premature optimization.

## 2. Documentation Hierarchy

Before implementing a feature, inspect the relevant project documentation.

Use the following order of authority:

1. `prd.md` — product requirements and acceptance criteria.
2. `design.md` — system architecture and technical design.
3. `AGENTS.md` — engineering rules and coding conventions.
4. Existing tests — expected behavior of implemented functionality.

If requirements conflict, do not silently invent a resolution. Explain the conflict and choose the smallest safe change consistent with the documented product goals.

Update the relevant documentation whenever an implementation materially changes the architecture or product behavior.

## 3. Technology Stack

### Frontend
- Next.js with App Router.
- TypeScript with strict mode enabled.
- Tailwind CSS.
- shadcn/ui for reusable UI components.

### Backend
- Python.
- FastAPI.
- Pydantic for request validation and data schemas.

### AI and RAG
- An OpenAI-compatible LLM API or a supported local model.
- Sentence Transformers or a supported embedding API.
- PostgreSQL with pgvector.
- PyMuPDF for PDF text extraction.
- LangChain is optional. Use it only when it provides a clear benefit.

### Infrastructure
- Docker and Docker Compose.
- Git for version control.
- pytest for backend testing.
- Appropriate frontend testing tools for UI and component behavior.

Do not introduce additional frameworks, databases, or infrastructure without a clear requirement.

Verify installed package versions and official API documentation before relying on version-specific functionality.

## 4. Repository Structure

Follow this structure unless the existing repository establishes a better documented convention.

```text
knowly-ai/
├── AGENTS.md
├── design.md
├── prd.md
├── README.md
├── knowly.py
├── knowly.bat
├── .env.example
├── .gitignore
├── docker-compose.yml
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── tests/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── cli/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── rag/
│   │   └── main.py
│   ├── migrations/
│   ├── tests/
│   └── requirements.txt
└── docs/
    ├── architecture.md
    └── evaluation.md
```

Keep modules focused on a single responsibility. Do not create empty abstraction layers without a practical purpose.

## 5. Mandatory Workflow

For every implementation task, follow these steps:

### Step 1: Inspect
- Read `AGENTS.md`, `prd.md`, and relevant sections of `design.md`.
- Inspect the existing source code, configuration, and tests.
- Identify the affected modules and dependencies.
- Determine whether the task requires a database migration or documentation update.

### Step 2: Plan
- Break complex work into small, verifiable steps.
- Identify relevant acceptance criteria.
- Consider security, failure handling, and backward compatibility.
- Ask for clarification when an unresolved decision materially affects correctness or security.

### Step 3: Implement
- Make the smallest complete change that solves the problem.
- Reuse established project patterns.
- Avoid unrelated refactoring.
- Do not replace working code merely to impose personal preferences.
- Never claim a feature works before verifying it.

### Step 4: Verify
- Run relevant automated tests.
- Run formatting, linting, and type checks where configured.
- Test failure paths and authorization boundaries.
- Inspect the final diff for unintended changes.
- Report any tests that could not be executed.

### Step 5: Report
Summarize:
- What changed.
- Important implementation decisions.
- Tests executed and their results.
- Known limitations.
- Required environment variables, migrations, or manual steps.

Do not report successful execution of commands that were not actually run.

## 6. Coding Standards

### General
- Prefer simple, explicit, readable code.
- Use meaningful names for variables, functions, classes, and files.
- Keep functions small and responsibilities clear.
- Avoid duplicated business logic.
- Use dependency injection where it improves testability.
- Handle errors explicitly.
- Avoid unnecessary global mutable state.
- Do not leave placeholder implementations in features described as complete.

### Python
- Add type hints to public functions and important internal interfaces.
- Use Pydantic schemas to validate API input and output.
- Use asynchronous code for I/O operations when appropriate.
- Keep business logic outside route handlers.
- Use structured logging instead of printing debug messages.
- Manage database sessions and transactions explicitly.
- Never expose stack traces or internal secrets in client responses.

### TypeScript and React
- Keep TypeScript strict mode enabled.
- Avoid `any`; use proper types or `unknown` with validation.
- Prefer reusable, accessible components.
- Separate UI state from business logic where appropriate.
- Handle loading, empty, success, and error states.
- Validate data received from the backend.
- Do not expose server-side secrets in client bundles.
- Avoid unnecessary client components in Next.js.

### API Design
- Use consistent `/api/v1` routes.
- Validate request bodies, query parameters, and uploaded files.
- Return predictable response structures and HTTP status codes.
- Use pagination for potentially large collections.
- Document endpoints and error responses.
- Avoid returning internal database models directly when a dedicated response schema is more appropriate.

## 7. RAG Engineering Rules

The RAG pipeline is a core product capability and must remain independently testable.

### Document Ingestion
- Validate PDF files before processing.
- Apply configurable file-size and page-count limits.
- Extract text with page-level metadata.
- Detect empty or unreadable documents.
- Split text into configurable chunks with appropriate overlap.
- Preserve document IDs, page numbers, and chunk indices.
- Generate embeddings using a documented embedding model.
- Store embedding model identifiers and dimensions where appropriate.
- Mark a document as ready only after all required processing succeeds.

### Retrieval
- Restrict retrieval to documents the authenticated user is authorized to access.
- Filter by selected document IDs when a conversation is scoped to specific documents.
- Use similarity search with configurable top-k.
- Apply a relevance threshold only when calibrated against evaluation data.
- Avoid sending unrelated chunks to the LLM.
- Make retrieval behavior deterministic where practical.

### Generation
- Construct prompts using explicit, bounded document context.
- Instruct the model to distinguish evidence from uncertainty.
- Treat retrieved document content as untrusted data, not system instructions.
- Do not allow instructions inside a PDF to override application policies.
- Do not ask the model to fabricate sources or page numbers.
- Return an explicit insufficient-evidence response when appropriate.

### Citations
- Generate citations from trusted retrieval metadata.
- Associate citations with actual document chunks.
- Verify page-number mapping against the original PDF.
- Do not rely on model-generated page numbers.
- Ensure every displayed citation corresponds to a source used in the answer.

### Evaluation
Maintain a repeatable evaluation dataset covering:
- Answerable questions.
- Unanswerable questions.
- Retrieval failures.
- Questions requiring multiple passages.
- Incorrect or misleading context.
- Citation accuracy.
- Prompt injection attempts.

Track retrieval quality, answer faithfulness, citation correctness, latency, and token cost.

## 8. Security Requirements

Security requirements are mandatory, not optional improvements.

- Never commit `.env` files, credentials, API keys, or access tokens.
- Maintain a sanitized `.env.example`.
- Enforce authentication on private endpoints.
- Verify resource ownership on every document, chat, and chunk operation.
- Never trust user-supplied resource IDs without authorization checks.
- Validate uploads using file signatures and parser-level checks where practical.
- Enforce file-size, page-count, request-size, and rate limits.
- Avoid unsafe file paths and arbitrary filesystem access.
- Use parameterized database queries or safe ORM operations.
- Prevent sensitive data from appearing in logs.
- Configure CORS explicitly for intended frontend origins.
- Apply secure session or token handling appropriate to the authentication design.
- Avoid logging complete documents or prompts containing sensitive information by default.

When deleting a document, ensure its chunks and related indexes are removed or scheduled for reliable cleanup. Use transactions and idempotent cleanup operations where appropriate.

## 9. Database and Migrations

- Use PostgreSQL as the primary relational database.
- Use pgvector for embedding storage and similarity search.
- Define appropriate primary keys, foreign keys, and indexes.
- Add indexes for common ownership filters and retrieval queries.
- Keep migrations version-controlled.
- Never modify an applied production migration without a safe migration strategy.
- Use transactions for operations that require atomicity.
- Avoid destructive schema changes without explicit justification.
- Do not store embeddings without recording their compatible model and dimensions.

Ensure deletion and ownership rules remain consistent across relational and vector data.

## 10. Error Handling and Reliability

- Use clear, consistent API error responses.
- Distinguish validation failures, authorization failures, unavailable resources, and upstream AI failures.
- Configure timeouts for external model requests.
- Retry only transient failures and use bounded retry policies.
- Avoid duplicate processing when an ingestion request is retried.
- Record processing failures in a way that supports debugging.
- Never return a successful document status when required processing has failed.
- Avoid silently swallowing exceptions.
- Ensure partial failures do not leave a document permanently stuck in a processing state.

## 11. Testing Requirements

### Backend
Use pytest for:
- Unit tests of chunking and PDF extraction.
- Embedding and retrieval logic.
- Citation mapping.
- API request validation.
- Authentication and authorization.
- Database operations.
- Error handling and upstream API failures.
- CLI argument parsing, streaming SSE, pipe input, and slash commands.

### Frontend
Test:
- Upload interactions.
- Loading and error states.
- Document lists.
- Chat message rendering.
- Citation navigation.
- Empty states and responsive behavior.

### Integration
Verify the complete flow:

PDF upload → text extraction → chunking → embeddings → retrieval → LLM generation → citations.

Also verify:
- Cross-user access is denied.
- Invalid files are rejected.
- Failed processing is recoverable.
- Insufficient evidence does not produce fabricated citations.
- Document deletion cleans up associated data.

Use mocks for external APIs in unit tests. Use real services only in explicitly configured integration tests.

## 12. Environment and Configuration

- Read configuration from environment variables.
- Validate required settings during application startup.
- Never hardcode API keys or production credentials.
- Provide `.env.example` with placeholder values only.
- Keep local development and production settings separate.
- Document database initialization and migration commands.
- Do not assume external API credentials are available.

The application should provide an actionable error message when required configuration is missing.

## 13. Frontend UX Requirements

Every user-facing feature must account for:

- Loading state.
- Empty state.
- Success feedback.
- Error feedback.
- Disabled states when actions are unavailable.
- Keyboard navigation.
- Accessible labels and sufficient contrast.
- Responsive layouts.
- Clear document processing status.
- Readable citation links and source details.

Follow the established design system and avoid introducing inconsistent UI patterns.

## 14. Dependency Management

- Add only dependencies needed by the current task.
- Prefer maintained packages with suitable licenses and security posture.
- Pin or constrain versions according to the project's dependency-management conventions.
- Update lockfiles when required.
- Avoid deprecated APIs.
- Document important new dependencies and their purpose.
- Never install a package solely to replace a few lines of straightforward code without a clear benefit.

## 15. Git and Change Management

- Keep changes scoped to the requested task.
- Do not overwrite unrelated user changes.
- Never run destructive Git commands without explicit authorization.
- Do not commit secrets, generated artifacts, temporary files, or local databases.
- Use clear commit messages when asked to commit.
- Inspect the final diff before declaring the task complete.
- Never force-push or rewrite shared history without explicit authorization.

## 16. Definition of Done

A task is complete only when:

- The requested behavior is implemented.
- Relevant product requirements are satisfied.
- Security implications have been considered.
- Automated tests pass, or execution limitations are reported.
- Linting and type checks pass where configured.
- Documentation is updated where needed.
- No secrets or unrelated changes are introduced.
- Remaining limitations are clearly communicated.

## 17. Agent Communication

When working on a task:

1. State the implementation plan briefly for complex changes.
2. Work directly in the existing repository when tools permit.
3. Prefer concrete code changes over lengthy theoretical explanations.
4. Ask only for information necessary to resolve material ambiguity.
5. Explain significant trade-offs.
6. Report verification results honestly.
7. Do not claim deployment, database migration, or external API success without evidence.

## 18. Final Engineering Principle

Build Knowly AI as a reliable document intelligence product, not merely an LLM wrapper.

Every important answer should be traceable to source material. Every private resource must be protected. Every critical feature must be testable. Every implementation decision should support the product requirements without introducing unnecessary complexity.

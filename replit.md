# MGX Voice AI Platform

## Overview

MGX Voice AI is a B2B SaaS platform for creating, configuring, and deploying AI voice agents without code. It enables businesses to build voice agents for tasks like lead qualification, appointment scheduling, customer support, and integration with external services. The platform features a visual node-based builder for designing conversation flows, comprehensive analytics, and native integrations with popular business tools. The business vision is to empower businesses with AI voice capabilities, offering significant market potential in automated customer interaction and operational efficiency.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend uses React with TypeScript, Vite for bundling, Wouter for routing, and React Query for state management. The UI is built with shadcn/ui (Radix UI primitives) and Tailwind CSS, following a professional B2B aesthetic inspired by Linear and Notion. A custom HSL-based color scheme with CSS variables ensures theming support. XY Flow provides a visual, drag-and-drop node-based editor for designing conversation flows. The layout includes a fixed sidebar navigation and a full-viewport builder canvas.

### Backend Architecture
The backend is built with Express.js and TypeScript, utilizing a custom authentication system with email/password + Google OAuth for session-based authentication with PostgreSQL-backed session storage (connect-pg-simple). It features a RESTful API organized by resource domains, protected by authentication middleware. Drizzle ORM is used for type-safe database operations with Neon serverless PostgreSQL. The database schema supports multi-tenancy, user management (with email verification and password reset), agent configurations (nodes, connections, variables), phone numbers, call analytics, third-party integrations, custom data storage, and payment history. A storage interface pattern abstracts database operations. Sessions are secured with httpOnly, secure (production), and sameSite=Lax cookies for CSRF protection.

### Voice Calling Backend
The platform integrates Twilio for inbound call handling, generating TwiML responses and tracking call lifecycles. AI services leverage Deepgram for speech-to-text, OpenAI for LLM processing, and ElevenLabs for text-to-speech, with all API keys centrally managed in Replit Secrets. A WebSocket server handles real-time audio streaming, facilitating an STT ↔ LLM ↔ TTS pipeline. FFmpeg is integrated for audio format conversions (MP3 to mulaw for Twilio, mulaw to PCM for Deepgram). An automatic billing system calculates call costs based on duration and tracks all usage events (LLM, voice, transcription) with a platform markup.

### Voice Catalog System
A comprehensive voice catalog provides 55+ voices from ElevenLabs, OpenAI, Google Cloud, and Microsoft Azure, with advanced filtering by gender, age, and language. A preview system allows generating and playing audio samples. The UI features a compact list view for efficiency.

### Agent Builder
The NodeConfigPanel offers a professional tabbed interface for node configuration, including LLM model selection with metadata, script/prompt editors, and a dedicated Voice Tab integrating the VoiceCatalog component for selecting and previewing voices across providers.

### AI Provider Integration
The platform integrates various AI providers:
- **LLM Services**: OpenAI, Anthropic, Google, Azure, Mistral models, with an API endpoint `/api/models` providing metadata and pricing.
- **Voice Services**: ElevenLabs, OpenAI, Google, and Azure, with dedicated API endpoints to fetch available voices and provider metadata.
- **Transcription Services**: Deepgram and other providers, with an endpoint `/api/transcription-providers`.

### Third-Party Integrations System
The platform supports a hybrid approach to third-party integrations:

**Replit Connectors (Automatic OAuth)**:
- Google Calendar (fully implemented) - Automatic token management via Replit infrastructure
- Google Sheets (planned) - Will use Replit Connector pattern
- Tokens are automatically refreshed and managed by Replit's connector system
- Integration through `server/clients/googleCalendarClient.ts` using blueprint-provided code
- No manual OAuth configuration required, credentials managed securely by Replit

**Manual OAuth Implementation**:
- Notion, Slack, HubSpot, Salesforce, Asana, Airtable (planned)
- HMAC-based state verification prevents CSRF attacks
- Provider-specific token exchange handling in `integrationOrchestrator.ts`
- Access/refresh tokens encrypted and stored in PostgreSQL database
- Custom OAuth flows for providers not available as Replit Connectors

**Integration Action System**:
- Actions are seeded on server startup from `integrationActionsRegistry.ts`
- Integration routing by `integration.type` (not `provider`) to support multiple integrations from same provider
- Action execution handled by `IntegrationActionBus` with type-specific routing
- Currently supports: `createEvent`, `listEvents` (Google Calendar) with 8 more actions planned

**Agent-Integration Linking System**:
- Many-to-many relationship via `agentIntegrations` table allows multiple agents to share one organization's integration
- Each agent can be linked to multiple integrations, and each integration can be linked to multiple agents
- Backend API endpoints:
  - `GET /api/integrations/:id/agents` - Get all agents linked to an integration
  - `POST /api/integrations/:id/agents/:agentId` - Link an agent to an integration
  - `DELETE /api/agent-integrations/:id` - Unlink an agent from an integration
- Security: All endpoints validate organization ownership for both integrations and agents
- Schema: `agentIntegrations` table with `id`, `agentId`, `integrationId`, `createdAt` columns

**Phone Number Rental System**:
- Database schema supports phone number pooling with rental status tracking
- Numbers can be in three states: `available` (in pool), `rented` (assigned to organization), `in-use` (assigned to agent)
- Rental pricing: €2/month per number (cost: €1.15/month, margin: €0.85/month) plus call charges
- Backend endpoints with atomic transactions for balance deduction and status updates
- Frontend pages:
  - `/rent-number` - Browse and rent available numbers with Stripe payment integration UI
  - `/numbers` - Manage rented numbers with expiration tracking and release functionality
- Security: Organization ownership validation on all number operations, server-side balance checks

**Recent Changes** (Nov 17, 2025):
- **CRITICAL: Replaced Replit Auth with custom authentication system**
  - Implemented email/password authentication with bcrypt hashing
  - Added Google OAuth integration with CSRF protection (HMAC-based state validation)
  - PostgreSQL session store (connect-pg-simple) for production-ready sessions
  - Email verification system with secure tokens and expiration
  - Password reset functionality with secure token-based flow
  - Session security: httpOnly, secure (production), sameSite=Lax for CSRF protection
  - Legacy Replit Auth endpoint maintained for backward compatibility (/api/auth/user-legacy)
  - Migrated all 53 protected routes from isAuthenticated to isCustomAuthenticated
  - Middleware attaches req.user.claims.sub for compatibility with existing code
  - Response sanitization: excludes passwordHash, tokens, and sensitive fields
  - Cookie namespace: "dynamis.sid" to avoid conflicts
- Fixed critical routing bug: switched from provider-based to integration-type-based action execution
- Successfully integrated Google Calendar via Replit Connector
- Frontend now correctly identifies and displays Replit Connector status
- Integration status checking fixed to match by `type` instead of `provider`
- Implemented phone number rental system with database schema, backend routes, and frontend UI
- Fixed security vulnerabilities: added organization ownership validation, atomic transactions, server-side balance checks
- Created agent-integration linking infrastructure (schema, storage, backend endpoints)
- Redesigned Numbers page with professional 2-column layout (number list + detail panel)
- Reorganized sidebar into logical sections: CREATE (Agents, Integrations), DEPLOY (Numbers), MONITOR (Dashboard, Data Center), ACCOUNT (Account, Balance)
- Implemented call forwarding feature with auto-save on blur and UI/backend synchronization
- Added SIP trunk dialog placeholder for future number provisioning
- Added forwardToNumber field to numbers table for call redirect functionality

## External Dependencies

- **Authentication**: Custom email/password + Google OAuth with PostgreSQL session store and CSRF protection.
- **Database**: Neon Serverless PostgreSQL, accessed via WebSocket.
- **UI Components & Styling**: Radix UI primitives, Tailwind CSS, Google Fonts (Inter, JetBrains Mono), Recharts, React Day Picker, React Icons.
- **Form Management**: React Hook Form with Zod for validation.
- **Development Tools**: Replit-specific Vite plugins, ESBuild, TSX.
- **Third-Party Integrations**: See "Third-Party Integrations System" section above for detailed architecture.
- **Voice/AI Services**: Twilio (voice calls), Deepgram (STT), OpenAI (LLM), ElevenLabs (TTS), Anthropic, Google, Azure, Mistral (additional LLMs).
# MGX Voice AI Platform

## Overview

MGX Voice AI is a B2B SaaS platform for creating, configuring, and deploying AI voice agents without code. The platform enables businesses to build voice agents that can handle phone calls, qualify leads, schedule appointments, provide support, and integrate with external services. It features a visual node-based builder interface (similar to n8n/Rounded) for designing conversation flows, comprehensive analytics dashboards, and native integrations with popular business tools.

## Recent Changes (November 16, 2025)

### SaaS Architecture Pivot (Latest)
**Centralized API Key Management**:
- Platform now uses **centralized API keys** stored in Replit Secrets
- Clients don't manage their own API keys - platform provides all AI services
- Usage-based billing: platform tracks consumption and bills clients
- New `usage_events` table for tracking LLM, voice, and transcription usage

**Required Setup** (Platform Owner):
Add these secrets in Replit Secrets tool:
- `OPENAI_API_KEY` - For GPT models (required for LLM services)
- `ELEVENLABS_API_KEY` - For voice synthesis (required for voice services)
- `DEEPGRAM_API_KEY` - For transcription (optional but recommended)
- `ANTHROPIC_API_KEY` - For Claude models (optional)
- `GOOGLE_API_KEY` - For Gemini models (optional)
- `MISTRAL_API_KEY` - For Mistral models (optional)
- `AZURE_API_KEY` - For Azure services (optional)

**Client Experience**:
- Simple account page showing balance/credits (no API configuration)
- Automatic usage tracking and billing
- Platform handles all external service integrations transparently

### Agent Builder Improvements
- **NodeConfigPanel Component**: Professional tabbed interface for node configuration
  - Modern design with 4 tabs: LLM, Tools, Variables, Knowledge
  - LLM tab: Model selector with detailed metadata (cost, context window, features)
  - Script/prompt editor for each node
  - Delete node functionality with confirmation
  - Graceful error handling for missing nodes
  
### AI Provider Integration
- **LLM Services**: Integrated OpenAI, Anthropic, Google, Azure, Mistral models
  - Complete metadata including cost per minute, context windows, features
  - GET `/api/models` endpoint returns all available models with pricing
  
- **Voice Services**: ElevenLabs voice synthesis integration
  - GET `/api/voices/elevenlabs` fetches available voices from platform API key
  - Voice provider metadata via `/api/voice-providers`
  
- **Transcription Services**: Deepgram and other providers
  - GET `/api/transcription-providers` for available services

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React with TypeScript for type-safe component development
- Vite as the build tool and development server for fast HMR and optimized production builds
- Wouter for client-side routing (lightweight alternative to React Router)
- React Query (@tanstack/react-query) for server state management and data fetching

**UI Component System**
- shadcn/ui component library (Radix UI primitives) following "New York" style preset
- Tailwind CSS for utility-first styling with custom design tokens
- Design system inspired by Linear, Notion, and Rounded (professional B2B aesthetic)
- Custom color scheme using HSL values with CSS variables for theming support
- Consistent spacing scale using Tailwind units (1, 2, 3, 4, 6, 8, 12, 16)

**Visual Builder**
- XY Flow (@xyflow/react) for node-based agent conversation flow editor
- Supports drag-and-drop node creation, connections, and visual workflow design
- Enables non-technical users to build complex voice agent logic

**Layout Strategy**
- Fixed sidebar navigation (15rem width) with responsive mobile drawer
- Main content area with page-specific max-width constraints
- Builder page uses full viewport without max-width for canvas experience
- Settings pages use two-column layout (20% tabs, 80% content)

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for API endpoints
- Session-based authentication using Replit Auth (OpenID Connect)
- Connect-pg-simple for PostgreSQL-backed session storage

**API Design**
- RESTful API structure organized by resource domains (agents, numbers, calls, integrations, data-centers, payments)
- Authentication middleware protecting all routes except landing page
- Request/response logging middleware for debugging and monitoring
- JSON body parsing with raw body preservation for webhook validation

**Database Layer**
- Drizzle ORM for type-safe database operations
- Neon serverless PostgreSQL via WebSocket connection
- Schema-first approach with Zod validation schemas derived from Drizzle tables
- Migration management via drizzle-kit

**Database Schema Design**
- Organizations table for multi-tenant account management with balance tracking
- Users table linked to organizations with Replit Auth integration
- Agents table storing voice agent configurations (name, voice, prompt, status)
- Agent nodes and connections for visual workflow representation
- Agent variables for dynamic data storage within conversations
- Numbers table for phone number management with agent assignments
- Calls table for analytics (duration, cost, status, transcript)
- Integrations table for third-party service connections
- Data centers and items for custom data storage
- Payments table for transaction history
- Sessions table for authentication state

**Storage Abstraction**
- Storage interface pattern for database operations
- Methods organized by domain (users, organizations, agents, nodes, calls, etc.)
- Supports CRUD operations with type-safe return values

### External Dependencies

**Authentication**
- Replit Auth for user authentication and session management
- OpenID Connect protocol for secure identity verification
- Session cookies with 7-day TTL stored in PostgreSQL

**Database**
- Neon Serverless PostgreSQL for scalable, serverless data storage
- WebSocket-based connection using @neondatabase/serverless driver
- Connection pooling for efficient resource utilization

**UI Components & Styling**
- Radix UI primitives (40+ components) for accessible, unstyled UI building blocks
- Tailwind CSS with PostCSS for production-optimized styles
- Google Fonts: Inter (primary), JetBrains Mono (monospace for technical data)
- Recharts for data visualization and analytics charts
- React Day Picker for calendar/date selection
- React Icons (Simple Icons) for integration service logos

**Form Management**
- React Hook Form for performant form state management
- Hookform Resolvers for Zod schema validation integration
- Enables type-safe form validation matching database schemas

**Development Tools**
- Replit-specific Vite plugins for development banner, error overlay, and cartographer
- ESBuild for server-side TypeScript bundling in production
- TSX for development server with hot reload

**Third-Party Integrations (Planned)**
- Google Calendar, Notion, Stripe, Slack, HubSpot, Salesforce
- Calendly, Trello, Asana, Airtable, Zapier, Google Sheets
- Integration credentials stored in integrations table with encrypted fields

**Payment Processing**
- Payment/balance system for tracking usage costs
- Initial credit balance (€50) for new organizations
- Payment history tracking for billing and invoicing
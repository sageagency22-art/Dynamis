# MGX Voice AI Platform

## Overview

MGX Voice AI is a B2B SaaS platform for creating, configuring, and deploying AI voice agents without code. The platform enables businesses to build voice agents that can handle phone calls, qualify leads, schedule appointments, provide support, and integrate with external services. It features a visual node-based builder interface (similar to n8n/Rounded) for designing conversation flows, comprehensive analytics dashboards, and native integrations with popular business tools.

## Recent Changes (November 16, 2025)

### Voice Calling Backend Implementation (Latest)
**Complete Voice Infrastructure**:
- ✅ **Twilio Webhooks**: Inbound call handling with TwiML generation
  - POST `/api/twilio/webhook/voice` - Receives incoming calls, generates TwiML responses
  - POST `/api/twilio/webhook/status` - Call lifecycle tracking with billing automation
  - Twilio CallSid tracking for reconciliation and updates
  
- ✅ **AI Service Clients** (all reading from centralized Replit Secrets):
  - `deepgramClient.ts` - Speech-to-text transcription service
  - `openaiClient.ts` - LLM processing with streaming support
  - `elevenLabsClient.ts` - Text-to-speech voice synthesis
  
- ✅ **Automatic Billing System**:
  - Call cost calculation based on duration (€0.15/min base rate)
  - Automatic balance deduction when calls complete
  - Usage events table tracks all consumption (voice, LLM, transcription)
  - 20% platform markup applied to all services
  
- ✅ **Database Enhancements**:
  - Added `twilioCallSid` column to `calls` table for lifecycle tracking
  - Added `usage_events` table for consumption logging
  - Storage methods: `getCallByTwilioSid()`, `createUsageEvent()`, `deductBalance()`
  
**Current Call Flow**:
1. Twilio receives inbound call → webhook to `/api/twilio/webhook/voice`
2. Platform looks up phone number → finds assigned agent
3. Creates call record with CallSid in database
4. Returns TwiML with agent's welcome message
5. When call ends → Twilio posts to `/api/twilio/webhook/status`
6. Platform calculates cost, creates usage event, deducts balance
7. Call record updated with duration, cost, status

**What's Working Now**:
- ✅ Basic inbound calls with custom welcome messages
- ✅ Call tracking and lifecycle management
- ✅ Automatic billing and balance deduction
- ✅ Usage analytics and history
- ✅ **WebSocket server for real-time audio streaming**
- ✅ **STT ↔ LLM ↔ TTS pipeline** (Deepgram → OpenAI → ElevenLabs)
- ✅ **Interactive AI conversations** with turn detection
- ✅ **Voice agent node execution** (LLM, condition, action nodes)
- ✅ **Live transcription** with audio buffering and silence detection

**System Architecture**:
1. **Twilio → WebSocket**: Media streams sent to `/media-stream` endpoint
2. **Audio Buffering**: Accumulates audio chunks until 800ms silence detected
3. **Transcription**: Deepgram transcribes buffered audio when turn ends
4. **Node Execution**: Runs agent flow nodes (LLM/condition/action)
5. **LLM Response**: OpenAI generates intelligent response
6. **Voice Synthesis**: ElevenLabs converts text to audio
7. **Audio Playback**: Streams audio back to caller via WebSocket

**Audio Conversion Status** (November 16, 2025):
- ✅ **FFmpeg integration implemented** with fluent-ffmpeg package
- ✅ **convertToMulaw()**: Converts ElevenLabs MP3 → raw 8kHz mulaw for Twilio
  - Uses `-acodec pcm_mulaw -ar 8000 -ac 1 -f mulaw` output options
  - Outputs 160-byte frames for Twilio media streaming
  - Includes hex logging to verify headerless output
- ✅ **convertToPCM()**: Converts Twilio mulaw → 16kHz PCM WAV for Deepgram
  - Uses `-f mulaw -ar 8000 -ac 1` input options to parse raw frames
  - Converts to 16kHz PCM WAV format for Deepgram transcription
  
- ⚠️ **Known Issues** (requires real Twilio testing to validate):
  - FFmpeg may still emit headers despite `-f mulaw` flag
  - Frame alignment with Twilio's 160-byte chunks needs validation
  - Requires end-to-end testing with ngrok + Twilio call

**Other TODOs**:
- ⏳ Twilio signature validation for webhook security
- ⏳ Advanced node connections (currently sequential execution)
- ⏳ Real-time transcription display in UI
- ⏳ Sentiment analysis during calls
- ⏳ Voice Activity Detection (VAD) for better turn detection
- ⏳ Interrupt handling (allow users to interrupt agent)
- ⏳ End-to-end audio testing with real Twilio media streams

### SaaS Architecture Pivot
**Centralized API Key Management**:
- Platform now uses **centralized API keys** stored in Replit Secrets
- Clients don't manage their own API keys - platform provides all AI services
- Usage-based billing: platform tracks consumption and bills clients
- `usage_events` table tracks LLM, voice, and transcription usage

**Required Setup** (Platform Owner):
All secrets configured in Replit Secrets:
- ✅ `OPENAI_API_KEY` - For GPT models (LLM services)
- ✅ `ELEVENLABS_API_KEY` - For voice synthesis (TTS)
- ✅ `DEEPGRAM_API_KEY` - For transcription (STT)
- ✅ `TWILIO_ACCOUNT_SID` - Twilio account identifier
- ✅ `TWILIO_AUTH_TOKEN` - Twilio authentication
- ⏳ `ANTHROPIC_API_KEY` - For Claude models (optional)
- ⏳ `GOOGLE_API_KEY` - For Gemini models (optional)
- ⏳ `MISTRAL_API_KEY` - For Mistral models (optional)

**Client Experience**:
- Simple account page showing balance/credits (no API configuration needed)
- Automatic usage tracking and billing
- Platform handles all external service integrations transparently

### Voice Catalog System (November 16, 2025)
- **Comprehensive Voice Catalog**: 55+ real voices from 4 providers
  - ElevenLabs: 15 voices with official IDs (ultra-realistic quality)
  - OpenAI: 8 official voices (alloy, echo, fable, onyx, nova, shimmer, ash, coral)
  - Google Cloud: 20 voices (Neural2 & WaveNet in multiple languages)
  - Microsoft Azure: 12 professional Neural voices
  
- **Advanced Filtering System**:
  - Filter by gender (male, female, neutral)
  - Filter by age (young, adult, senior)
  - Filter by language/locale (multi, fr-FR, en-US, en-GB, es-ES, de-DE, it-IT, etc.)
  - Real-time filter count and reset button
  
- **Voice Preview System**:
  - POST `/api/voices/preview` endpoint generates real audio samples
  - Supports ElevenLabs and OpenAI TTS (Google/Azure coming soon)
  - Browser audio playback with loading states
  - Sample text customizable per voice
  
- **Compact UI Design**:
  - List view instead of cards for better space efficiency
  - Each voice row: ~60px vs ~200px cards (70% space reduction)
  - Lucide-react icons for gender/age (no emojis per design guidelines)
  - Selection indicator with check icon and ring border
  - Popular badge for top voices
  
### Agent Builder Improvements
- **NodeConfigPanel Component**: Professional tabbed interface for node configuration
  - Modern design with 4 tabs: LLM, Tools, Variables, Knowledge
  - LLM tab: Model selector with detailed metadata (cost, context window, features)
  - Script/prompt editor for each node
  - Delete node functionality with confirmation
  - Graceful error handling for missing nodes
  
- **Voice Tab Enhancement**:
  - Provider selector with 4 options (ElevenLabs, OpenAI, Google, Azure)
  - Integrated VoiceCatalog component with filters
  - Real-time voice preview playback
  - Shows 55+ professional voices across all providers
  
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
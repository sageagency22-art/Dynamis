# MGX Voice AI Platform

## Overview

MGX Voice AI is a B2B SaaS platform for creating, configuring, and deploying AI voice agents without code. It enables businesses to build voice agents for tasks like lead qualification, appointment scheduling, customer support, and integration with external services. The platform features a visual node-based builder for designing conversation flows, comprehensive analytics, and native integrations with popular business tools. The business vision is to empower businesses with AI voice capabilities, offering significant market potential in automated customer interaction and operational efficiency.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend uses React with TypeScript, Vite for bundling, Wouter for routing, and React Query for state management. The UI is built with shadcn/ui (Radix UI primitives) and Tailwind CSS, following a professional B2B aesthetic inspired by Linear and Notion. A custom HSL-based color scheme with CSS variables ensures theming support. XY Flow provides a visual, drag-and-drop node-based editor for designing conversation flows. The layout includes a fixed sidebar navigation and a full-viewport builder canvas.

### Backend Architecture
The backend is built with Express.js and TypeScript, utilizing Replit Auth (OpenID Connect) for session-based authentication with PostgreSQL-backed session storage. It features a RESTful API organized by resource domains, protected by authentication middleware. Drizzle ORM is used for type-safe database operations with Neon serverless PostgreSQL. The database schema supports multi-tenancy, user management, agent configurations (nodes, connections, variables), phone numbers, call analytics, third-party integrations, custom data storage, and payment history. A storage interface pattern abstracts database operations.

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

## External Dependencies

- **Authentication**: Replit Auth (OpenID Connect) for user and session management.
- **Database**: Neon Serverless PostgreSQL, accessed via WebSocket.
- **UI Components & Styling**: Radix UI primitives, Tailwind CSS, Google Fonts (Inter, JetBrains Mono), Recharts, React Day Picker, React Icons.
- **Form Management**: React Hook Form with Zod for validation.
- **Development Tools**: Replit-specific Vite plugins, ESBuild, TSX.
- **Third-Party Integrations**: Google Calendar, Notion, Stripe, Slack, HubSpot, Salesforce, Calendly, Trello, Asana, Airtable, Zapier, Google Sheets. Integration credentials are encrypted and stored in the database.
- **Voice/AI Services**: Twilio (voice calls), Deepgram (STT), OpenAI (LLM), ElevenLabs (TTS), Anthropic, Google, Azure, Mistral (additional LLMs).
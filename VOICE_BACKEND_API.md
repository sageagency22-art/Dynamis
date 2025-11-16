# Voice Backend API Documentation

## Overview
This document describes the complete voice calling backend infrastructure implemented for the MGX Voice AI platform.

## Architecture

### SaaS Model
- **Centralized API Keys**: All AI service credentials stored in Replit Secrets (platform-level)
- **Usage-Based Billing**: Automatic cost calculation and balance deduction
- **No Client Configuration**: Clients don't manage API keys - platform handles everything

## AI Service Clients

### 1. Deepgram Client (`server/services/deepgramClient.ts`)
**Purpose**: Speech-to-text transcription

**Features**:
- Real-time audio transcription
- Multiple language support
- Streaming capabilities

**Configuration**:
- API Key: `process.env.DEEPGRAM_API_KEY`

**Usage**:
```typescript
import { deepgramClient } from './services/deepgramClient';
const transcript = await deepgramClient.transcribe(audioBuffer);
```

### 2. OpenAI Client (`server/services/openaiClient.ts`)
**Purpose**: LLM processing for conversation intelligence

**Features**:
- GPT-4o and GPT-4 support
- Streaming responses
- Function calling support
- Conversation context management

**Configuration**:
- API Key: `process.env.OPENAI_API_KEY`

**Usage**:
```typescript
import { openaiClient } from './services/openaiClient';
const response = await openaiClient.chat(messages);
```

### 3. ElevenLabs Client (`server/services/elevenLabsClient.ts`)
**Purpose**: Text-to-speech voice synthesis

**Features**:
- Multiple voice profiles
- High-quality voice generation
- Streaming audio output
- Voice settings customization

**Configuration**:
- API Key: `process.env.ELEVENLABS_API_KEY`

**Usage**:
```typescript
import { elevenLabsClient } from './services/elevenLabsClient';
const audioStream = await elevenLabsClient.textToSpeech(text, voiceId);
```

## Twilio Webhooks

### 1. Voice Webhook - `/api/twilio/webhook/voice`
**Method**: POST  
**Authentication**: None (public endpoint for Twilio)  
**Content-Type**: `application/x-www-form-urlencoded`

**Purpose**: Receives incoming calls and generates TwiML responses

**Request Parameters** (from Twilio):
- `From`: Caller's phone number
- `To`: Called phone number
- `CallSid`: Unique Twilio call identifier

**Response**: TwiML XML

**Flow**:
1. Receives inbound call from Twilio
2. Looks up phone number in database
3. Finds assigned voice agent
4. Creates call record with `twilioCallSid`
5. Returns TwiML with agent's welcome message

**Example TwiML Response**:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Lea" language="fr-FR">Bonjour, comment puis-je vous aider?</Say>
  <Pause length="30"/>
  <Hangup/>
</Response>
```

### 2. Status Callback - `/api/twilio/webhook/status`
**Method**: POST  
**Authentication**: None (public endpoint for Twilio)  
**Content-Type**: `application/x-www-form-urlencoded`

**Purpose**: Tracks call lifecycle and handles billing

**Request Parameters** (from Twilio):
- `CallSid`: Unique call identifier
- `CallStatus`: Call status (completed, failed, etc.)
- `CallDuration`: Duration in seconds
- `RecordingUrl`: URL of call recording (if enabled)

**Flow**:
1. Receives status update from Twilio
2. Finds call record by `twilioCallSid`
3. Calculates call cost (€0.15/min base rate)
4. Updates call record with duration, cost, status
5. Creates usage event for billing tracking
6. Deducts balance from organization (cost × 1.2 markup)

**Cost Calculation**:
```
Base Rate: €0.15 per minute
Platform Markup: 20%
Final Cost: (duration / 60) × €0.15 × 1.2
```

## Database Schema

### New Table: `usage_events`
Tracks all service consumption for billing

**Columns**:
- `id`: Primary key (UUID)
- `organizationId`: Reference to organization
- `agentId`: Reference to agent
- `callId`: Reference to call (optional)
- `serviceType`: "voice" | "llm" | "transcription"
- `provider`: Service provider name
- `units`: Usage quantity (minutes, tokens, etc.)
- `unitCost`: Cost per unit
- `rawCost`: Total cost before markup
- `appliedMarkup`: Markup multiplier (e.g., 1.2 for 20%)
- `billedCost`: Final charged amount
- `currency`: "EUR", "USD", etc.
- `metadata`: JSON with additional details
- `createdAt`: Timestamp

### Updated Table: `calls`
**New Column**:
- `twilioCallSid`: Twilio's unique call identifier (VARCHAR 100)
  - Used to reconcile status callbacks
  - Required for call lifecycle tracking

**Updated Default**:
- `status`: Now defaults to "in-progress" instead of "completed"

## Storage Methods

### New Methods Added to `IStorage`:

```typescript
// Get call by Twilio CallSid for reconciliation
getCallByTwilioSid(twilioCallSid: string): Promise<Call | undefined>;

// Get phone number by number string
getNumberByPhoneNumber(phoneNumber: string): Promise<PhoneNumber | undefined>;

// Create usage event for billing
createUsageEvent(event: InsertUsageEvent): Promise<UsageEvent>;

// Get usage events for organization
getUsageEvents(organizationId: string): Promise<UsageEvent[]>;

// Deduct balance from organization
deductBalance(organizationId: string, amount: number): Promise<void>;
```

## Call Flow Diagram

```
┌─────────────┐
│ Twilio Call │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────┐
│ POST /api/twilio/webhook/   │
│      voice                   │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│ Lookup Phone Number         │
│ Find Assigned Agent         │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│ Create Call Record          │
│ Store twilioCallSid         │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│ Return TwiML Response       │
│ (Welcome Message)           │
└──────┬──────────────────────┘
       │
       │ Call Continues...
       │
       ▼
┌─────────────────────────────┐
│ Call Ends                   │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│ POST /api/twilio/webhook/   │
│      status                  │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│ Find Call by CallSid        │
│ Calculate Cost              │
└──────┬──────────────────────┘
       │
       ▼
┌─────────────────────────────┐
│ Update Call Record          │
│ Create Usage Event          │
│ Deduct Balance              │
└─────────────────────────────┘
```

## Usage Events API

### GET `/api/usage-events`
**Authentication**: Required  
**Purpose**: Retrieve usage history for current organization

**Response**:
```json
[
  {
    "id": "uuid",
    "organizationId": "uuid",
    "agentId": "uuid",
    "callId": "uuid",
    "serviceType": "voice",
    "provider": "twilio",
    "units": 2.5,
    "unitCost": 0.15,
    "rawCost": 0.375,
    "appliedMarkup": 1.2,
    "billedCost": 0.45,
    "currency": "EUR",
    "metadata": {
      "callSid": "CA123...",
      "status": "completed"
    },
    "createdAt": "2025-11-16T20:00:00Z"
  }
]
```

## Environment Variables Required

All configured in Replit Secrets:

### Twilio (Required)
- `TWILIO_ACCOUNT_SID`: Twilio account identifier
- `TWILIO_AUTH_TOKEN`: Twilio authentication token

### AI Services (Required)
- `OPENAI_API_KEY`: OpenAI API key for LLM
- `ELEVENLABS_API_KEY`: ElevenLabs API key for TTS
- `DEEPGRAM_API_KEY`: Deepgram API key for STT

### Optional AI Providers
- `ANTHROPIC_API_KEY`: Claude models
- `GOOGLE_API_KEY`: Gemini models
- `MISTRAL_API_KEY`: Mistral models

## What's Working

✅ **Inbound Call Handling**
- Twilio webhooks receive calls
- Phone number lookup
- Agent assignment
- TwiML response generation

✅ **Call Lifecycle Tracking**
- Call creation with CallSid
- Status updates from Twilio
- Duration and cost tracking

✅ **Automatic Billing**
- Cost calculation per minute
- Usage event logging
- Balance deduction
- 20% platform markup

✅ **Database Integration**
- Call records with Twilio reconciliation
- Usage events for analytics
- Balance management

## What's NOT Yet Built

⏳ **Real-Time Audio Streaming**
- WebSocket connection for live audio
- STT → LLM → TTS pipeline
- Bidirectional audio streaming

⏳ **Interactive Conversations**
- AI response generation during calls
- Context management
- Node execution from visual builder

⏳ **Advanced Features**
- Live transcription display
- Sentiment analysis
- Call recording processing
- Integration webhooks

## Next Steps

1. **Implement WebSocket Server**
   - Real-time audio streaming
   - Connect STT/LLM/TTS pipeline
   - Handle conversation flow

2. **Node Execution Engine**
   - Execute agent flows during calls
   - Handle conditions and branches
   - Manage conversation state

3. **Twilio Signature Validation**
   - Verify webhook authenticity
   - Prevent unauthorized access

4. **Testing & Monitoring**
   - End-to-end call testing
   - Usage tracking validation
   - Error handling improvements

## Cost Model

| Service | Base Rate | Markup | Final Rate |
|---------|-----------|--------|------------|
| Voice (Twilio) | €0.15/min | 20% | €0.18/min |
| LLM (GPT-4o) | Variable | 20% | Variable × 1.2 |
| TTS (ElevenLabs) | Variable | 20% | Variable × 1.2 |
| STT (Deepgram) | Variable | 20% | Variable × 1.2 |

## Testing the Webhooks

### Using ngrok (Development)
```bash
# Expose local server
ngrok http 5000

# Configure Twilio webhook URLs
Voice URL: https://your-ngrok-url.ngrok.io/api/twilio/webhook/voice
Status Callback: https://your-ngrok-url.ngrok.io/api/twilio/webhook/status
```

### Production (Replit)
Webhooks automatically available at:
- Voice: `https://your-repl.replit.app/api/twilio/webhook/voice`
- Status: `https://your-repl.replit.app/api/twilio/webhook/status`

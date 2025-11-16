# Real-Time Voice System Documentation

## Overview
Complete implementation of real-time voice conversation system using Twilio Media Streams, Deepgram STT, OpenAI LLM, and ElevenLabs TTS.

## Architecture

### System Flow
```
Caller → Twilio Phone → Twilio Media Streams (WebSocket)
  ↓
WebSocket Server (/media-stream)
  ↓
Audio Buffering (accumulate chunks)
  ↓
Turn Detection (800ms silence)
  ↓
Deepgram Transcription (STT)
  ↓
Node Executor (Agent Flow)
  ↓
OpenAI LLM (Generate Response)
  ↓
ElevenLabs TTS (Voice Synthesis)
  ↓
WebSocket → Twilio → Caller
```

## Components

### 1. WebSocket Server (`server/websocket.ts`)
**Purpose**: Handles Twilio Media Streams connections

**Endpoint**: `ws(s)://host/media-stream?callSid={CallSid}`

**Connection Flow**:
1. Twilio opens WebSocket connection with `callSid` parameter
2. Server looks up call record by `twilioCallSid`
3. Retrieves agent configuration and flow nodes
4. Initializes MediaStreamHandler session

**Features**:
- Automatic call/agent lookup
- Session management per call
- Error handling and cleanup

### 2. Media Stream Handler (`server/services/mediaStreamHandler.ts`)
**Purpose**: Orchestrates the entire voice pipeline

**Key Features**:
- **Audio Buffering**: Accumulates audio chunks from Twilio
- **Turn Detection**: 800ms silence threshold to detect speech end
- **Transcription**: Deepgram batch transcription on complete utterances
- **Node Execution**: Runs agent flow logic
- **Conversation Memory**: Maintains last 10 messages for context
- **Variables**: Session-scoped variables for flow logic

**Session Structure**:
```typescript
interface StreamSession {
  callSid: string;
  streamSid: string;
  agent: Agent;
  nodes: AgentNode[];
  transcript: string[];                    // Full conversation log
  conversationHistory: Array<Message>;     // LLM context (last 10)
  currentNodeId?: string;                  // Current flow node
  variables: Record<string, any>;          // Session variables
  audioBuffer: Buffer[];                   // Buffered audio chunks
  lastAudioTimestamp: number;              // For turn detection
  isProcessing: boolean;                   // Prevent concurrent processing
}
```

### 3. Turn Detection System
**Problem**: Twilio sends audio in 20ms frames. Processing each frame would:
- Create extreme latency
- Cause token/cost explosions
- Miss complete sentences

**Solution**: Buffer audio until silence detected

**Algorithm**:
```typescript
1. Accumulate audio chunks in buffer
2. Track last audio timestamp
3. When silence > 800ms AND buffer > 10 chunks:
   a. Combine all buffered audio
   b. Clear buffer
   c. Transcribe complete utterance
   d. Process through pipeline
   e. Return to buffering
```

**Parameters**:
- `silenceThreshold`: 800ms (adjustable)
- `minChunks`: 10 chunks (~200ms minimum)

### 4. Node Execution Engine
**Purpose**: Executes agent flow visual nodes

**Supported Node Types**:

#### LLM Node
```typescript
- Uses node.script as system prompt (or agent.systemPrompt)
- Calls OpenAI with conversation history
- Model: node.llmModel || agent.model || 'gpt-4o'
- Max tokens: 150 (keep responses concise for voice)
- Temperature: 0.7
```

#### Condition Node
```typescript
- Evaluates node.script for condition logic
- Currently: Sequential execution to next node
- TODO: Parse conditions and use connections
```

#### Action Node
```typescript
- Executes node.script action
- Placeholder for API calls, webhooks, etc.
- TODO: Implement action types (HTTP, database, etc.)
```

### 5. Audio Pipeline

#### Incoming Audio (STT)
```
Twilio (mulaw) → Base64 Decode → Buffer Accumulation
  → Silence Detection → Deepgram Transcription → Text
```

**Audio Format Issue**:
- Twilio sends: mulaw (G.711)
- Deepgram expects: PCM/WAV
- **TODO**: Convert mulaw → PCM before Deepgram

#### Outgoing Audio (TTS)
```
Text → ElevenLabs TTS → Buffer → Base64 Encode
  → Chunked Transmission → Twilio → Caller
```

**Chunk Size**: 160 bytes (Twilio requirement)

## API Integration

### Deepgram STT
```typescript
await deepgramClient.transcribeAudio(audioBuffer, {
  language: 'fr',
  model: 'nova-2',
  punctuate: true,
});
```

**Features**:
- Batch transcription (not streaming yet)
- French language support
- Automatic punctuation

**Cost**: ~€0.0043 per minute (tracked in usage_events)

### OpenAI LLM
```typescript
await openaiClient.chatCompletion(messages, {
  model: 'gpt-4o',
  temperature: 0.7,
  maxTokens: 150,
});
```

**Features**:
- Conversation context (last 10 messages)
- Concise responses for voice (150 tokens max)
- System prompts from nodes or agent config

**Cost**: Variable per token (tracked in usage_events)

### ElevenLabs TTS
```typescript
await elevenLabsClient.textToSpeech(text, voiceId, {
  modelId: 'eleven_turbo_v2_5',
  stability: 0.5,
  similarityBoost: 0.75,
  stream: false,
});
```

**Features**:
- High-quality voice synthesis
- Custom voice settings per agent
- Buffer output for chunked transmission

**Cost**: ~€0.15 per 1000 characters (tracked in usage_events)

## Twilio Integration

### Voice Webhook Changes
**Before** (static message):
```xml
<Response>
  <Say>Welcome message</Say>
  <Hangup/>
</Response>
```

**After** (streaming):
```xml
<Response>
  <Connect>
    <Stream url="wss://host/media-stream?callSid={CallSid}">
      <Parameter name="agentId" value="{agentId}" />
      <Parameter name="callId" value="{callId}" />
    </Stream>
  </Connect>
</Response>
```

### Media Stream Events

#### Start Event
```json
{
  "event": "start",
  "start": {
    "streamSid": "MZ...",
    "callSid": "CA...",
    "mediaFormat": {
      "encoding": "audio/x-mulaw",
      "sampleRate": 8000,
      "channels": 1
    }
  }
}
```

**Handler**: Initializes session, sends welcome message

#### Media Event
```json
{
  "event": "media",
  "media": {
    "payload": "base64-encoded-mulaw",
    "timestamp": "2025-11-16T20:00:00Z"
  }
}
```

**Handler**: Buffers audio, processes on turn detection

#### Stop Event
```json
{
  "event": "stop",
  "stop": {
    "callSid": "CA..."
  }
}
```

**Handler**: Cleanup session

## Performance Considerations

### Latency Optimization
1. **Turn Detection**: Only process complete utterances
2. **Concurrency Control**: `isProcessing` flag prevents overlaps
3. **Context Limits**: Keep last 10 messages only
4. **Token Limits**: Max 150 tokens for fast responses
5. **Batch Transcription**: Combine chunks before Deepgram

### Expected Latencies
- Audio buffering: 0-800ms (until silence)
- Deepgram transcription: ~500-1000ms
- OpenAI LLM: ~1000-2000ms (150 tokens)
- ElevenLabs TTS: ~500-1500ms
- **Total**: ~2-5 seconds per turn

### Cost Control
- Buffer audio to reduce transcription calls
- Limit LLM tokens (150 max)
- Track all usage in `usage_events` table
- Apply 20% platform markup

## Database Integration

### Call Record
```sql
INSERT INTO calls (
  twilioCallSid,  -- For webhook reconciliation
  status,         -- 'in-progress' during call
  ...
)
```

### Usage Events
Created for each service call:
```sql
INSERT INTO usage_events (
  serviceType,    -- 'llm' | 'transcription' | 'voice'
  provider,       -- 'openai' | 'deepgram' | 'elevenlabs'
  units,          -- tokens, minutes, characters
  rawCost,
  billedCost,     -- rawCost * 1.2
  ...
)
```

### Balance Deduction
Automatic when call completes (status webhook).

## Testing

### Local Testing with ngrok
```bash
# Expose local server
ngrok http 5000

# Configure Twilio
Voice URL: https://xxx.ngrok.io/api/twilio/webhook/voice
Status Callback: https://xxx.ngrok.io/api/twilio/webhook/status
```

### Production (Replit)
Webhooks automatically available:
- Voice: `https://your-repl.replit.app/api/twilio/webhook/voice`
- WebSocket: `wss://your-repl.replit.app/media-stream`

### Test Conversation Flow
1. Call Twilio number
2. Hear agent welcome message
3. Speak (wait 800ms after finishing)
4. Hear AI response
5. Continue conversation

## Known Limitations

### Audio Format Conversion
**Issue**: Twilio sends mulaw, Deepgram expects PCM/WAV

**Current**: Sending raw mulaw to Deepgram (may fail)

**Solution Needed**:
```typescript
import { Decoder } from 'audio-decode';

const decoder = new Decoder();
const pcmBuffer = await decoder.decode(mulawBuffer, 'mulaw');
```

### Sequential Node Execution
**Current**: Nodes execute in array order

**TODO**: Use `agentNodeConnections` table for proper flow

### Transcription Accuracy
**Factors**:
- Audio quality (phone line)
- Background noise
- Multiple speakers
- Accents/dialects

**Improvements**:
- Better turn detection (VAD)
- Noise reduction preprocessing
- Speaker diarization
- Custom vocabulary

## Security

### Implemented
- Session validation via callSid
- Agent/call lookup before processing
- Error boundaries prevent crashes

### TODO
- Twilio signature validation
- Rate limiting on WebSocket
- Input sanitization for LLM prompts
- Audit logging for all interactions

## Monitoring

### Logs
```typescript
console.log('[MediaStream] User said: {transcript}');
console.log('[MediaStream] Agent responds: {response}');
console.log('[MediaStream] Stream started: {streamSid}');
```

### Metrics to Track
- Transcription accuracy
- Response latency per stage
- Error rates by type
- Cost per conversation
- User satisfaction

## Future Enhancements

1. **Streaming STT**: Use Deepgram WebSocket for real-time transcription
2. **Streaming TTS**: Stream audio chunks as generated
3. **Voice Activity Detection**: Better turn detection
4. **Interrupt Handling**: Allow users to interrupt agent
5. **Multi-language**: Auto-detect language
6. **Sentiment Analysis**: Real-time emotion detection
7. **Call Recording**: Save full conversations
8. **Analytics Dashboard**: Real-time metrics
9. **A/B Testing**: Test different prompts/voices
10. **Custom Voices**: Fine-tune voice models

## File Structure

```
server/
├── services/
│   ├── mediaStreamHandler.ts    # Main pipeline orchestration
│   ├── deepgramClient.ts         # STT client
│   ├── openaiClient.ts           # LLM client
│   └── elevenLabsClient.ts       # TTS client
├── websocket.ts                  # WebSocket server setup
├── index.ts                      # Server initialization
└── routes.ts                     # Updated voice webhook
```

## Configuration

All via environment variables (Replit Secrets):
```bash
OPENAI_API_KEY          # OpenAI for LLM
ELEVENLABS_API_KEY      # ElevenLabs for TTS
DEEPGRAM_API_KEY        # Deepgram for STT
TWILIO_ACCOUNT_SID      # Twilio account
TWILIO_AUTH_TOKEN       # Twilio auth
```

## Conclusion

The system provides a complete real-time voice conversation experience with:
- Intelligent turn detection
- Multi-service AI pipeline
- Conversation memory and context
- Visual flow execution
- Automatic cost tracking

Next priorities:
1. Audio format conversion (mulaw → PCM)
2. Advanced node connection logic
3. Twilio signature validation
4. Production testing and optimization

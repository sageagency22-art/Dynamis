import type { WebSocket } from 'ws';
import { deepgramClient } from './deepgramClient';
import { openaiClient } from './openaiClient';
import { elevenLabsClient } from './elevenLabsClient';
import type { Agent, AgentNode } from '@shared/schema';

interface StreamSession {
  callSid: string;
  streamSid: string;
  agent: Agent;
  nodes: AgentNode[];
  transcript: string[];
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
  currentNodeId?: string;
  variables: Record<string, any>;
  audioBuffer: Buffer[];
  lastAudioTimestamp: number;
  isProcessing: boolean;
}

export class MediaStreamHandler {
  private sessions = new Map<string, StreamSession>();

  async handleConnection(ws: WebSocket, callSid: string, agent: Agent, nodes: AgentNode[]) {
    console.log(`[MediaStream] New connection for call ${callSid}`);

    const session: StreamSession = {
      callSid,
      streamSid: '',
      agent,
      nodes,
      transcript: [],
      conversationHistory: [],
      variables: {},
      audioBuffer: [],
      lastAudioTimestamp: Date.now(),
      isProcessing: false,
    };

    // Find entry node (first node in flow)
    const entryNode = nodes.find(n => n.type === 'start') || nodes[0];
    if (entryNode) {
      session.currentNodeId = entryNode.id;
    }

    ws.on('message', async (data: Buffer) => {
      try {
        const msg = JSON.parse(data.toString());
        await this.handleMessage(ws, session, msg);
      } catch (error) {
        console.error('[MediaStream] Error handling message:', error);
      }
    });

    ws.on('close', () => {
      console.log(`[MediaStream] Connection closed for call ${callSid}`);
      this.sessions.delete(callSid);
    });

    ws.on('error', (error) => {
      console.error(`[MediaStream] WebSocket error:`, error);
    });

    this.sessions.set(callSid, session);
  }

  private async handleMessage(ws: WebSocket, session: StreamSession, msg: any) {
    switch (msg.event) {
      case 'start':
        session.streamSid = msg.start.streamSid;
        console.log(`[MediaStream] Stream started: ${session.streamSid}`);
        
        // Send welcome message
        if (session.agent.welcomeMessage) {
          await this.sendAudioResponse(ws, session, session.agent.welcomeMessage);
        }
        break;

      case 'media':
        // Incoming audio from caller
        await this.handleIncomingAudio(ws, session, msg.media);
        break;

      case 'stop':
        console.log(`[MediaStream] Stream stopped: ${session.streamSid}`);
        break;

      default:
        console.log(`[MediaStream] Unknown event: ${msg.event}`);
    }
  }

  private async handleIncomingAudio(ws: WebSocket, session: StreamSession, media: any) {
    try {
      // Decode base64 audio (mulaw format from Twilio)
      const audioChunk = Buffer.from(media.payload, 'base64');
      
      // Add to buffer
      session.audioBuffer.push(audioChunk);
      session.lastAudioTimestamp = Date.now();

      // Process when we have enough silence (turn detection)
      // Check every ~500ms if there's been a pause
      const silenceThreshold = 800; // ms of silence to consider end of speech
      const timeSinceLastAudio = Date.now() - session.lastAudioTimestamp;

      if (
        session.audioBuffer.length > 10 && // Have enough audio
        timeSinceLastAudio > silenceThreshold &&
        !session.isProcessing
      ) {
        session.isProcessing = true;
        
        // Combine all buffered audio
        const combinedAudio = Buffer.concat(session.audioBuffer);
        session.audioBuffer = []; // Clear buffer

        // Transcribe the utterance
        const transcript = await this.transcribeAudio(combinedAudio);
        
        if (transcript && transcript.trim()) {
          console.log(`[MediaStream] User said: ${transcript}`);
          session.transcript.push(`User: ${transcript}`);
          session.conversationHistory.push({ role: 'user', content: transcript });

          // Execute current node and get response
          const response = await this.executeNode(session, transcript);
          
          if (response) {
            console.log(`[MediaStream] Agent responds: ${response}`);
            session.transcript.push(`Agent: ${response}`);
            session.conversationHistory.push({ role: 'assistant', content: response });

            // Convert response to audio and send to caller
            await this.sendAudioResponse(ws, session, response);
          }
        }
        
        session.isProcessing = false;
      }
    } catch (error) {
      console.error('[MediaStream] Error processing audio:', error);
      session.isProcessing = false;
    }
  }

  private async transcribeAudio(audioBuffer: Buffer): Promise<string> {
    try {
      // NOTE: Twilio sends mulaw audio. Deepgram expects WAV/PCM.
      // In production, convert mulaw → PCM before sending to Deepgram
      // For now, attempt transcription with raw buffer
      
      if (audioBuffer.length < 1000) {
        // Skip very short audio clips
        return '';
      }

      const result = await deepgramClient.transcribeAudio(audioBuffer, {
        language: 'fr',
        model: 'nova-2',
        punctuate: true,
      });
      
      return result.transcript || '';
    } catch (error) {
      console.error('[MediaStream] Transcription error:', error);
      // Don't fail the call on transcription errors
      return '';
    }
  }

  private async executeNode(session: StreamSession, userInput: string): Promise<string> {
    const currentNode = session.nodes.find(n => n.id === session.currentNodeId);
    
    if (!currentNode) {
      return "Je suis désolé, une erreur est survenue.";
    }

    // Execute based on node type
    switch (currentNode.type) {
      case 'llm':
        return await this.executeLLMNode(session, currentNode, userInput);
      
      case 'condition':
        return await this.executeConditionNode(session, currentNode, userInput);
      
      case 'action':
        return await this.executeActionNode(session, currentNode, userInput);
      
      default:
        return await this.executeLLMNode(session, currentNode, userInput);
    }
  }

  private async executeLLMNode(session: StreamSession, node: AgentNode, userInput: string): Promise<string> {
    try {
      // Build system prompt from node configuration
      const systemPrompt = node.script || session.agent.systemPrompt || 
        "Tu es un assistant vocal intelligent et serviable.";

      // Prepare messages for LLM
      const messages: any[] = [
        { role: 'system', content: systemPrompt },
        ...session.conversationHistory.slice(-10), // Keep last 10 messages for context
      ];

      // Call OpenAI
      const response = await openaiClient.chatCompletion(messages, {
        model: node.llmModel || session.agent.model || 'gpt-4o',
        temperature: 0.7,
        maxTokens: 150, // Keep responses concise for voice
      });

      return response.message || "Je n'ai pas compris.";
    } catch (error) {
      console.error('[MediaStream] LLM execution error:', error);
      return "Désolé, j'ai rencontré un problème.";
    }
  }

  private async executeConditionNode(session: StreamSession, node: AgentNode, userInput: string): Promise<string> {
    // Evaluate condition (simplified)
    // In production, parse node.script for condition logic
    const condition = node.script;
    
    // Find next node based on condition result
    // This is simplified - real implementation would use connections
    // For now, continue to next node in sequence
    const currentIndex = session.nodes.findIndex(n => n.id === session.currentNodeId);
    if (currentIndex >= 0 && currentIndex < session.nodes.length - 1) {
      const nextNode = session.nodes[currentIndex + 1];
      session.currentNodeId = nextNode.id;
      return await this.executeNode(session, userInput);
    }

    return "Continuez...";
  }

  private async executeActionNode(session: StreamSession, node: AgentNode, userInput: string): Promise<string> {
    // Execute action (API call, webhook, etc.)
    const action = node.script;
    
    // Placeholder for action execution
    console.log(`[MediaStream] Executing action: ${action}`);
    
    return "Action exécutée.";
  }

  private async sendAudioResponse(ws: WebSocket, session: StreamSession, text: string) {
    try {
      // Generate speech with ElevenLabs
      const voiceId = session.agent.voiceId || 'EXAVITQu4vr4xnSDxMaL'; // Default voice
      
      const audioResult = await elevenLabsClient.textToSpeech(text, voiceId, {
        modelId: 'eleven_turbo_v2_5',
        stability: 0.5,
        similarityBoost: 0.75,
        stream: false, // Get Buffer instead of stream
      });

      // Audio is returned as Buffer
      const audioBuffer = audioResult as Buffer;
      
      // In production, convert to mulaw format
      // For now, send as base64 (Twilio expects specific format)
      const base64Audio = audioBuffer.toString('base64');

      // Send audio to Twilio in chunks
      const chunkSize = 160; // Twilio expects specific chunk sizes
      for (let i = 0; i < base64Audio.length; i += chunkSize) {
        const chunk = base64Audio.slice(i, i + chunkSize);
        
        ws.send(JSON.stringify({
          event: 'media',
          streamSid: session.streamSid,
          media: {
            payload: chunk,
          },
        }));
      }

      // Send mark when audio is done
      ws.send(JSON.stringify({
        event: 'mark',
        streamSid: session.streamSid,
        mark: {
          name: 'audio_complete',
        },
      }));

    } catch (error) {
      console.error('[MediaStream] Error sending audio response:', error);
    }
  }

  getSession(callSid: string): StreamSession | undefined {
    return this.sessions.get(callSid);
  }

  getTranscript(callSid: string): string[] {
    return this.sessions.get(callSid)?.transcript || [];
  }
}

export const mediaStreamHandler = new MediaStreamHandler();

import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { storage } from './storage';
import { mediaStreamHandler } from './services/mediaStreamHandler';

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({ 
    server,
    path: '/media-stream',
  });

  wss.on('connection', async (ws: WebSocket, req) => {
    console.log('[WebSocket] New connection established');

    // Extract callSid from query params
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const callSid = url.searchParams.get('callSid');

    if (!callSid) {
      console.error('[WebSocket] No callSid provided');
      ws.close(1008, 'Missing callSid');
      return;
    }

    try {
      // Find call record
      const call = await storage.getCallByTwilioSid(callSid);
      if (!call) {
        console.error(`[WebSocket] Call not found: ${callSid}`);
        ws.close(1008, 'Call not found');
        return;
      }

      // Get agent and nodes
      const agent = await storage.getAgent(call.agentId);
      if (!agent) {
        console.error(`[WebSocket] Agent not found: ${call.agentId}`);
        ws.close(1008, 'Agent not found');
        return;
      }

      const nodes = await storage.getAgentNodes(agent.id);

      // Handle the media stream
      await mediaStreamHandler.handleConnection(ws, callSid, agent, nodes);

    } catch (error) {
      console.error('[WebSocket] Error setting up connection:', error);
      ws.close(1011, 'Internal server error');
    }
  });

  wss.on('error', (error) => {
    console.error('[WebSocket] Server error:', error);
  });

  console.log('[WebSocket] Server initialized on path /media-stream');

  return wss;
}

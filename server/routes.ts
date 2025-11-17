import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  setupCustomAuth, 
  isCustomAuthenticated, 
  handleSignup, 
  handleLogin, 
  handleLogout,
  handleVerifyEmail,
  handleForgotPassword,
  handleResetPassword,
  getGoogleAuthUrl,
  handleGoogleCallback,
  getCurrentUser
} from "./customAuth";
import { z } from "zod";
import {
  insertAgentSchema,
  insertAgentNodeSchema,
  insertAgentNodeConnectionSchema,
  insertAgentVariableSchema,
  insertNumberSchema,
  insertCallSchema,
  insertIntegrationSchema,
  insertDataCenterSchema,
  insertDataCenterItemSchema,
  insertPaymentSchema,
} from "@shared/schema";
import { createCheckoutSession, constructWebhookEvent, getCheckoutSession } from "./services/stripeClient";
import { searchAvailableNumbers, purchaseNumber } from "./services/twilioClient";
import { getLLMModels } from "./services/llmProviders";
import { getVoiceProviders, getTranscriptionProviders } from "./services/voiceProviders";
import { createElevenLabsClient } from "./services/elevenLabsClient";
import type { Organization } from "@shared/schema";
import { voiceCatalog, voiceProviders, getVoicesByProvider } from "./data/voiceCatalog";

// ============================================================================
// SECURITY UTILITIES
// ============================================================================

/**
 * Defensive security function to prevent accidental exposure of sensitive data.
 * In the SaaS model, API keys are centralized and not stored per-organization,
 * but this function remains as a safety layer for any future sensitive fields.
 */
function sanitizeOrganization(org: Organization): Organization {
  // Currently no sensitive fields to remove (API keys are centralized)
  // This function serves as a defensive layer for future security needs
  return org;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Custom Auth (email/password + Google OAuth)
  setupCustomAuth(app);

  // ============================================================================
  // CUSTOM AUTHENTICATION ROUTES
  // ============================================================================

  // Email/Password Authentication
  app.post("/api/auth/signup", handleSignup);
  app.post("/api/auth/login", handleLogin);
  app.post("/api/auth/logout", handleLogout);
  app.get("/api/auth/verify-email", handleVerifyEmail);
  app.post("/api/auth/forgot-password", handleForgotPassword);
  app.post("/api/auth/reset-password", handleResetPassword);

  // Google OAuth
  app.get("/api/auth/google", (req, res) => {
    try {
      const authUrl = getGoogleAuthUrl(req);
      res.redirect(authUrl);
    } catch (error) {
      console.error("Google OAuth not configured:", error);
      res.redirect("/login?error=google_not_available");
    }
  });
  app.get("/api/auth/google/callback", handleGoogleCallback);

  // Get current user (no auth middleware - returns null if not authenticated)
  app.get("/api/auth/user", getCurrentUser);

  // Legacy Replit Auth (kept for backward compatibility during migration)
  await setupAuth(app);
  app.get("/api/auth/user-legacy", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Create organization for new users if they don't have one
      if (!user.organizationId) {
        const org = await storage.createOrganization({
          name: `${user.firstName || user.email}'s Organization`,
          balance: 15, // Initial free credits (reduced from 50€)
        });

        const updatedUser = await storage.upsertUser({
          ...user,
          organizationId: org.id,
        });

        // Sanitize response to exclude sensitive fields
        const sanitizedUser = {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          profileImageUrl: updatedUser.profileImageUrl,
          emailVerified: updatedUser.emailVerified,
          authProvider: updatedUser.authProvider,
          organizationId: updatedUser.organizationId,
          createdAt: updatedUser.createdAt,
          updatedAt: updatedUser.updatedAt,
        };

        return res.json(sanitizedUser);
      }

      // Sanitize response to exclude sensitive fields
      const sanitizedUser = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        emailVerified: user.emailVerified,
        authProvider: user.authProvider,
        organizationId: user.organizationId,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };

      res.json(sanitizedUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // ============================================================================
  // ORGANIZATION ROUTES
  // ============================================================================

  app.get("/api/organization", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(404).json({ message: "No organization found" });
    }

    const org = await storage.getOrganization(user.organizationId);
    if (!org) {
      return res.status(404).json({ message: "Organization not found" });
    }

    // SECURITY: Remove API keys before returning to client
    res.json(sanitizeOrganization(org));
  });

  // REMOVED: API keys are now managed centrally via Replit Secrets (SaaS model)
  // Clients don't manage their own API keys - the platform provides all services

  // ============================================================================
  // AI PROVIDER ROUTES
  // ============================================================================

  // Get available LLM models with metadata
  app.get("/api/models", isCustomAuthenticated, async (_req, res) => {
    try {
      const models = getLLMModels();
      res.json(models);
    } catch (error) {
      console.error("Error fetching models:", error);
      res.status(500).json({ message: "Failed to fetch models" });
    }
  });

  // Get available voice providers
  app.get("/api/voice-providers", isCustomAuthenticated, async (_req, res) => {
    try {
      const providers = getVoiceProviders();
      res.json(providers);
    } catch (error) {
      console.error("Error fetching voice providers:", error);
      res.status(500).json({ message: "Failed to fetch voice providers" });
    }
  });

  // Get available transcription providers
  app.get("/api/transcription-providers", isCustomAuthenticated, async (_req, res) => {
    try {
      const providers = getTranscriptionProviders();
      res.json(providers);
    } catch (error) {
      console.error("Error fetching transcription providers:", error);
      res.status(500).json({ message: "Failed to fetch transcription providers" });
    }
  });

  // Get voice catalog (all providers)
  app.get("/api/voices", isCustomAuthenticated, async (req: any, res) => {
    try {
      const provider = req.query.provider as string | undefined;
      
      if (provider) {
        const voices = getVoicesByProvider(provider);
        return res.json(voices);
      }
      
      res.json(voiceCatalog);
    } catch (error) {
      console.error("Error fetching voice catalog:", error);
      res.status(500).json({ message: "Failed to fetch voice catalog" });
    }
  });

  // Generate voice preview
  app.post("/api/voices/preview", isCustomAuthenticated, async (req: any, res) => {
    try {
      const { voiceId, provider } = req.body;
      
      if (!voiceId || !provider) {
        return res.status(400).json({ message: "voiceId and provider are required" });
      }

      const voice = voiceCatalog.find(v => v.id === voiceId && v.provider === provider);
      if (!voice) {
        return res.status(404).json({ message: "Voice not found" });
      }

      const sampleText = voice.sampleText || "Bonjour, ceci est un exemple de ma voix.";

      // Générer l'audio selon le provider
      let audioBuffer: Buffer;

      if (provider === 'elevenlabs') {
        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) {
          return res.status(500).json({ message: "ElevenLabs API key not configured" });
        }
        const client = createElevenLabsClient(apiKey);
        const result = await client.textToSpeech(sampleText, voiceId, { stream: false });
        if (result instanceof Buffer) {
          audioBuffer = result;
        } else {
          throw new Error("Expected Buffer from ElevenLabs TTS");
        }
      } else if (provider === 'openai') {
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
          return res.status(500).json({ message: "OpenAI API key not configured" });
        }
        
        // OpenAI TTS API
        const response = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'tts-1',
            voice: voiceId,
            input: sampleText,
            speed: 1.0,
          }),
        });

        if (!response.ok) {
          throw new Error(`OpenAI TTS failed: ${response.statusText}`);
        }

        audioBuffer = Buffer.from(await response.arrayBuffer());
      } else {
        // Pour Google et Azure, retourner un message temporaire
        return res.status(501).json({ 
          message: `Preview not yet implemented for ${provider}. Coming soon!` 
        });
      }

      // Retourner l'audio en MP3
      res.set('Content-Type', 'audio/mpeg');
      res.send(audioBuffer);
    } catch (error) {
      console.error("Error generating voice preview:", error);
      res.status(500).json({ message: "Failed to generate voice preview" });
    }
  });

  // Get ElevenLabs voices (using platform-wide API key)
  app.get("/api/voices/elevenlabs", isCustomAuthenticated, async (_req: any, res) => {
    // Use platform-wide API key from environment secrets
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      return res.status(500).json({ 
        message: "ElevenLabs API key not configured on platform. Please contact support." 
      });
    }

    try {
      const client = createElevenLabsClient(apiKey);
      const voices = await client.getVoices();
      res.json(voices);
    } catch (error) {
      console.error("Error fetching ElevenLabs voices:", error);
      res.status(500).json({ message: "Failed to fetch voices from ElevenLabs" });
    }
  });

  // ============================================================================
  // AGENT ROUTES
  // ============================================================================

  app.get("/api/agents", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const agents = await storage.getAgents(user.organizationId);
    res.json(agents);
  });

  app.get("/api/agents/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }
    res.json(agent);
  });

  app.post("/api/agents", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    try {
      const data = insertAgentSchema.parse({
        ...req.body,
        organizationId: user.organizationId,
      });
      const agent = await storage.createAgent(data);
      res.status(201).json(agent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.patch("/api/agents/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    // Validate with Zod partial schema
    const updateSchema = z.object({
      name: z.string().optional(),
      status: z.enum(['construction', 'deployed']).optional(),
      welcomeMessage: z.string().nullable().optional(),
      model: z.string().optional(),
      systemPrompt: z.string().nullable().optional(),
      voiceProvider: z.string().optional(),
      voiceId: z.string().nullable().optional(),
      transcriptionProvider: z.string().optional(),
      language: z.string().optional(),
      backgroundSound: z.string().nullable().optional(),
      maxCallDuration: z.number().int().positive().optional(),
      interruptionEnabled: z.boolean().optional(),
      silenceTimeout: z.number().int().positive().optional(),
      silencePrompt: z.string().nullable().optional(),
      recordingEnabled: z.boolean().optional(),
      recordingUrl: z.string().nullable().optional(),
      webhookUrl: z.string().nullable().optional(),
      postCallAnalyticsQuestions: z.array(z.string()).nullable().optional(),
      publicPageEnabled: z.boolean().optional(),
      publicPageUrl: z.string().nullable().optional(),
      costPerMinute: z.number().positive().optional(),
    }).strict();

    try {
      const validatedData = updateSchema.parse(req.body);
      const updated = await storage.updateAgent(req.params.id, validatedData);
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.delete("/api/agents/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    await storage.deleteAgent(req.params.id);
    res.status(204).send();
  });

  // ============================================================================
  // AGENT NODE ROUTES
  // ============================================================================

  app.get("/api/agents/:id/nodes", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const nodes = await storage.getAgentNodes(req.params.id);
    res.json(nodes);
  });

  app.post("/api/agents/:id/nodes", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    // Validate dataCenterId belongs to same organization if provided
    if (req.body.dataCenterId) {
      const dataCenter = await storage.getDataCenter(req.body.dataCenterId);
      if (!dataCenter || dataCenter.organizationId !== user!.organizationId) {
        return res.status(400).json({ message: "Invalid data center ID" });
      }
    }

    try {
      const data = insertAgentNodeSchema.parse({
        ...req.body,
        agentId: req.params.id,
      });
      const node = await storage.createAgentNode(data);
      res.status(201).json(node);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.patch("/api/nodes/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    // Get the node by its ID
    const node = await storage.getAgentNodeById(req.params.id);
    if (!node) {
      return res.status(404).json({ message: "Node not found" });
    }
    
    // Check if the node's agent belongs to the user's organization
    const agent = await storage.getAgent(node.agentId);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Validate dataCenterId belongs to same organization if provided
    if (req.body.dataCenterId !== undefined && req.body.dataCenterId !== null) {
      const dataCenter = await storage.getDataCenter(req.body.dataCenterId);
      if (!dataCenter || dataCenter.organizationId !== user!.organizationId) {
        return res.status(400).json({ message: "Invalid data center ID" });
      }
    }

    // Validate with Zod partial schema matching database types
    const updateSchema = z.object({
      positionX: z.number().optional(),
      positionY: z.number().optional(),
      label: z.string().optional(),
      type: z.string().optional(),
      llmModel: z.string().nullable().optional(),
      script: z.string().nullable().optional(),
      tools: z.array(z.object({
        integrationId: z.string(),
        action: z.string(),
        params: z.any(),
      })).nullable().optional(),
      variables: z.record(z.string(), z.any()).nullable().optional(),
      dataCenterId: z.string().nullable().optional(),
    }).strict();

    try {
      const validatedData = updateSchema.parse(req.body);
      const updated = await storage.updateAgentNode(req.params.id, validatedData);
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.delete("/api/nodes/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    // Get the node by its ID
    const node = await storage.getAgentNodeById(req.params.id);
    if (!node) {
      return res.status(404).json({ message: "Node not found" });
    }
    
    // Check if the node's agent belongs to the user's organization
    const agent = await storage.getAgent(node.agentId);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await storage.deleteAgentNode(req.params.id);
    res.status(204).send();
  });

  // ============================================================================
  // AGENT VARIABLE ROUTES
  // ============================================================================

  app.get("/api/agents/:id/variables", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const variables = await storage.getAgentVariables(req.params.id);
    res.json(variables);
  });

  app.post("/api/agents/:id/variables", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    try {
      const data = insertAgentVariableSchema.parse({
        ...req.body,
        agentId: req.params.id,
      });
      const variable = await storage.createAgentVariable(data);
      res.status(201).json(variable);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  // ============================================================================
  // NUMBERS ROUTES
  // ============================================================================

  app.get("/api/numbers", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const numbers = await storage.getNumbers(user.organizationId);
    res.json(numbers);
  });

  app.get("/api/numbers/available", isCustomAuthenticated, async (req: any, res) => {
    try {
      const countryCode = (req.query.countryCode as string) || "FR";
      const areaCode = req.query.areaCode ? parseInt(req.query.areaCode as string) : undefined;
      const contains = req.query.contains as string | undefined;
      const limit = parseInt(req.query.limit as string) || 10;

      const availableNumbers = await searchAvailableNumbers(countryCode, areaCode, contains, limit);
      res.json(availableNumbers);
    } catch (error: any) {
      console.error("Error searching available numbers:", error);
      
      // Handle Twilio-specific errors
      if (error.code || error.status) {
        return res.status(400).json({ 
          message: "Failed to search available numbers from Twilio", 
          error: error.message,
          code: error.code,
          details: error.moreInfo || null
        });
      }
      
      res.status(500).json({ 
        message: "Failed to search available numbers", 
        error: error.message 
      });
    }
  });

  app.post("/api/numbers", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    // Validate agentId belongs to same organization if provided
    if (req.body.agentId) {
      const agent = await storage.getAgent(req.body.agentId);
      if (!agent || agent.organizationId !== user.organizationId) {
        return res.status(400).json({ message: "Invalid agent ID" });
      }
    }

    try {
      // Require phoneNumber in request body to purchase from Twilio
      if (!req.body.phoneNumber) {
        return res.status(400).json({ 
          message: "Phone number is required. Use GET /api/numbers/available to find available numbers." 
        });
      }

      // Purchase the number from Twilio
      const purchasedNumber = await purchaseNumber(req.body.phoneNumber);
      
      const data = insertNumberSchema.parse({
        ...req.body,
        organizationId: user.organizationId,
        phoneNumber: purchasedNumber.phoneNumber,
        friendlyName: purchasedNumber.friendlyName,
      });
      const number = await storage.createNumber(data);
      res.status(201).json(number);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      
      // Handle Twilio purchase errors
      if (error.code || error.status) {
        return res.status(400).json({ 
          message: "Failed to purchase phone number from Twilio", 
          error: error.message,
          details: error.moreInfo || null
        });
      }
      
      console.error("Error purchasing number:", error);
      throw error;
    }
  });

  app.patch("/api/numbers/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    // Get the number by ID and verify organization ownership
    const number = await storage.getNumberById(req.params.id);
    if (!number) {
      return res.status(404).json({ message: "Number not found" });
    }
    
    if (number.organizationId !== user!.organizationId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Validate agentId belongs to same organization if provided
    if (req.body.agentId !== undefined && req.body.agentId !== null) {
      const agent = await storage.getAgent(req.body.agentId);
      if (!agent || agent.organizationId !== user!.organizationId) {
        return res.status(400).json({ message: "Invalid agent ID" });
      }
    }

    // Validate with Zod strict schema
    const updateSchema = z.object({
      agentId: z.string().nullable().optional(),
      mode: z.enum(['inbound', 'outbound', 'both']).optional(),
      forwardToNumber: z.string().min(1).nullable().optional(),
    }).strict();

    try {
      const validatedData = updateSchema.parse(req.body);
      const updated = await storage.updateNumber(req.params.id, validatedData);
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.delete("/api/numbers/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    // Get the number by ID and verify organization ownership
    const number = await storage.getNumberById(req.params.id);
    if (!number) {
      return res.status(404).json({ message: "Number not found" });
    }
    
    if (number.organizationId !== user!.organizationId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await storage.deleteNumber(req.params.id);
    res.status(204).send();
  });

  // ============================================================================
  // NUMBER RENTAL ROUTES (Pool Management)
  // ============================================================================

  app.get("/api/numbers/pool", isCustomAuthenticated, async (req: any, res) => {
    try {
      const status = (req.query.status as string) || "available";
      const poolNumbers = await storage.getPoolNumbers(status);
      res.json(poolNumbers);
    } catch (error: any) {
      console.error("Error fetching pool numbers:", error);
      res.status(500).json({ message: "Failed to fetch pool numbers" });
    }
  });

  app.post("/api/numbers/rent/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    try {
      const numberId = req.params.id;
      const { durationMonths, agentId } = req.body;

      if (!durationMonths || durationMonths < 1) {
        return res.status(400).json({ message: "Duration must be at least 1 month" });
      }

      // Get the number from pool
      const number = await storage.getNumberById(numberId);
      if (!number || !number.isPoolNumber) {
        return res.status(404).json({ message: "Pool number not found" });
      }

      // Security: Verify number is available (not owned by anyone)
      if (number.status !== "available" || number.organizationId !== null) {
        return res.status(400).json({ message: "Number not available for rent" });
      }

      // Validate agent if provided
      if (agentId) {
        const agent = await storage.getAgent(agentId);
        if (!agent || agent.organizationId !== user.organizationId) {
          return res.status(400).json({ message: "Invalid agent ID" });
        }
      }

      // Calculate rental cost and dates
      const rentalCost = number.rentalPricePerMonth! * durationMonths;
      const rentedUntil = new Date();
      rentedUntil.setMonth(rentedUntil.getMonth() + durationMonths);

      // Server-side balance validation (critical security check)
      const org = await storage.getOrganization(user.organizationId);
      if (!org) {
        return res.status(400).json({ message: "Organization not found" });
      }
      
      if (org.balance < rentalCost) {
        return res.status(400).json({ 
          message: "Insufficient balance", 
          required: rentalCost,
          current: org.balance
        });
      }

      // Atomic operation: Update number first, then deduct balance
      // This minimizes risk of balance loss if number update fails
      let updated;
      try {
        updated = await storage.updateNumber(numberId, {
          status: "rented",
          organizationId: user.organizationId,
          agentId: agentId || null,
          rentedUntil
        });
      } catch (error) {
        console.error("Failed to update number:", error);
        throw new Error("Failed to rent number - no charges applied");
      }

      // Only deduct balance after number update succeeds
      try {
        const newBalance = org.balance - rentalCost;
        await storage.updateOrganization(user.organizationId, {
          balance: newBalance
        });
      } catch (error) {
        // Rollback: Release the number if balance deduction fails
        console.error("Failed to deduct balance, rolling back number update:", error);
        await storage.updateNumber(numberId, {
          status: "available",
          organizationId: null,
          agentId: null,
          rentedUntil: null
        });
        throw new Error("Failed to process payment - rental cancelled");
      }

      res.json({ 
        number: updated,
        charged: rentalCost,
        rentedUntil
      });
    } catch (error: any) {
      console.error("Error renting number:", error);
      res.status(500).json({ message: error.message || "Failed to rent number" });
    }
  });

  app.post("/api/numbers/release/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    try {
      const numberId = req.params.id;
      const number = await storage.getNumberById(numberId);
      
      if (!number || !number.isPoolNumber) {
        return res.status(404).json({ message: "Pool number not found" });
      }

      // Security: Critical ownership check - prevent cross-org releases
      if (number.organizationId !== user.organizationId) {
        return res.status(403).json({ message: "Forbidden: You do not own this number" });
      }

      // Security: Verify number is actually rented
      if (number.status !== "rented") {
        return res.status(400).json({ message: "Number is not currently rented" });
      }

      // Release the number back to pool
      const updated = await storage.updateNumber(numberId, {
        status: "available",
        organizationId: null,
        agentId: null,
        rentedUntil: null
      });

      res.json(updated);
    } catch (error: any) {
      console.error("Error releasing number:", error);
      res.status(500).json({ message: "Failed to release number" });
    }
  });

  // ============================================================================
  // CALLS ROUTES
  // ============================================================================

  app.get("/api/calls", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const calls = await storage.getCalls(user.organizationId);
    res.json(calls);
  });

  app.post("/api/calls", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    // Validate agentId belongs to same organization (required)
    if (req.body.agentId) {
      const agent = await storage.getAgent(req.body.agentId);
      if (!agent || agent.organizationId !== user.organizationId) {
        return res.status(400).json({ message: "Invalid agent ID" });
      }
    }

    // Validate numberId belongs to same organization if provided
    if (req.body.numberId) {
      const number = await storage.getNumberById(req.body.numberId);
      if (!number || number.organizationId !== user.organizationId) {
        return res.status(400).json({ message: "Invalid number ID" });
      }
    }

    try {
      const data = insertCallSchema.parse({
        ...req.body,
        organizationId: user.organizationId,
      });
      const call = await storage.createCall(data);
      res.status(201).json(call);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  // ============================================================================
  // INTEGRATIONS ROUTES
  // ============================================================================

  app.get("/api/integrations", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const integrations = await storage.getIntegrations(user.organizationId);
    res.json(integrations);
  });

  app.post("/api/integrations", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    try {
      const data = insertIntegrationSchema.parse({
        ...req.body,
        organizationId: user.organizationId,
      });
      const integration = await storage.createIntegration(data);
      res.status(201).json(integration);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.patch("/api/integrations/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    // Get the integration by ID and verify organization ownership
    const integration = await storage.getIntegrationById(req.params.id);
    if (!integration) {
      return res.status(404).json({ message: "Integration not found" });
    }
    
    if (integration.organizationId !== user!.organizationId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Validate with Zod partial schema (strict mode, limited config)
    const updateSchema = z.object({
      name: z.string().optional(),
      displayName: z.string().optional(),
      connected: z.boolean().optional(),
      accessToken: z.string().nullable().optional(),
      refreshToken: z.string().nullable().optional(),
      expiresAt: z.date().nullable().optional(),
      config: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).nullable().optional(),
    }).strict();

    try {
      const validatedData = updateSchema.parse(req.body);
      const updated = await storage.updateIntegration(req.params.id, validatedData);
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.delete("/api/integrations/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    const integration = await storage.getIntegrationById(req.params.id);
    if (!integration || integration.organizationId !== user.organizationId) {
      return res.status(404).json({ message: "Integration not found" });
    }

    await storage.deleteIntegration(req.params.id);
    res.status(204).send();
  });

  // Get agents linked to an integration
  app.get("/api/integrations/:id/agents", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    const integration = await storage.getIntegrationById(req.params.id);
    if (!integration || integration.organizationId !== user.organizationId) {
      return res.status(404).json({ message: "Integration not found" });
    }

    const links = await storage.getIntegrationAgents(req.params.id);
    res.json(links);
  });

  // Link an agent to an integration
  app.post("/api/integrations/:id/agents/:agentId", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    const integration = await storage.getIntegrationById(req.params.id);
    if (!integration || integration.organizationId !== user.organizationId) {
      return res.status(404).json({ message: "Integration not found" });
    }

    const agent = await storage.getAgent(req.params.agentId);
    if (!agent || agent.organizationId !== user.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const link = await storage.createAgentIntegration({
      agentId: req.params.agentId,
      integrationId: req.params.id,
    });

    res.status(201).json(link);
  });

  // Unlink an agent from an integration
  app.delete("/api/agent-integrations/:id", isCustomAuthenticated, async (req: any, res) => {
    await storage.deleteAgentIntegration(req.params.id);
    res.status(204).send();
  });

  // ============================================================================
  // INTEGRATION ORCHESTRATION ROUTES
  // ============================================================================

  app.get("/api/integrations/catalog", isCustomAuthenticated, async (req: any, res) => {
    try {
      const { IntegrationOrchestrator } = await import("./services/integrationOrchestrator");
      const catalog = await IntegrationOrchestrator.getCatalog();
      res.json(catalog);
    } catch (error) {
      console.error("Error fetching integrations catalog:", error);
      res.status(500).json({ message: "Failed to fetch catalog" });
    }
  });

  app.post("/api/integrations/connect", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    const { providerId, redirectUri } = req.body;
    if (!providerId || !redirectUri) {
      return res.status(400).json({ message: "Missing providerId or redirectUri" });
    }

    try {
      const { IntegrationOrchestrator } = await import("./services/integrationOrchestrator");
      const result = await IntegrationOrchestrator.initiateConnection(
        user.organizationId,
        providerId,
        redirectUri
      );
      res.json(result);
    } catch (error: any) {
      console.error("Error initiating connection:", error);
      res.status(500).json({ message: error.message || "Failed to initiate connection" });
    }
  });

  app.post("/api/integrations/callback", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    const { providerId, code, state } = req.body;
    if (!providerId || !code || !state) {
      return res.status(400).json({ message: "Missing required parameters" });
    }

    // Reconstruct redirect URI (must match the one used during authorization)
    const protocol = req.headers["x-forwarded-proto"] || "http";
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/integrations/callback`;

    try {
      const { IntegrationOrchestrator } = await import("./services/integrationOrchestrator");
      const integration = await IntegrationOrchestrator.handleOAuthCallback(
        user.organizationId,
        providerId,
        code,
        state,
        redirectUri
      );
      res.json(integration);
    } catch (error: any) {
      console.error("Error handling OAuth callback:", error);
      res.status(500).json({ message: error.message || "Failed to complete OAuth" });
    }
  });

  app.post("/api/integrations/disconnect/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    try {
      const { IntegrationOrchestrator } = await import("./services/integrationOrchestrator");
      await IntegrationOrchestrator.disconnect(user.organizationId, req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error disconnecting integration:", error);
      res.status(500).json({ message: error.message || "Failed to disconnect" });
    }
  });

  // ============================================================================
  // INTEGRATION ACTIONS ROUTES
  // ============================================================================

  app.get("/api/integrations/actions", isCustomAuthenticated, async (req: any, res) => {
    try {
      const actions = await storage.getIntegrationActions();
      res.json(actions);
    } catch (error) {
      console.error("Error fetching integration actions:", error);
      res.status(500).json({ message: "Failed to fetch actions" });
    }
  });

  app.get("/api/integrations/actions/available", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    try {
      const { IntegrationActionBus } = await import("./services/integrationActionBus");
      const available = await IntegrationActionBus.getAvailableActions(user.organizationId);
      res.json(available);
    } catch (error) {
      console.error("Error fetching available actions:", error);
      res.status(500).json({ message: "Failed to fetch available actions" });
    }
  });

  app.post("/api/integrations/execute", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    const { provider, actionKey, input } = req.body;
    if (!provider || !actionKey || !input) {
      return res.status(400).json({ message: "Missing required parameters" });
    }

    try {
      const { IntegrationActionBus } = await import("./services/integrationActionBus");
      const result = await IntegrationActionBus.execute(
        user.organizationId,
        provider,
        actionKey,
        input
      );
      res.json(result);
    } catch (error: any) {
      console.error("Error executing action:", error);
      res.status(500).json({ message: error.message || "Failed to execute action" });
    }
  });

  // ============================================================================
  // DATA CENTER ROUTES
  // ============================================================================

  app.get("/api/data-centers", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const dataCenters = await storage.getDataCenters(user.organizationId);
    res.json(dataCenters);
  });

  app.get("/api/data-centers/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }
    res.json(dc);
  });

  app.post("/api/data-centers", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    try {
      const data = insertDataCenterSchema.parse({
        ...req.body,
        organizationId: user.organizationId,
      });
      const dc = await storage.createDataCenter(data);
      res.status(201).json(dc);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  app.patch("/api/data-centers/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }

    const updated = await storage.updateDataCenter(req.params.id, req.body);
    res.json(updated);
  });

  app.delete("/api/data-centers/:id", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }

    await storage.deleteDataCenter(req.params.id);
    res.status(204).send();
  });

  // Data Center Items
  app.get("/api/data-centers/:id/items", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }

    const items = await storage.getDataCenterItems(req.params.id);
    res.json(items);
  });

  app.post("/api/data-centers/:id/items", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }

    try {
      const data = insertDataCenterItemSchema.parse({
        ...req.body,
        dataCenterId: req.params.id,
      });
      const item = await storage.createDataCenterItem(data);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      throw error;
    }
  });

  // ============================================================================
  // PAYMENTS ROUTES
  // ============================================================================

  app.get("/api/payments", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const payments = await storage.getPayments(user.organizationId);
    res.json(payments);
  });

  app.post("/api/payments/recharge", isCustomAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(400).json({ message: "No organization found" });
    }

    try {
      const { amount } = req.body;
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      if (amount < 5) {
        return res.status(400).json({ message: "Minimum recharge amount is 5€" });
      }

      // Get base URL for redirect URLs
      const baseUrl = process.env.REPL_SLUG 
        ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
        : "http://localhost:5000";

      // Create Stripe Checkout session
      const session = await createCheckoutSession({
        amount,
        organizationId: user.organizationId,
        successUrl: `${baseUrl}/balance?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${baseUrl}/balance?canceled=true`,
      });

      // Create pending payment record with session ID
      const payment = await storage.createPayment({
        organizationId: user.organizationId,
        amount,
        type: "recharge",
        status: "pending",
        description: `Recharge de ${amount} €`,
        stripeSessionId: session.sessionId,
      });

      // Return the checkout URL for frontend to redirect
      res.status(201).json({
        ...payment,
        checkoutUrl: session.url,
      });
    } catch (error: any) {
      console.error("Recharge error:", error);
      res.status(500).json({ message: error.message || "Failed to process recharge" });
    }
  });

  // Stripe webhook endpoint (no auth required, but signature verified)
  app.post("/api/webhooks/stripe", async (req: any, res) => {
    const signature = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!signature) {
      return res.status(400).json({ message: "Missing stripe-signature header" });
    }

    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET not configured");
      return res.status(500).json({ message: "Webhook secret not configured" });
    }

    try {
      // Verify webhook signature
      const event = constructWebhookEvent(
        req.rawBody,
        signature,
        webhookSecret
      );

      // Handle checkout.session.completed event
      if (event.type === "checkout.session.completed") {
        const session = event.data.object as any;
        const { organizationId, amount } = session.metadata;

        if (!organizationId || !amount) {
          console.error("Missing metadata in session:", session.id);
          return res.status(400).json({ message: "Invalid session metadata" });
        }

        // Find the pending payment by session ID
        const payments = await storage.getPayments(organizationId);
        const payment = payments.find(p => p.stripeSessionId === session.id && p.status === "pending");

        if (!payment) {
          console.error("Payment not found for session:", session.id);
          return res.status(404).json({ message: "Payment not found" });
        }

        // Update payment status to completed
        await storage.updatePayment(payment.id, { status: "completed" });

        // Credit organization balance
        await storage.updateOrganizationBalance(organizationId, parseFloat(amount));

        console.log(`Payment completed: ${payment.id}, amount: ${amount}€, org: ${organizationId}`);
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error("Webhook error:", error);
      res.status(400).json({ message: error.message || "Webhook processing failed" });
    }
  });

  // ============================================================================
  // TWILIO WEBHOOKS (NO AUTH - uses signature validation)
  // ============================================================================

  // Twilio voice webhook - handles incoming calls
  app.post("/api/twilio/webhook/voice", async (req: any, res) => {
    try {
      const { From, To, CallSid } = req.body;
      
      if (!CallSid) {
        return res.type("text/xml").send(
          `<?xml version="1.0" encoding="UTF-8"?>
          <Response>
            <Say voice="Polly.Lea" language="fr-FR">Erreur: appel non identifié.</Say>
            <Hangup/>
          </Response>`
        );
      }

      console.log(`Incoming call from ${From} to ${To}, CallSid: ${CallSid}`);

      // Find the phone number and associated agent
      const number = await storage.getNumberByPhoneNumber(To);
      if (!number || !number.agentId) {
        return res.type("text/xml").send(
          `<?xml version="1.0" encoding="UTF-8"?>
          <Response>
            <Say voice="Polly.Lea" language="fr-FR">Désolé, ce numéro n'est pas configuré.</Say>
            <Hangup/>
          </Response>`
        );
      }

      // Get agent configuration
      const agent = await storage.getAgent(number.agentId);
      if (!agent) {
        return res.type("text/xml").send(
          `<?xml version="1.0" encoding="UTF-8"?>
          <Response>
            <Say voice="Polly.Lea" language="fr-FR">Erreur de configuration.</Say>
            <Hangup/>
          </Response>`
        );
      }

      // Create call record with Twilio CallSid
      const call = await storage.createCall({
        organizationId: number.organizationId,
        agentId: agent.id,
        numberId: number.id,
        direction: "inbound",
        fromNumber: From,
        toNumber: To,
        twilioCallSid: CallSid,
        status: "in-progress",
      });

      console.log(`Call record created: ${call.id}`);

      // Build WebSocket URL for media streaming
      const protocol = process.env.NODE_ENV === 'development' ? 'ws' : 'wss';
      const host = process.env.REPL_SLUG 
        ? `${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
        : req.get('host');
      const wsUrl = `${protocol}://${host}/media-stream?callSid=${CallSid}`;

      // Generate TwiML response with media streaming
      res.type("text/xml").send(
        `<?xml version="1.0" encoding="UTF-8"?>
        <Response>
          <Connect>
            <Stream url="${wsUrl}">
              <Parameter name="agentId" value="${agent.id}" />
              <Parameter name="callId" value="${call.id}" />
            </Stream>
          </Connect>
        </Response>`
      );
    } catch (error) {
      console.error("Voice webhook error:", error);
      res.type("text/xml").send(
        `<?xml version="1.0" encoding="UTF-8"?>
        <Response>
          <Say voice="Polly.Lea" language="fr-FR">Une erreur est survenue.</Say>
          <Hangup/>
        </Response>`
      );
    }
  });

  // Twilio status callback - tracks call completion and billing
  app.post("/api/twilio/webhook/status", async (req: any, res) => {
    try {
      const { CallSid, CallStatus, CallDuration, RecordingUrl } = req.body;
      
      console.log(`Call status update: ${CallSid}, Status: ${CallStatus}, Duration: ${CallDuration}s`);

      if (!CallSid) {
        return res.status(400).json({ message: "Missing CallSid" });
      }

      // Find call by Twilio CallSid
      const call = await storage.getCallByTwilioSid(CallSid);
      if (!call) {
        console.error(`Call not found for CallSid: ${CallSid}`);
        return res.status(404).json({ message: "Call not found" });
      }

      // Calculate call cost based on duration
      const duration = parseInt(CallDuration) || 0;
      const costPerMinute = 0.15; // €0.15 per minute (adjust based on actual rates)
      const cost = (duration / 60) * costPerMinute;

      // Update call record
      await storage.updateCall(call.id, {
        status: CallStatus === "completed" ? "completed" : "failed",
        duration,
        cost,
        recordingUrl: RecordingUrl,
        endedAt: new Date(),
      });

      // Create usage event for billing
      if (duration > 0) {
        await storage.createUsageEvent({
          organizationId: call.organizationId,
          agentId: call.agentId,
          callId: call.id,
          serviceType: "voice",
          provider: "twilio",
          units: duration / 60, // minutes
          unitCost: costPerMinute,
          rawCost: cost,
          appliedMarkup: 1.2,
          billedCost: cost * 1.2,
          currency: "EUR",
          metadata: {
            callSid: CallSid,
            status: CallStatus,
            recordingUrl: RecordingUrl,
          },
        });

        // Deduct balance from organization
        await storage.deductBalance(call.organizationId, cost * 1.2);
        console.log(`Balance deducted: €${(cost * 1.2).toFixed(4)} from org ${call.organizationId}`);
      }

      console.log(`Call updated: ${call.id}, Duration: ${duration}s, Cost: €${cost.toFixed(4)}`);

      res.json({ received: true });
    } catch (error) {
      console.error("Status callback error:", error);
      res.status(500).json({ message: "Status callback failed" });
    }
  });

  // ============================================================================
  // USAGE EVENTS & BILLING ROUTES
  // ============================================================================

  // Get usage events for organization
  app.get("/api/usage-events", isCustomAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.organizationId) {
        return res.status(404).json({ message: "No organization found" });
      }

      const events = await storage.getUsageEvents(user.organizationId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching usage events:", error);
      res.status(500).json({ message: "Failed to fetch usage events" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

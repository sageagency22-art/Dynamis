import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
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

// ============================================================================
// SECURITY UTILITIES
// ============================================================================

/**
 * Remove sensitive API keys from organization object before sending to client.
 * This prevents accidental exposure of secrets in any route that returns org data.
 */
function sanitizeOrganization(org: Organization): Omit<Organization, 'openaiApiKey' | 'anthropicApiKey' | 'elevenLabsApiKey' | 'deepgramApiKey' | 'azureApiKey' | 'googleApiKey' | 'mistralApiKey'> {
  const { 
    openaiApiKey, 
    anthropicApiKey, 
    elevenLabsApiKey, 
    deepgramApiKey, 
    azureApiKey, 
    googleApiKey, 
    mistralApiKey, 
    ...safeOrg 
  } = org;
  return safeOrg;
}

/**
 * Mask an API key for display (show only last 4 characters).
 */
function maskApiKey(key: string | null): string | null {
  if (!key) return null;
  if (key.length <= 4) return "****";
  return "****" + key.slice(-4);
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Auth
  await setupAuth(app);

  // ============================================================================
  // AUTHENTICATION ROUTES
  // ============================================================================

  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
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
          balance: 50, // Initial free credits
        });

        const updatedUser = await storage.upsertUser({
          ...user,
          organizationId: org.id,
        });

        return res.json(updatedUser);
      }

      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // ============================================================================
  // ORGANIZATION ROUTES
  // ============================================================================

  app.get("/api/organization", isAuthenticated, async (req: any, res) => {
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

  // Get organization API keys (masked for security)
  app.get("/api/organization/api-keys", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(404).json({ message: "No organization found" });
    }

    const org = await storage.getOrganization(user.organizationId);
    if (!org) {
      return res.status(404).json({ message: "Organization not found" });
    }

    // Return masked keys for display
    res.json({
      openaiApiKey: maskApiKey(org.openaiApiKey),
      anthropicApiKey: maskApiKey(org.anthropicApiKey),
      elevenLabsApiKey: maskApiKey(org.elevenLabsApiKey),
      deepgramApiKey: maskApiKey(org.deepgramApiKey),
      azureApiKey: maskApiKey(org.azureApiKey),
      googleApiKey: maskApiKey(org.googleApiKey),
      mistralApiKey: maskApiKey(org.mistralApiKey),
    });
  });

  // Update organization API keys
  app.patch("/api/organization/api-keys", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(404).json({ message: "No organization found" });
    }

    // Validate request body - reject masked placeholders to prevent key corruption
    const apiKeyValidator = z.string()
      .refine(val => !val.startsWith("****"), {
        message: "Cannot update with masked placeholder - provide real API key or omit field"
      })
      .optional();

    const apiKeysSchema = z.object({
      openaiApiKey: apiKeyValidator,
      anthropicApiKey: apiKeyValidator,
      elevenLabsApiKey: apiKeyValidator,
      deepgramApiKey: apiKeyValidator,
      azureApiKey: apiKeyValidator,
      googleApiKey: apiKeyValidator,
      mistralApiKey: apiKeyValidator,
    });

    try {
      const validatedBody = apiKeysSchema.parse(req.body);
      const updateData: any = {};
      
      // Only update keys that are provided (validation ensures no masked values)
      if (validatedBody.openaiApiKey) {
        updateData.openaiApiKey = validatedBody.openaiApiKey;
      }
      if (validatedBody.anthropicApiKey) {
        updateData.anthropicApiKey = validatedBody.anthropicApiKey;
      }
      if (validatedBody.elevenLabsApiKey) {
        updateData.elevenLabsApiKey = validatedBody.elevenLabsApiKey;
      }
      if (validatedBody.deepgramApiKey) {
        updateData.deepgramApiKey = validatedBody.deepgramApiKey;
      }
      if (validatedBody.azureApiKey) {
        updateData.azureApiKey = validatedBody.azureApiKey;
      }
      if (validatedBody.googleApiKey) {
        updateData.googleApiKey = validatedBody.googleApiKey;
      }
      if (validatedBody.mistralApiKey) {
        updateData.mistralApiKey = validatedBody.mistralApiKey;
      }

      // Don't update if no valid keys provided
      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ message: "No API keys provided for update" });
      }

      const updated = await storage.updateOrganization(user.organizationId, updateData);
      
      // Return masked keys for display
      res.json({
        openaiApiKey: maskApiKey(updated.openaiApiKey),
        anthropicApiKey: maskApiKey(updated.anthropicApiKey),
        elevenLabsApiKey: maskApiKey(updated.elevenLabsApiKey),
        deepgramApiKey: maskApiKey(updated.deepgramApiKey),
        azureApiKey: maskApiKey(updated.azureApiKey),
        googleApiKey: maskApiKey(updated.googleApiKey),
        mistralApiKey: maskApiKey(updated.mistralApiKey),
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Error updating API keys:", error);
      res.status(500).json({ message: "Failed to update API keys" });
    }
  });

  // ============================================================================
  // AI PROVIDER ROUTES
  // ============================================================================

  // Get available LLM models with metadata
  app.get("/api/models", isAuthenticated, async (_req, res) => {
    try {
      const models = getLLMModels();
      res.json(models);
    } catch (error) {
      console.error("Error fetching models:", error);
      res.status(500).json({ message: "Failed to fetch models" });
    }
  });

  // Get available voice providers
  app.get("/api/voice-providers", isAuthenticated, async (_req, res) => {
    try {
      const providers = getVoiceProviders();
      res.json(providers);
    } catch (error) {
      console.error("Error fetching voice providers:", error);
      res.status(500).json({ message: "Failed to fetch voice providers" });
    }
  });

  // Get available transcription providers
  app.get("/api/transcription-providers", isAuthenticated, async (_req, res) => {
    try {
      const providers = getTranscriptionProviders();
      res.json(providers);
    } catch (error) {
      console.error("Error fetching transcription providers:", error);
      res.status(500).json({ message: "Failed to fetch transcription providers" });
    }
  });

  // Get ElevenLabs voices
  app.get("/api/voices/elevenlabs", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.status(404).json({ message: "No organization found" });
    }

    const org = await storage.getOrganization(user.organizationId);
    if (!org?.elevenLabsApiKey) {
      return res.status(400).json({ message: "ElevenLabs API key not configured" });
    }

    try {
      const client = createElevenLabsClient(org.elevenLabsApiKey);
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

  app.get("/api/agents", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const agents = await storage.getAgents(user.organizationId);
    res.json(agents);
  });

  app.get("/api/agents/:id", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }
    res.json(agent);
  });

  app.post("/api/agents", isAuthenticated, async (req: any, res) => {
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

  app.patch("/api/agents/:id", isAuthenticated, async (req: any, res) => {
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

  app.delete("/api/agents/:id", isAuthenticated, async (req: any, res) => {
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

  app.get("/api/agents/:id/nodes", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const nodes = await storage.getAgentNodes(req.params.id);
    res.json(nodes);
  });

  app.post("/api/agents/:id/nodes", isAuthenticated, async (req: any, res) => {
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

  app.patch("/api/nodes/:id", isAuthenticated, async (req: any, res) => {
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

  app.delete("/api/nodes/:id", isAuthenticated, async (req: any, res) => {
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

  app.get("/api/agents/:id/variables", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const agent = await storage.getAgent(req.params.id);
    if (!agent || agent.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const variables = await storage.getAgentVariables(req.params.id);
    res.json(variables);
  });

  app.post("/api/agents/:id/variables", isAuthenticated, async (req: any, res) => {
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

  app.get("/api/numbers", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const numbers = await storage.getNumbers(user.organizationId);
    res.json(numbers);
  });

  app.get("/api/numbers/available", isAuthenticated, async (req: any, res) => {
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

  app.post("/api/numbers", isAuthenticated, async (req: any, res) => {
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

  app.patch("/api/numbers/:id", isAuthenticated, async (req: any, res) => {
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

  app.delete("/api/numbers/:id", isAuthenticated, async (req: any, res) => {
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
  // CALLS ROUTES
  // ============================================================================

  app.get("/api/calls", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const calls = await storage.getCalls(user.organizationId);
    res.json(calls);
  });

  app.post("/api/calls", isAuthenticated, async (req: any, res) => {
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

  app.get("/api/integrations", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const integrations = await storage.getIntegrations(user.organizationId);
    res.json(integrations);
  });

  app.post("/api/integrations", isAuthenticated, async (req: any, res) => {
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

  app.patch("/api/integrations/:id", isAuthenticated, async (req: any, res) => {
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

  // ============================================================================
  // DATA CENTER ROUTES
  // ============================================================================

  app.get("/api/data-centers", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const dataCenters = await storage.getDataCenters(user.organizationId);
    res.json(dataCenters);
  });

  app.get("/api/data-centers/:id", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }
    res.json(dc);
  });

  app.post("/api/data-centers", isAuthenticated, async (req: any, res) => {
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

  app.patch("/api/data-centers/:id", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }

    const updated = await storage.updateDataCenter(req.params.id, req.body);
    res.json(updated);
  });

  app.delete("/api/data-centers/:id", isAuthenticated, async (req: any, res) => {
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
  app.get("/api/data-centers/:id/items", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    const dc = await storage.getDataCenter(req.params.id);
    if (!dc || dc.organizationId !== user?.organizationId) {
      return res.status(404).json({ message: "Data center not found" });
    }

    const items = await storage.getDataCenterItems(req.params.id);
    res.json(items);
  });

  app.post("/api/data-centers/:id/items", isAuthenticated, async (req: any, res) => {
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

  app.get("/api/payments", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const user = await storage.getUser(userId);
    
    if (!user?.organizationId) {
      return res.json([]);
    }

    const payments = await storage.getPayments(user.organizationId);
    res.json(payments);
  });

  app.post("/api/payments/recharge", isAuthenticated, async (req: any, res) => {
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

  const httpServer = createServer(app);
  return httpServer;
}

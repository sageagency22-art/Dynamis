import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
  integer,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// SESSION & AUTH TABLES (Required for Replit Auth)
// ============================================================================

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  
  // Auth fields for custom email/password authentication
  passwordHash: varchar("password_hash", { length: 255 }), // bcrypt hash
  emailVerified: boolean("email_verified").default(false),
  emailVerificationToken: varchar("email_verification_token", { length: 255 }),
  emailVerificationExpires: timestamp("email_verification_expires"),
  passwordResetToken: varchar("password_reset_token", { length: 255 }),
  passwordResetExpires: timestamp("password_reset_expires"),
  
  // OAuth fields for Google login
  googleId: varchar("google_id"),
  authProvider: varchar("auth_provider", { length: 20 }).default("email"), // "email" | "google" | "replit"
  
  organizationId: varchar("organization_id").references(() => organizations.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ============================================================================
// CORE TABLES
// ============================================================================

export const organizations = pgTable("organizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  balance: real("balance").default(0).notNull(), // Credit balance in euros
  
  // DEPRECATED: API keys now centralized via Replit Secrets (SaaS model)
  // These columns kept for migration safety - will be removed after data cleanup
  openaiApiKey: text("openai_api_key"),
  anthropicApiKey: text("anthropic_api_key"),
  elevenLabsApiKey: text("elevenlabs_api_key"),
  deepgramApiKey: text("deepgram_api_key"),
  azureApiKey: text("azure_api_key"),
  googleApiKey: text("google_api_key"),
  mistralApiKey: text("mistral_api_key"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const agents = pgTable("agents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("construction"), // "construction" | "deployed"
  
  // Agent configuration
  welcomeMessage: text("welcome_message"),
  model: varchar("model", { length: 50 }).default("gpt-4o"), // e.g., "gpt-4o", "gpt-5", "gemini-pro"
  systemPrompt: text("system_prompt"),
  
  // Voice configuration
  voiceProvider: varchar("voice_provider", { length: 50 }).default("elevenlabs"), // "azure" | "elevenlabs" | "cartesia" | "openai" | "google"
  voiceId: varchar("voice_id", { length: 100 }),
  transcriptionProvider: varchar("transcription_provider", { length: 50 }).default("deepgram"), // "azure" | "gladia" | "deepgram"
  language: varchar("language", { length: 10 }).default("fr-FR"),
  backgroundSound: text("background_sound_url"),
  
  // Advanced settings
  maxCallDuration: integer("max_call_duration").default(600), // seconds
  interruptionEnabled: boolean("interruption_enabled").default(true),
  silenceTimeout: integer("silence_timeout").default(5), // seconds
  silencePrompt: text("silence_prompt"),
  recordingEnabled: boolean("recording_enabled").default(true),
  recordingUrl: text("recording_url"),
  
  // Data & Analytics
  webhookUrl: text("webhook_url"),
  postCallAnalyticsQuestions: jsonb("post_call_analytics_questions").$type<string[]>(),
  
  // Share settings
  publicPageEnabled: boolean("public_page_enabled").default(false),
  publicPageUrl: varchar("public_page_url", { length: 100 }).unique(),
  
  // Statistics
  totalCalls: integer("total_calls").default(0),
  totalMinutes: real("total_minutes").default(0),
  totalCost: real("total_cost").default(0),
  costPerMinute: real("cost_per_minute").default(0.15), // in euros
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const agentNodes = pgTable("agent_nodes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  agentId: varchar("agent_id").notNull().references(() => agents.id, { onDelete: 'cascade' }),
  
  // Node positioning
  positionX: real("position_x").notNull(),
  positionY: real("position_y").notNull(),
  
  // Node configuration
  type: varchar("type", { length: 50 }).notNull(), // "start" | "qualification" | "action" | "end"
  label: text("label").notNull(),
  
  // LLM configuration
  llmModel: varchar("llm_model", { length: 50 }),
  script: text("script"),
  
  // Tools and integrations
  tools: jsonb("tools").$type<Array<{ integrationId: string; action: string; params?: any }>>(),
  
  // Variables
  variables: jsonb("variables").$type<Record<string, any>>(),
  
  // Database connection
  dataCenterId: varchar("data_center_id").references(() => dataCenters.id),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const agentNodeConnections = pgTable("agent_node_connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  agentId: varchar("agent_id").notNull().references(() => agents.id, { onDelete: 'cascade' }),
  sourceNodeId: varchar("source_node_id").notNull().references(() => agentNodes.id, { onDelete: 'cascade' }),
  targetNodeId: varchar("target_node_id").notNull().references(() => agentNodes.id, { onDelete: 'cascade' }),
  condition: text("condition"), // Optional condition for the connection
  createdAt: timestamp("created_at").defaultNow(),
});

export const agentVariables = pgTable("agent_variables", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  agentId: varchar("agent_id").notNull().references(() => agents.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // "string" | "number" | "boolean" | "array" | "object"
  description: text("description"),
  initialValue: text("initial_value"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const numbers = pgTable("numbers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").references(() => organizations.id), // Nullable for pool numbers
  phoneNumber: varchar("phone_number", { length: 20 }).notNull().unique(),
  agentId: varchar("agent_id").references(() => agents.id),
  mode: varchar("mode", { length: 20 }).default("inbound"), // "inbound" | "outbound" | "both"
  twilioSid: varchar("twilio_sid", { length: 100 }),
  
  // Call forwarding/redirection
  forwardToNumber: varchar("forward_to_number", { length: 20 }), // Optional: redirect calls to this number
  
  // Rental management
  status: varchar("status", { length: 20 }).default("available"), // "available" | "rented" | "custom"
  isPoolNumber: boolean("is_pool_number").default(false), // true = pre-bought pool number, false = custom number
  rentalPricePerMonth: real("rental_price_per_month").default(2.00), // Price charged to customer (€)
  costPerMonth: real("cost_per_month").default(1.15), // Actual Twilio cost (€)
  rentedUntil: timestamp("rented_until"), // Expiration date for rental
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const calls = pgTable("calls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  agentId: varchar("agent_id").notNull().references(() => agents.id),
  numberId: varchar("number_id").references(() => numbers.id),
  
  // Call details
  direction: varchar("direction", { length: 10 }).notNull(), // "inbound" | "outbound"
  fromNumber: varchar("from_number", { length: 20 }),
  toNumber: varchar("to_number", { length: 20 }),
  twilioCallSid: varchar("twilio_call_sid", { length: 100 }), // Twilio unique call identifier
  
  // Call metrics
  duration: integer("duration"), // seconds
  cost: real("cost"),
  status: varchar("status", { length: 20 }).default("in-progress"), // "in-progress" | "completed" | "failed" | "no-answer"
  
  // Recording and transcript
  recordingUrl: text("recording_url"),
  transcription: text("transcription"),
  
  // Analytics
  analyticsData: jsonb("analytics_data").$type<Record<string, any>>(),
  
  startedAt: timestamp("started_at").defaultNow(),
  endedAt: timestamp("ended_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const integrations = pgTable("integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  
  // Integration details
  name: text("name").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // "google-calendar" | "notion" | "stripe" | "crm" | etc.
  displayName: text("display_name").notNull(),
  iconUrl: text("icon_url"),
  
  // Provider information
  provider: varchar("provider", { length: 50 }).notNull(), // "google" | "notion" | "hubspot" | "slack" | etc.
  connectorType: varchar("connector_type", { length: 20 }).notNull().default("manual"), // "replit" | "manual"
  connectorId: varchar("connector_id", { length: 200 }), // For Replit connectors: connector ID
  scopes: text("scopes").array(), // OAuth scopes requested
  
  // Connection status
  connected: boolean("connected").default(false),
  
  // OAuth tokens (encrypted in production, null for Replit connectors)
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  expiresAt: timestamp("expires_at"),
  
  // Metadata
  metadata: jsonb("metadata").$type<Record<string, any>>(), // Provider-specific data (email, workspace, etc.)
  
  // Configuration
  config: jsonb("config").$type<Record<string, any>>(),
  
  lastSyncedAt: timestamp("last_synced_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Integration Actions Registry - defines available actions per provider
export const integrationActions = pgTable("integration_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Action identification
  provider: varchar("provider", { length: 50 }).notNull(), // "google-calendar" | "notion" | etc.
  actionKey: varchar("action_key", { length: 100 }).notNull(), // "createEvent" | "createPage" | etc.
  displayName: text("display_name").notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }), // "calendar" | "tasks" | "crm" | etc.
  
  // Schema and configuration
  inputSchema: jsonb("input_schema").$type<Record<string, any>>(), // JSON schema for parameters
  outputSchema: jsonb("output_schema").$type<Record<string, any>>(), // Expected response structure
  
  // Version and availability
  version: varchar("version", { length: 20 }).default("1.0.0"),
  enabled: boolean("enabled").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Agent-Integration Linking (many-to-many)
export const agentIntegrations = pgTable("agent_integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  agentId: varchar("agent_id").notNull().references(() => agents.id, { onDelete: 'cascade' }),
  integrationId: varchar("integration_id").notNull().references(() => integrations.id, { onDelete: 'cascade' }),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  
  // Configuration for this specific agent-integration link
  enabled: boolean("enabled").default(true),
  config: jsonb("config").$type<Record<string, any>>(), // Agent-specific integration settings
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const dataCenters = pgTable("data_centers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(),
  description: text("description"),
  
  // Schema definition
  columns: jsonb("columns").$type<Array<{ id: string; name: string; type: string }>>().notNull(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const dataCenterItems = pgTable("data_center_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dataCenterId: varchar("data_center_id").notNull().references(() => dataCenters.id, { onDelete: 'cascade' }),
  
  // Dynamic data storage
  data: jsonb("data").notNull().$type<Record<string, any>>(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  
  amount: real("amount").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // "recharge" | "subscription" | "usage"
  status: varchar("status", { length: 20 }).default("completed"), // "completed" | "pending" | "failed"
  
  stripePaymentId: varchar("stripe_payment_id", { length: 100 }),
  stripeSessionId: varchar("stripe_session_id", { length: 100 }),
  description: text("description"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const usageEvents = pgTable("usage_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  agentId: varchar("agent_id").references(() => agents.id),
  callId: varchar("call_id").references(() => calls.id),
  
  // Service details
  serviceType: varchar("service_type", { length: 50 }).notNull(), // "llm" | "voice" | "transcription"
  provider: varchar("provider", { length: 50 }).notNull(), // "openai" | "elevenlabs" | "deepgram" etc.
  model: varchar("model", { length: 100 }), // Specific model/voice used
  
  // Usage metrics
  units: real("units").notNull(), // tokens, minutes, characters depending on service
  unitCost: real("unit_cost").notNull(), // Cost per unit in euros
  rawCost: real("raw_cost").notNull(), // Actual cost from provider
  appliedMarkup: real("applied_markup").default(1.2), // Markup multiplier (1.2 = 20% markup)
  billedCost: real("billed_cost").notNull(), // Final cost charged to client
  currency: varchar("currency", { length: 3 }).default("EUR"),
  
  // Metadata for detailed tracking
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  
  occurredAt: timestamp("occurred_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================================================
// RELATIONS
// ============================================================================

export const organizationsRelations = relations(organizations, ({ many }) => ({
  users: many(users),
  agents: many(agents),
  numbers: many(numbers),
  calls: many(calls),
  integrations: many(integrations),
  dataCenters: many(dataCenters),
  payments: many(payments),
  usageEvents: many(usageEvents),
}));

export const usersRelations = relations(users, ({ one }) => ({
  organization: one(organizations, {
    fields: [users.organizationId],
    references: [organizations.id],
  }),
}));

export const agentsRelations = relations(agents, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [agents.organizationId],
    references: [organizations.id],
  }),
  nodes: many(agentNodes),
  variables: many(agentVariables),
  calls: many(calls),
  nodeConnections: many(agentNodeConnections),
}));

export const agentNodesRelations = relations(agentNodes, ({ one }) => ({
  agent: one(agents, {
    fields: [agentNodes.agentId],
    references: [agents.id],
  }),
  dataCenter: one(dataCenters, {
    fields: [agentNodes.dataCenterId],
    references: [dataCenters.id],
  }),
}));

export const dataCentersRelations = relations(dataCenters, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [dataCenters.organizationId],
    references: [organizations.id],
  }),
  items: many(dataCenterItems),
}));

// ============================================================================
// ZOD SCHEMAS & TYPES
// ============================================================================

// Organizations
export const insertOrganizationSchema = createInsertSchema(organizations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type Organization = typeof organizations.$inferSelect;

// Users
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Agents
export const insertAgentSchema = createInsertSchema(agents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  totalCalls: true,
  totalMinutes: true,
  totalCost: true,
});
export type InsertAgent = z.infer<typeof insertAgentSchema>;
export type Agent = typeof agents.$inferSelect;

// Agent Nodes
export const insertAgentNodeSchema = createInsertSchema(agentNodes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertAgentNode = z.infer<typeof insertAgentNodeSchema>;
export type AgentNode = typeof agentNodes.$inferSelect;

// Agent Node Connections
export const insertAgentNodeConnectionSchema = createInsertSchema(agentNodeConnections).omit({
  id: true,
  createdAt: true,
});
export type InsertAgentNodeConnection = z.infer<typeof insertAgentNodeConnectionSchema>;
export type AgentNodeConnection = typeof agentNodeConnections.$inferSelect;

// Agent Variables
export const insertAgentVariableSchema = createInsertSchema(agentVariables).omit({
  id: true,
  createdAt: true,
});
export type InsertAgentVariable = z.infer<typeof insertAgentVariableSchema>;
export type AgentVariable = typeof agentVariables.$inferSelect;

// Numbers
export const insertNumberSchema = createInsertSchema(numbers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertNumber = z.infer<typeof insertNumberSchema>;
export type Number = typeof numbers.$inferSelect;

// Calls
export const insertCallSchema = createInsertSchema(calls).omit({
  id: true,
  createdAt: true,
});
export type InsertCall = z.infer<typeof insertCallSchema>;
export type Call = typeof calls.$inferSelect;

// Integrations
export const insertIntegrationSchema = createInsertSchema(integrations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSyncedAt: true,
});
export type InsertIntegration = z.infer<typeof insertIntegrationSchema>;
export type Integration = typeof integrations.$inferSelect;

// Integration Actions
export const insertIntegrationActionSchema = createInsertSchema(integrationActions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertIntegrationAction = z.infer<typeof insertIntegrationActionSchema>;
export type IntegrationAction = typeof integrationActions.$inferSelect;

// Agent Integrations
export const insertAgentIntegrationSchema = createInsertSchema(agentIntegrations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertAgentIntegration = z.infer<typeof insertAgentIntegrationSchema>;
export type AgentIntegration = typeof agentIntegrations.$inferSelect;

// Data Centers
export const insertDataCenterSchema = createInsertSchema(dataCenters).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertDataCenter = z.infer<typeof insertDataCenterSchema>;
export type DataCenter = typeof dataCenters.$inferSelect;

// Data Center Items
export const insertDataCenterItemSchema = createInsertSchema(dataCenterItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertDataCenterItem = z.infer<typeof insertDataCenterItemSchema>;
export type DataCenterItem = typeof dataCenterItems.$inferSelect;

// Payments
export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;

// Usage Events
export const insertUsageEventSchema = createInsertSchema(usageEvents).omit({
  id: true,
  createdAt: true,
  occurredAt: true,
});
export type InsertUsageEvent = z.infer<typeof insertUsageEventSchema>;
export type UsageEvent = typeof usageEvents.$inferSelect;

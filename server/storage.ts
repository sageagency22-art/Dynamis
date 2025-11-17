import { db } from "./db";
import { eq, and } from "drizzle-orm";
import type {
  User,
  UpsertUser,
  Organization,
  InsertOrganization,
  Agent,
  InsertAgent,
  AgentNode,
  InsertAgentNode,
  AgentNodeConnection,
  InsertAgentNodeConnection,
  AgentVariable,
  InsertAgentVariable,
  Number as PhoneNumber,
  InsertNumber,
  Call,
  InsertCall,
  Integration,
  InsertIntegration,
  IntegrationAction,
  InsertIntegrationAction,
  AgentIntegration,
  InsertAgentIntegration,
  DataCenter,
  InsertDataCenter,
  DataCenterItem,
  InsertDataCenterItem,
  Payment,
  InsertPayment,
  UsageEvent,
  InsertUsageEvent,
} from "@shared/schema";
import * as schema from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  getUserByEmailVerificationToken(token: string): Promise<User | undefined>;
  getUserByPasswordResetToken(token: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User>;

  // Organizations
  getOrganization(id: string): Promise<Organization | undefined>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(id: string, data: Partial<Organization>): Promise<Organization>;
  updateOrganizationBalance(id: string, amount: number): Promise<void>;

  // Agents
  getAgents(organizationId: string): Promise<Agent[]>;
  getAgent(id: string): Promise<Agent | undefined>;
  createAgent(agent: InsertAgent): Promise<Agent>;
  updateAgent(id: string, data: Partial<Agent>): Promise<Agent>;
  deleteAgent(id: string): Promise<void>;

  // Agent Nodes
  getAgentNodes(agentId: string): Promise<AgentNode[]>;
  getAgentNodeById(id: string): Promise<AgentNode | undefined>;
  createAgentNode(node: InsertAgentNode): Promise<AgentNode>;
  updateAgentNode(id: string, data: Partial<AgentNode>): Promise<AgentNode>;
  deleteAgentNode(id: string): Promise<void>;

  // Agent Node Connections
  getAgentNodeConnections(agentId: string): Promise<AgentNodeConnection[]>;
  createAgentNodeConnection(conn: InsertAgentNodeConnection): Promise<AgentNodeConnection>;
  deleteAgentNodeConnection(id: string): Promise<void>;

  // Agent Variables
  getAgentVariables(agentId: string): Promise<AgentVariable[]>;
  createAgentVariable(variable: InsertAgentVariable): Promise<AgentVariable>;
  updateAgentVariable(id: string, data: Partial<AgentVariable>): Promise<AgentVariable>;
  deleteAgentVariable(id: string): Promise<void>;

  // Numbers
  getNumbers(organizationId: string): Promise<PhoneNumber[]>;
  getNumberById(id: string): Promise<PhoneNumber | undefined>;
  getPoolNumbers(status?: string): Promise<PhoneNumber[]>;
  createNumber(number: InsertNumber): Promise<PhoneNumber>;
  updateNumber(id: string, data: Partial<PhoneNumber>): Promise<PhoneNumber>;
  deleteNumber(id: string): Promise<void>;

  // Calls
  getCalls(organizationId: string): Promise<Call[]>;
  getCallsByAgent(agentId: string): Promise<Call[]>;
  getCallByTwilioSid(twilioCallSid: string): Promise<Call | undefined>;
  createCall(call: InsertCall): Promise<Call>;
  updateCall(id: string, data: Partial<Call>): Promise<Call>;

  // Integrations
  getIntegrations(organizationId: string): Promise<Integration[]>;
  getIntegrationById(id: string): Promise<Integration | undefined>;
  createIntegration(integration: InsertIntegration): Promise<Integration>;
  updateIntegration(id: string, data: Partial<Integration>): Promise<Integration>;
  deleteIntegration(id: string): Promise<void>;
  getIntegrationByProvider(organizationId: string, provider: string): Promise<Integration | undefined>;
  getIntegrationByType(organizationId: string, type: string): Promise<Integration | undefined>;

  // Integration Actions
  getIntegrationActions(): Promise<IntegrationAction[]>;
  getIntegrationActionsByProvider(provider: string): Promise<IntegrationAction[]>;
  getIntegrationAction(provider: string, actionKey: string): Promise<IntegrationAction | undefined>;
  createIntegrationAction(action: InsertIntegrationAction): Promise<IntegrationAction>;
  updateIntegrationAction(id: string, data: Partial<IntegrationAction>): Promise<IntegrationAction>;
  deleteIntegrationAction(id: string): Promise<void>;

  // Agent Integrations
  getAgentIntegrations(agentId: string): Promise<AgentIntegration[]>;
  getIntegrationAgents(integrationId: string): Promise<AgentIntegration[]>;
  createAgentIntegration(link: InsertAgentIntegration): Promise<AgentIntegration>;
  deleteAgentIntegration(id: string): Promise<void>;

  // Data Centers
  getDataCenters(organizationId: string): Promise<DataCenter[]>;
  getDataCenter(id: string): Promise<DataCenter | undefined>;
  createDataCenter(dc: InsertDataCenter): Promise<DataCenter>;
  updateDataCenter(id: string, data: Partial<DataCenter>): Promise<DataCenter>;
  deleteDataCenter(id: string): Promise<void>;

  // Data Center Items
  getDataCenterItems(dataCenterId: string): Promise<DataCenterItem[]>;
  createDataCenterItem(item: InsertDataCenterItem): Promise<DataCenterItem>;
  updateDataCenterItem(id: string, data: Partial<DataCenterItem>): Promise<DataCenterItem>;
  deleteDataCenterItem(id: string): Promise<void>;

  // Payments
  getPayments(organizationId: string): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: string, data: Partial<Payment>): Promise<Payment>;

  // Usage Events
  getUsageEvents(organizationId: string): Promise<UsageEvent[]>;
  createUsageEvent(event: InsertUsageEvent): Promise<UsageEvent>;
  deductBalance(organizationId: string, amount: number): Promise<void>;
  
  // Phone Number Lookup
  getNumberByPhoneNumber(phoneNumber: string): Promise<PhoneNumber | undefined>;
}

export class DatabaseStorage implements IStorage {
  // ============================================================================
  // USERS
  // ============================================================================

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
    return user;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.googleId, googleId));
    return user;
  }

  async getUserByEmailVerificationToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.emailVerificationToken, token));
    return user;
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.passwordResetToken, token));
    return user;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User> {
    const [user] = await db
      .update(schema.users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.users.id, id))
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(schema.users)
      .values(userData)
      .onConflictDoUpdate({
        target: schema.users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // ============================================================================
  // ORGANIZATIONS
  // ============================================================================

  async getOrganization(id: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, id));
    return org;
  }

  async createOrganization(orgData: InsertOrganization): Promise<Organization> {
    const [org] = await db.insert(schema.organizations).values(orgData).returning();
    return org;
  }

  async updateOrganization(id: string, data: Partial<Organization>): Promise<Organization> {
    const [org] = await db
      .update(schema.organizations)
      .set(data)
      .where(eq(schema.organizations.id, id))
      .returning();
    return org;
  }

  async updateOrganizationBalance(id: string, amount: number): Promise<void> {
    const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, id));
    if (!org) {
      throw new Error("Organization not found");
    }
    
    await db
      .update(schema.organizations)
      .set({ 
        balance: org.balance + amount,
        updatedAt: new Date(),
      })
      .where(eq(schema.organizations.id, id));
  }

  // ============================================================================
  // AGENTS
  // ============================================================================

  async getAgents(organizationId: string): Promise<Agent[]> {
    return db.select().from(schema.agents).where(eq(schema.agents.organizationId, organizationId));
  }

  async getAgent(id: string): Promise<Agent | undefined> {
    const [agent] = await db.select().from(schema.agents).where(eq(schema.agents.id, id));
    return agent;
  }

  async createAgent(agentData: InsertAgent): Promise<Agent> {
    const [agent] = await db.insert(schema.agents).values(agentData).returning();
    return agent;
  }

  async updateAgent(id: string, data: Partial<Agent>): Promise<Agent> {
    const [updated] = await db
      .update(schema.agents)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.agents.id, id))
      .returning();
    return updated;
  }

  async deleteAgent(id: string): Promise<void> {
    await db.delete(schema.agents).where(eq(schema.agents.id, id));
  }

  // ============================================================================
  // AGENT NODES
  // ============================================================================

  async getAgentNodes(agentId: string): Promise<AgentNode[]> {
    return db.select().from(schema.agentNodes).where(eq(schema.agentNodes.agentId, agentId));
  }

  async getAgentNodeById(id: string): Promise<AgentNode | undefined> {
    const [node] = await db.select().from(schema.agentNodes).where(eq(schema.agentNodes.id, id));
    return node;
  }

  async createAgentNode(nodeData: InsertAgentNode): Promise<AgentNode> {
    const [node] = await db.insert(schema.agentNodes).values(nodeData).returning();
    return node;
  }

  async updateAgentNode(id: string, data: Partial<AgentNode>): Promise<AgentNode> {
    const [updated] = await db
      .update(schema.agentNodes)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.agentNodes.id, id))
      .returning();
    return updated;
  }

  async deleteAgentNode(id: string): Promise<void> {
    await db.delete(schema.agentNodes).where(eq(schema.agentNodes.id, id));
  }

  // ============================================================================
  // AGENT NODE CONNECTIONS
  // ============================================================================

  async getAgentNodeConnections(agentId: string): Promise<AgentNodeConnection[]> {
    return db.select().from(schema.agentNodeConnections).where(eq(schema.agentNodeConnections.agentId, agentId));
  }

  async createAgentNodeConnection(connData: InsertAgentNodeConnection): Promise<AgentNodeConnection> {
    const [conn] = await db.insert(schema.agentNodeConnections).values(connData).returning();
    return conn;
  }

  async deleteAgentNodeConnection(id: string): Promise<void> {
    await db.delete(schema.agentNodeConnections).where(eq(schema.agentNodeConnections.id, id));
  }

  // ============================================================================
  // AGENT VARIABLES
  // ============================================================================

  async getAgentVariables(agentId: string): Promise<AgentVariable[]> {
    return db.select().from(schema.agentVariables).where(eq(schema.agentVariables.agentId, agentId));
  }

  async createAgentVariable(varData: InsertAgentVariable): Promise<AgentVariable> {
    const [variable] = await db.insert(schema.agentVariables).values(varData).returning();
    return variable;
  }

  async updateAgentVariable(id: string, data: Partial<AgentVariable>): Promise<AgentVariable> {
    const [updated] = await db
      .update(schema.agentVariables)
      .set(data)
      .where(eq(schema.agentVariables.id, id))
      .returning();
    return updated;
  }

  async deleteAgentVariable(id: string): Promise<void> {
    await db.delete(schema.agentVariables).where(eq(schema.agentVariables.id, id));
  }

  // ============================================================================
  // NUMBERS
  // ============================================================================

  async getNumbers(organizationId: string): Promise<PhoneNumber[]> {
    return db.select().from(schema.numbers).where(eq(schema.numbers.organizationId, organizationId));
  }

  async getNumberById(id: string): Promise<PhoneNumber | undefined> {
    const [number] = await db.select().from(schema.numbers).where(eq(schema.numbers.id, id));
    return number;
  }

  async getPoolNumbers(status?: string): Promise<PhoneNumber[]> {
    if (status) {
      return db.select()
        .from(schema.numbers)
        .where(
          and(
            eq(schema.numbers.isPoolNumber, true),
            eq(schema.numbers.status, status)
          )
        );
    }
    return db.select().from(schema.numbers).where(eq(schema.numbers.isPoolNumber, true));
  }

  async createNumber(numberData: InsertNumber): Promise<PhoneNumber> {
    const [number] = await db.insert(schema.numbers).values(numberData).returning();
    return number;
  }

  async updateNumber(id: string, data: Partial<PhoneNumber>): Promise<PhoneNumber> {
    const [updated] = await db
      .update(schema.numbers)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.numbers.id, id))
      .returning();
    return updated;
  }

  async deleteNumber(id: string): Promise<void> {
    await db.delete(schema.numbers).where(eq(schema.numbers.id, id));
  }

  // ============================================================================
  // CALLS
  // ============================================================================

  async getCalls(organizationId: string): Promise<Call[]> {
    return db.select().from(schema.calls).where(eq(schema.calls.organizationId, organizationId));
  }

  async getCallsByAgent(agentId: string): Promise<Call[]> {
    return db.select().from(schema.calls).where(eq(schema.calls.agentId, agentId));
  }

  async getCallByTwilioSid(twilioCallSid: string): Promise<Call | undefined> {
    const [call] = await db.select().from(schema.calls).where(eq(schema.calls.twilioCallSid, twilioCallSid));
    return call;
  }

  async createCall(callData: InsertCall): Promise<Call> {
    const [call] = await db.insert(schema.calls).values(callData).returning();
    return call;
  }

  async updateCall(id: string, data: Partial<Call>): Promise<Call> {
    const [updated] = await db
      .update(schema.calls)
      .set(data)
      .where(eq(schema.calls.id, id))
      .returning();
    return updated;
  }

  // ============================================================================
  // INTEGRATIONS
  // ============================================================================

  async getIntegrations(organizationId: string): Promise<Integration[]> {
    return db.select().from(schema.integrations).where(eq(schema.integrations.organizationId, organizationId));
  }

  async getIntegrationById(id: string): Promise<Integration | undefined> {
    const [integration] = await db.select().from(schema.integrations).where(eq(schema.integrations.id, id));
    return integration;
  }

  async createIntegration(integrationData: InsertIntegration): Promise<Integration> {
    const [integration] = await db.insert(schema.integrations).values(integrationData).returning();
    return integration;
  }

  async updateIntegration(id: string, data: Partial<Integration>): Promise<Integration> {
    const [updated] = await db
      .update(schema.integrations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.integrations.id, id))
      .returning();
    return updated;
  }

  async deleteIntegration(id: string): Promise<void> {
    await db.delete(schema.integrations).where(eq(schema.integrations.id, id));
  }

  async getIntegrationByProvider(organizationId: string, provider: string): Promise<Integration | undefined> {
    const [integration] = await db.select().from(schema.integrations)
      .where(
        and(
          eq(schema.integrations.organizationId, organizationId),
          eq(schema.integrations.provider, provider),
          eq(schema.integrations.connected, true)
        )
      );
    return integration;
  }

  async getIntegrationByType(organizationId: string, type: string): Promise<Integration | undefined> {
    const [integration] = await db.select().from(schema.integrations)
      .where(
        and(
          eq(schema.integrations.organizationId, organizationId),
          eq(schema.integrations.type, type),
          eq(schema.integrations.connected, true)
        )
      );
    return integration;
  }

  // ============================================================================
  // INTEGRATION ACTIONS
  // ============================================================================

  async getIntegrationActions(): Promise<IntegrationAction[]> {
    return db.select().from(schema.integrationActions).where(eq(schema.integrationActions.enabled, true));
  }

  async getIntegrationActionsByProvider(provider: string): Promise<IntegrationAction[]> {
    return db.select().from(schema.integrationActions)
      .where(
        and(
          eq(schema.integrationActions.provider, provider),
          eq(schema.integrationActions.enabled, true)
        )
      );
  }

  async getIntegrationAction(provider: string, actionKey: string): Promise<IntegrationAction | undefined> {
    const [action] = await db.select().from(schema.integrationActions)
      .where(
        and(
          eq(schema.integrationActions.provider, provider),
          eq(schema.integrationActions.actionKey, actionKey)
        )
      );
    return action;
  }

  async createIntegrationAction(actionData: InsertIntegrationAction): Promise<IntegrationAction> {
    const [action] = await db.insert(schema.integrationActions).values(actionData).returning();
    return action;
  }

  async updateIntegrationAction(id: string, data: Partial<IntegrationAction>): Promise<IntegrationAction> {
    const [updated] = await db
      .update(schema.integrationActions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.integrationActions.id, id))
      .returning();
    return updated;
  }

  async deleteIntegrationAction(id: string): Promise<void> {
    await db.delete(schema.integrationActions).where(eq(schema.integrationActions.id, id));
  }

  // ============================================================================
  // AGENT INTEGRATIONS
  // ============================================================================

  async getAgentIntegrations(agentId: string): Promise<AgentIntegration[]> {
    return db.select().from(schema.agentIntegrations).where(eq(schema.agentIntegrations.agentId, agentId));
  }

  async getIntegrationAgents(integrationId: string): Promise<AgentIntegration[]> {
    return db.select().from(schema.agentIntegrations).where(eq(schema.agentIntegrations.integrationId, integrationId));
  }

  async createAgentIntegration(linkData: InsertAgentIntegration): Promise<AgentIntegration> {
    const [link] = await db.insert(schema.agentIntegrations).values(linkData).returning();
    return link;
  }

  async deleteAgentIntegration(id: string): Promise<void> {
    await db.delete(schema.agentIntegrations).where(eq(schema.agentIntegrations.id, id));
  }

  // ============================================================================
  // DATA CENTERS
  // ============================================================================

  async getDataCenters(organizationId: string): Promise<DataCenter[]> {
    return db.select().from(schema.dataCenters).where(eq(schema.dataCenters.organizationId, organizationId));
  }

  async getDataCenter(id: string): Promise<DataCenter | undefined> {
    const [dc] = await db.select().from(schema.dataCenters).where(eq(schema.dataCenters.id, id));
    return dc;
  }

  async createDataCenter(dcData: InsertDataCenter): Promise<DataCenter> {
    const [dc] = await db.insert(schema.dataCenters).values(dcData).returning();
    return dc;
  }

  async updateDataCenter(id: string, data: Partial<DataCenter>): Promise<DataCenter> {
    const [updated] = await db
      .update(schema.dataCenters)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.dataCenters.id, id))
      .returning();
    return updated;
  }

  async deleteDataCenter(id: string): Promise<void> {
    await db.delete(schema.dataCenters).where(eq(schema.dataCenters.id, id));
  }

  // ============================================================================
  // DATA CENTER ITEMS
  // ============================================================================

  async getDataCenterItems(dataCenterId: string): Promise<DataCenterItem[]> {
    return db.select().from(schema.dataCenterItems).where(eq(schema.dataCenterItems.dataCenterId, dataCenterId));
  }

  async createDataCenterItem(itemData: InsertDataCenterItem): Promise<DataCenterItem> {
    const [item] = await db.insert(schema.dataCenterItems).values(itemData).returning();
    return item;
  }

  async updateDataCenterItem(id: string, data: Partial<DataCenterItem>): Promise<DataCenterItem> {
    const [updated] = await db
      .update(schema.dataCenterItems)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.dataCenterItems.id, id))
      .returning();
    return updated;
  }

  async deleteDataCenterItem(id: string): Promise<void> {
    await db.delete(schema.dataCenterItems).where(eq(schema.dataCenterItems.id, id));
  }

  // ============================================================================
  // PAYMENTS
  // ============================================================================

  async getPayments(organizationId: string): Promise<Payment[]> {
    return db.select().from(schema.payments).where(eq(schema.payments.organizationId, organizationId));
  }

  async createPayment(paymentData: InsertPayment): Promise<Payment> {
    const [payment] = await db.insert(schema.payments).values(paymentData).returning();
    return payment;
  }

  async updatePayment(id: string, data: Partial<Payment>): Promise<Payment> {
    const [payment] = await db
      .update(schema.payments)
      .set(data)
      .where(eq(schema.payments.id, id))
      .returning();
    return payment;
  }

  // ============================================================================
  // USAGE EVENTS
  // ============================================================================

  async getUsageEvents(organizationId: string): Promise<UsageEvent[]> {
    return db.select().from(schema.usageEvents).where(eq(schema.usageEvents.organizationId, organizationId));
  }

  async createUsageEvent(eventData: InsertUsageEvent): Promise<UsageEvent> {
    const [event] = await db.insert(schema.usageEvents).values(eventData).returning();
    return event;
  }

  async deductBalance(organizationId: string, amount: number): Promise<void> {
    const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, organizationId));
    if (!org) {
      throw new Error("Organization not found");
    }
    
    const newBalance = (org.balance || 0) - amount;
    await db
      .update(schema.organizations)
      .set({ balance: newBalance })
      .where(eq(schema.organizations.id, organizationId));
  }

  // ============================================================================
  // PHONE NUMBER LOOKUP
  // ============================================================================

  async getNumberByPhoneNumber(phoneNumber: string): Promise<PhoneNumber | undefined> {
    const [number] = await db.select().from(schema.numbers).where(eq(schema.numbers.phoneNumber, phoneNumber));
    return number;
  }
}

export const storage = new DatabaseStorage();

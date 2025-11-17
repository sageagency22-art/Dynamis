import { storage } from "../storage";
import type { Integration, IntegrationAction } from "@shared/schema";

/**
 * Integration Action Bus
 * Executes integration actions during voice agent conversations
 */
export class IntegrationActionBus {
  /**
   * Execute an integration action
   * @param organizationId - Organization executing the action
   * @param integrationType - Integration type (e.g., "google-calendar", "notion")
   * @param actionKey - Action identifier (e.g., "createEvent", "createTask")
   * @param input - Action input parameters
   * @returns Action execution result
   */
  static async execute(
    organizationId: string,
    integrationType: string,
    actionKey: string,
    input: Record<string, any>
  ): Promise<{
    success: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      // 1. Get the connected integration by type (not provider, to handle multiple Google services)
      const integration = await storage.getIntegrationByType(organizationId, integrationType);
      if (!integration || !integration.connected) {
        return {
          success: false,
          error: `Integration ${integrationType} not connected`,
        };
      }

      // 2. Get the action definition
      const action = await storage.getIntegrationAction(integrationType, actionKey);
      if (!action || !action.enabled) {
        return {
          success: false,
          error: `Action ${actionKey} not found or disabled`,
        };
      }

      // 3. Validate input against schema
      const validationResult = this.validateInput(input, action.inputSchema);
      if (!validationResult.valid) {
        return {
          success: false,
          error: `Invalid input: ${validationResult.error}`,
        };
      }

      // 4. Execute the action
      const result = await this.executeAction(integration, action, input);

      return {
        success: true,
        data: result,
      };
    } catch (error: any) {
      console.error(`Error executing action ${integrationType}.${actionKey}:`, error);
      return {
        success: false,
        error: error.message || "Unknown error",
      };
    }
  }

  /**
   * Get available actions for an organization
   */
  static async getAvailableActions(organizationId: string): Promise<{
    provider: string;
    providerName: string;
    connected: boolean;
    actions: IntegrationAction[];
  }[]> {
    // Get all connected integrations
    const integrations = await storage.getIntegrations(organizationId);
    
    const result = [];
    
    for (const integration of integrations) {
      // Get actions for this provider
      const actions = await storage.getIntegrationActionsByProvider(integration.provider);
      
      result.push({
        provider: integration.provider,
        providerName: integration.displayName,
        connected: integration.connected || false,
        actions,
      });
    }
    
    return result;
  }

  // ============================================================================
  // PRIVATE HELPERS
  // ============================================================================

  private static validateInput(input: Record<string, any>, schema: any): {
    valid: boolean;
    error?: string;
  } {
    // Basic schema validation
    // TODO: Use a proper JSON schema validator like Ajv
    if (!schema || !schema.properties) {
      return { valid: true };
    }

    const required = schema.required || [];
    for (const field of required) {
      if (!(field in input)) {
        return {
          valid: false,
          error: `Missing required field: ${field}`,
        };
      }
    }

    return { valid: true };
  }

  private static async executeAction(
    integration: Integration,
    action: IntegrationAction,
    input: Record<string, any>
  ): Promise<any> {
    // Route to appropriate executor based on connector type
    if (integration.connectorType === "replit") {
      return this.executeReplitConnectorAction(integration, action, input);
    } else {
      return this.executeManualOAuthAction(integration, action, input);
    }
  }

  private static async executeReplitConnectorAction(
    integration: Integration,
    action: IntegrationAction,
    input: Record<string, any>
  ): Promise<any> {
    console.log(`Executing Replit connector action: ${integration.type}.${action.actionKey}`);
    console.log("Input:", input);

    // Route based on integration type (not provider, as multiple integrations can share the same provider)
    switch (integration.type) {
      case "google-sheets":
        throw new Error("Google Sheets connector not yet implemented");
      
      default:
        throw new Error(`Replit connector not implemented for integration type: ${integration.type}`);
    }
  }

  private static async executeGoogleCalendarAction(
    integration: Integration,
    action: IntegrationAction,
    input: Record<string, any>
  ): Promise<any> {
    const { createCalendarEvent, listCalendarEvents } = await import("../clients/googleCalendarClient");

    switch (action.actionKey) {
      case "createEvent":
        return createCalendarEvent(integration, {
          summary: input.summary,
          description: input.description,
          startTime: input.startTime,
          endTime: input.endTime,
          attendees: input.attendees,
          location: input.location,
        });
      
      case "listEvents":
        return listCalendarEvents(integration, {
          maxResults: input.maxResults,
          timeMin: input.timeMin,
          timeMax: input.timeMax,
        });
      
      default:
        throw new Error(`Unknown Google Calendar action: ${action.actionKey}`);
    }
  }

  private static async executeManualOAuthAction(
    integration: Integration,
    action: IntegrationAction,
    input: Record<string, any>
  ): Promise<any> {
    console.log(`Executing manual OAuth action: ${integration.type}.${action.actionKey}`);

    // Route by integration type to support multiple integrations from same provider
    switch (integration.type) {
      case "google-calendar":
        return this.executeGoogleCalendarAction(integration, action, input);
      
      case "slack":
        return this.executeSlackAction(integration, action, input);
      
      case "notion":
      case "hubspot":
      case "asana":
      case "google-sheets":
        throw new Error(`${integration.type} integration not yet implemented`);
      
      default:
        throw new Error(`No executor found for integration type: ${integration.type}`);
    }
  }

  // ============================================================================
  // PROVIDER-SPECIFIC EXECUTORS
  // ============================================================================

  private static async executeSlackAction(
    integration: Integration,
    action: IntegrationAction,
    input: Record<string, any>
  ): Promise<any> {
    if (!integration.accessToken) {
      throw new Error("No access token available");
    }

    // Slack API calls
    switch (action.actionKey) {
      case "sendMessage":
        return this.slackSendMessage(integration.accessToken, input as { channel: string; text: string; threadTs?: string });
      default:
        throw new Error(`Unknown Slack action: ${action.actionKey}`);
    }
  }

  private static async slackSendMessage(
    accessToken: string,
    input: { channel: string; text: string; threadTs?: string }
  ): Promise<any> {
    const response = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        channel: input.channel,
        text: input.text,
        thread_ts: input.threadTs,
      }),
    });

    if (!response.ok) {
      throw new Error(`Slack API error: ${response.statusText}`);
    }

    const data = await response.json();
    if (!data.ok) {
      throw new Error(`Slack error: ${data.error}`);
    }

    return {
      messageTs: data.ts,
      channel: data.channel,
    };
  }
}

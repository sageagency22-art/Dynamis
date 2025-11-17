import { storage } from "../storage";
import { INTEGRATIONS_CATALOG, getIntegrationProvider, type IntegrationProvider } from "../data/integrationsCatalog";
import type { Integration, InsertIntegration } from "@shared/schema";
import crypto from "crypto";

/**
 * Integration Orchestrator - manages both Replit connectors and manual OAuth flows
 */
export class IntegrationOrchestrator {
  /**
   * Get catalog of available integrations
   */
  static async getCatalog(): Promise<IntegrationProvider[]> {
    return INTEGRATIONS_CATALOG.filter(p => p.enabled);
  }

  /**
   * Get provider configuration by ID
   */
  static getProvider(providerId: string): IntegrationProvider | undefined {
    return getIntegrationProvider(providerId);
  }

  /**
   * Initiate connection for a provider
   * Returns OAuth authorization URL or Replit Connector setup instructions
   */
  static async initiateConnection(
    organizationId: string,
    providerId: string,
    redirectUri: string
  ): Promise<
    | { type: "oauth"; authUrl: string; state: string }
    | { type: "replit"; message: string; connectorId: string }
  > {
    const provider = getIntegrationProvider(providerId);
    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }

    // Handle Replit Connectors
    if (provider.connectorType === "replit") {
      return {
        type: "replit",
        message: "This integration uses Replit Connector and must be set up through the Replit UI",
        connectorId: provider.connectorId || "",
      };
    }

    // Handle manual OAuth
    if (!provider.oauthConfig) {
      throw new Error(`OAuth config not found for ${providerId}`);
    }

    const state = this.generateState(organizationId, providerId);
    const authUrl = this.buildAuthUrl(provider, redirectUri, state);

    return {
      type: "oauth",
      authUrl,
      state,
    };
  }

  /**
   * Handle Replit connector setup completion
   */
  static async handleReplitConnector(
    organizationId: string,
    providerId: string,
    connectorId: string,
    metadata?: Record<string, any>
  ): Promise<Integration> {
    const provider = getIntegrationProvider(providerId);
    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }

    // Check if integration already exists
    const existing = await storage.getIntegrationByProvider(organizationId, provider.provider);
    if (existing) {
      // Update existing integration
      return storage.updateIntegration(existing.id, {
        connected: true,
        connectorId,
        metadata,
        lastSyncedAt: new Date(),
      });
    }

    // Create new integration
    const integrationData: InsertIntegration = {
      organizationId,
      name: provider.name,
      type: provider.id,
      displayName: provider.displayName,
      iconUrl: provider.iconUrl || null,
      provider: provider.provider,
      connectorType: "replit",
      connectorId,
      scopes: null,
      connected: true,
      accessToken: null, // Managed by Replit
      refreshToken: null, // Managed by Replit
      expiresAt: null,
      metadata,
      config: null,
    };

    return storage.createIntegration(integrationData);
  }

  /**
   * Handle OAuth callback and token exchange
   */
  static async handleOAuthCallback(
    organizationId: string,
    providerId: string,
    code: string,
    state: string,
    redirectUri: string
  ): Promise<Integration> {
    const provider = getIntegrationProvider(providerId);
    if (!provider || !provider.oauthConfig) {
      throw new Error(`Invalid provider or OAuth config for ${providerId}`);
    }

    // Verify state
    if (!this.verifyState(state, organizationId, providerId)) {
      throw new Error("Invalid state parameter - possible CSRF attack");
    }

    // Exchange code for tokens
    const tokens = await this.exchangeCodeForTokens(provider, code, redirectUri);

    // Fetch user/workspace metadata from provider
    const metadata = await this.fetchProviderMetadata(provider, tokens.accessToken);

    // Check if integration already exists
    const existing = await storage.getIntegrationByProvider(organizationId, provider.provider);
    if (existing) {
      // Update existing integration
      return storage.updateIntegration(existing.id, {
        connected: true,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken || null,
        expiresAt: tokens.expiresAt || null,
        metadata,
        lastSyncedAt: new Date(),
      });
    }

    // Create new integration
    const integrationData: InsertIntegration = {
      organizationId,
      name: provider.name,
      type: provider.id,
      displayName: provider.displayName,
      iconUrl: provider.iconUrl || null,
      provider: provider.provider,
      connectorType: "manual",
      connectorId: null,
      scopes: provider.oauthConfig.scopes,
      connected: true,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken || null,
      expiresAt: tokens.expiresAt || null,
      metadata,
      config: null,
    };

    return storage.createIntegration(integrationData);
  }

  /**
   * Disconnect an integration
   */
  static async disconnect(organizationId: string, integrationId: string): Promise<void> {
    const integration = await storage.getIntegrationById(integrationId);
    if (!integration || integration.organizationId !== organizationId) {
      throw new Error("Integration not found");
    }

    // For now, just mark as disconnected
    // TODO: Revoke tokens with provider APIs
    await storage.updateIntegration(integrationId, {
      connected: false,
    });
  }

  // ============================================================================
  // PRIVATE HELPERS
  // ============================================================================

  private static generateState(organizationId: string, providerId: string): string {
    const data = `${organizationId}:${providerId}`;
    const secret = process.env.SESSION_SECRET || "default-secret-change-in-production";
    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(data);
    const signature = hmac.digest("hex");
    return Buffer.from(`${data}:${signature}`).toString("base64");
  }

  private static verifyState(state: string, organizationId: string, providerId: string): boolean {
    try {
      const decoded = Buffer.from(state, "base64").toString("utf-8");
      const parts = decoded.split(":");
      if (parts.length !== 3) return false;

      const [stateOrg, stateProv, signature] = parts;
      if (stateOrg !== organizationId || stateProv !== providerId) return false;

      // Verify HMAC signature
      const data = `${stateOrg}:${stateProv}`;
      const secret = process.env.SESSION_SECRET || "default-secret-change-in-production";
      const hmac = crypto.createHmac("sha256", secret);
      hmac.update(data);
      const expectedSignature = hmac.digest("hex");

      return signature === expectedSignature;
    } catch (error) {
      return false;
    }
  }

  private static buildAuthUrl(provider: IntegrationProvider, redirectUri: string, state: string): string {
    if (!provider.oauthConfig) {
      throw new Error("OAuth config not found");
    }

    const clientId = process.env[provider.oauthConfig.clientIdEnvVar!];
    if (!clientId) {
      throw new Error(`${provider.oauthConfig.clientIdEnvVar} not configured`);
    }

    console.log("🔍 DEBUG - Building OAuth URL:");
    console.log("  Provider:", provider.name);
    console.log("  Redirect URI:", redirectUri);

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      response_type: "code",
      scope: provider.oauthConfig.scopes.join(" "),
    });

    // Provider-specific parameters
    if (provider.provider === "google") {
      params.append("access_type", "offline");
      params.append("prompt", "consent");
    }

    if (provider.provider === "notion") {
      params.append("owner", "user");
    }

    const authUrl = `${provider.oauthConfig.authorizationUrl}?${params.toString()}`;
    console.log("  Full Auth URL:", authUrl);

    return authUrl;
  }

  private static async exchangeCodeForTokens(
    provider: IntegrationProvider,
    code: string,
    redirectUri?: string
  ): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
  }> {
    if (!provider.oauthConfig) {
      throw new Error("OAuth config not found");
    }

    const clientId = process.env[provider.oauthConfig.clientIdEnvVar!];
    const clientSecret = process.env[provider.oauthConfig.clientSecretEnvVar!];

    if (!clientId || !clientSecret) {
      throw new Error("OAuth credentials not configured");
    }

    let headers: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
    };

    let body: string;

    // Provider-specific token exchange
    if (provider.provider === "notion") {
      // Notion uses Basic Auth
      const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
      headers = {
        "Authorization": `Basic ${auth}`,
        "Content-Type": "application/json",
      };
      body = JSON.stringify({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      });
    } else if (provider.provider === "slack") {
      // Slack requires client_id and client_secret as body params
      const params = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      });
      if (redirectUri) {
        params.append("redirect_uri", redirectUri);
      }
      body = params.toString();
    } else {
      // Standard OAuth flow (Google, HubSpot, Asana, etc.)
      const params = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: clientId,
        client_secret: clientSecret,
      });
      if (redirectUri) {
        params.append("redirect_uri", redirectUri);
      }
      body = params.toString();
    }

    const response = await fetch(provider.oauthConfig.tokenUrl, {
      method: "POST",
      headers,
      body,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Token exchange failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : undefined,
    };
  }

  private static async fetchProviderMetadata(
    provider: IntegrationProvider,
    accessToken: string
  ): Promise<Record<string, any>> {
    // Provider-specific metadata fetching
    // This is a simplified version - each provider needs custom logic
    return {
      provider: provider.provider,
      connectedAt: new Date().toISOString(),
    };
  }
}

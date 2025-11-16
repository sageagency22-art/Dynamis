import { storage } from "../storage";
import { INTEGRATIONS_CATALOG, getIntegrationProvider, type IntegrationProvider } from "../data/integrationsCatalog";
import type { Integration, InsertIntegration } from "@shared/schema";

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
   * Returns connection URL or instructions depending on connector type
   */
  static async initiateConnection(
    organizationId: string,
    providerId: string,
    redirectUri: string
  ): Promise<{
    type: "replit" | "oauth";
    connectorId?: string;
    authUrl?: string;
    state?: string;
  }> {
    const provider = getIntegrationProvider(providerId);
    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }

    if (provider.connectorType === "replit") {
      // For Replit connectors, return connector ID
      // Frontend will use the use_integration tool
      return {
        type: "replit",
        connectorId: provider.connectorId,
      };
    } else {
      // For manual OAuth, generate authorization URL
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
    state: string
  ): Promise<Integration> {
    const provider = getIntegrationProvider(providerId);
    if (!provider || !provider.oauthConfig) {
      throw new Error(`Invalid provider or OAuth config for ${providerId}`);
    }

    // Verify state
    const expectedState = this.generateState(organizationId, providerId);
    if (state !== expectedState) {
      throw new Error("Invalid state parameter");
    }

    // Exchange code for tokens
    const tokens = await this.exchangeCodeForTokens(provider, code);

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
    const data = `${organizationId}:${providerId}:${Date.now()}`;
    return Buffer.from(data).toString("base64");
  }

  private static buildAuthUrl(provider: IntegrationProvider, redirectUri: string, state: string): string {
    if (!provider.oauthConfig) {
      throw new Error("OAuth config not found");
    }

    const clientId = process.env[provider.oauthConfig.clientIdEnvVar!];
    if (!clientId) {
      throw new Error(`${provider.oauthConfig.clientIdEnvVar} not configured`);
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      response_type: "code",
      scope: provider.oauthConfig.scopes.join(" "),
    });

    return `${provider.oauthConfig.authorizationUrl}?${params.toString()}`;
  }

  private static async exchangeCodeForTokens(
    provider: IntegrationProvider,
    code: string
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

    const params = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const response = await fetch(provider.oauthConfig.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!response.ok) {
      throw new Error(`Token exchange failed: ${response.statusText}`);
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

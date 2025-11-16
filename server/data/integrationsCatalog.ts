// Catalog of available integrations with metadata and capabilities

export interface IntegrationProvider {
  id: string;
  name: string;
  displayName: string;
  provider: string;
  category: string;
  description: string;
  iconUrl?: string;
  connectorType: "replit" | "manual";
  connectorId?: string; // For Replit connectors
  oauthConfig?: {
    authorizationUrl: string;
    tokenUrl: string;
    scopes: string[];
    clientIdEnvVar?: string;
    clientSecretEnvVar?: string;
  };
  capabilities: string[]; // e.g., ["calendar", "events", "tasks"]
  enabled: boolean;
}

export const INTEGRATIONS_CATALOG: IntegrationProvider[] = [
  {
    id: "google-calendar",
    name: "google-calendar",
    displayName: "Google Calendar",
    provider: "google",
    category: "calendar",
    description: "Gérer les rendez-vous et événements",
    connectorType: "replit",
    connectorId: "connector:ccfg_google-calendar_DDDBAC03DE404369B74F32E78D",
    capabilities: ["calendar", "events", "scheduling"],
    enabled: true,
  },
  {
    id: "notion",
    name: "notion",
    displayName: "Notion",
    provider: "notion",
    category: "productivity",
    description: "Synchroniser avec vos bases de données Notion",
    connectorType: "replit",
    connectorId: "connector:ccfg_notion_01K49R392Z3CSNMXCPWSV67AF4",
    capabilities: ["database", "pages", "content"],
    enabled: true,
  },
  {
    id: "hubspot",
    name: "hubspot",
    displayName: "HubSpot",
    provider: "hubspot",
    category: "crm",
    description: "CRM et marketing automation",
    connectorType: "replit",
    connectorId: "connector:ccfg_hubspot_96987450B7BE4A05A4843E3756",
    capabilities: ["crm", "contacts", "deals", "companies"],
    enabled: true,
  },
  {
    id: "google-sheets",
    name: "google-sheets",
    displayName: "Google Sheets",
    provider: "google",
    category: "data",
    description: "Feuilles de calcul collaboratives",
    connectorType: "replit",
    connectorId: "connector:ccfg_google-sheet_E42A9F6CA62546F68A1FECA0E8",
    capabilities: ["spreadsheets", "data", "reporting"],
    enabled: true,
  },
  {
    id: "asana",
    name: "asana",
    displayName: "Asana",
    provider: "asana",
    category: "project-management",
    description: "Collaboration et gestion de projet",
    connectorType: "replit",
    connectorId: "connector:ccfg_asana_17D6AEDD454A41BA8870C2542E",
    capabilities: ["tasks", "projects", "teams"],
    enabled: true,
  },
  // Manual OAuth integrations
  {
    id: "slack",
    name: "slack",
    displayName: "Slack",
    provider: "slack",
    category: "communication",
    description: "Notifications et messages",
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://slack.com/oauth/v2/authorize",
      tokenUrl: "https://slack.com/api/oauth.v2.access",
      scopes: ["chat:write", "channels:read", "users:read"],
      clientIdEnvVar: "SLACK_CLIENT_ID",
      clientSecretEnvVar: "SLACK_CLIENT_SECRET",
    },
    capabilities: ["messaging", "notifications", "channels"],
    enabled: true,
  },
  {
    id: "salesforce",
    name: "salesforce",
    displayName: "Salesforce",
    provider: "salesforce",
    category: "crm",
    description: "Gestion de la relation client",
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://login.salesforce.com/services/oauth2/authorize",
      tokenUrl: "https://login.salesforce.com/services/oauth2/token",
      scopes: ["api", "refresh_token"],
      clientIdEnvVar: "SALESFORCE_CLIENT_ID",
      clientSecretEnvVar: "SALESFORCE_CLIENT_SECRET",
    },
    capabilities: ["crm", "leads", "opportunities", "accounts"],
    enabled: false, // Disabled until OAuth credentials are provided
  },
  {
    id: "airtable",
    name: "airtable",
    displayName: "Airtable",
    provider: "airtable",
    category: "data",
    description: "Base de données collaborative",
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://airtable.com/oauth2/v1/authorize",
      tokenUrl: "https://airtable.com/oauth2/v1/token",
      scopes: ["data.records:read", "data.records:write", "schema.bases:read"],
      clientIdEnvVar: "AIRTABLE_CLIENT_ID",
      clientSecretEnvVar: "AIRTABLE_CLIENT_SECRET",
    },
    capabilities: ["database", "records", "tables"],
    enabled: false,
  },
  {
    id: "trello",
    name: "trello",
    displayName: "Trello",
    provider: "trello",
    category: "project-management",
    description: "Gestion de projets et tâches",
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://trello.com/1/authorize",
      tokenUrl: "https://trello.com/1/OAuthGetAccessToken",
      scopes: ["read", "write"],
      clientIdEnvVar: "TRELLO_API_KEY",
      clientSecretEnvVar: "TRELLO_API_SECRET",
    },
    capabilities: ["boards", "cards", "lists", "tasks"],
    enabled: false,
  },
  {
    id: "calendly",
    name: "calendly",
    displayName: "Calendly",
    provider: "calendly",
    category: "scheduling",
    description: "Planification de rendez-vous",
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://auth.calendly.com/oauth/authorize",
      tokenUrl: "https://auth.calendly.com/oauth/token",
      scopes: ["default"],
      clientIdEnvVar: "CALENDLY_CLIENT_ID",
      clientSecretEnvVar: "CALENDLY_CLIENT_SECRET",
    },
    capabilities: ["scheduling", "events", "availability"],
    enabled: false,
  },
];

export function getIntegrationProvider(providerId: string): IntegrationProvider | undefined {
  return INTEGRATIONS_CATALOG.find(p => p.id === providerId);
}

export function getReplitConnectors(): IntegrationProvider[] {
  return INTEGRATIONS_CATALOG.filter(p => p.connectorType === "replit" && p.enabled);
}

export function getManualOAuthProviders(): IntegrationProvider[] {
  return INTEGRATIONS_CATALOG.filter(p => p.connectorType === "manual" && p.enabled);
}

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
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      scopes: [
        "https://www.googleapis.com/auth/calendar",
        "https://www.googleapis.com/auth/calendar.events"
      ],
      clientIdEnvVar: "GOOGLE_CLIENT_ID",
      clientSecretEnvVar: "GOOGLE_CLIENT_SECRET",
    },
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
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://api.notion.com/v1/oauth/authorize",
      tokenUrl: "https://api.notion.com/v1/oauth/token",
      scopes: [],
      clientIdEnvVar: "NOTION_CLIENT_ID",
      clientSecretEnvVar: "NOTION_CLIENT_SECRET",
    },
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
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://app.hubspot.com/oauth/authorize",
      tokenUrl: "https://api.hubapi.com/oauth/v1/token",
      scopes: ["crm.objects.contacts.read", "crm.objects.contacts.write", "crm.objects.deals.read", "crm.objects.deals.write"],
      clientIdEnvVar: "HUBSPOT_CLIENT_ID",
      clientSecretEnvVar: "HUBSPOT_CLIENT_SECRET",
    },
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
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      scopes: [
        "https://www.googleapis.com/auth/spreadsheets",
        "https://www.googleapis.com/auth/drive.file"
      ],
      clientIdEnvVar: "GOOGLE_CLIENT_ID",
      clientSecretEnvVar: "GOOGLE_CLIENT_SECRET",
    },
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
    connectorType: "manual",
    oauthConfig: {
      authorizationUrl: "https://app.asana.com/-/oauth_authorize",
      tokenUrl: "https://app.asana.com/-/oauth_token",
      scopes: ["default"],
      clientIdEnvVar: "ASANA_CLIENT_ID",
      clientSecretEnvVar: "ASANA_CLIENT_SECRET",
    },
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

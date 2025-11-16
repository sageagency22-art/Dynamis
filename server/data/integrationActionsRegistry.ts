// Initial registry of integration actions
// This data will be seeded into the database

import type { InsertIntegrationAction } from "@shared/schema";

export const INTEGRATION_ACTIONS_REGISTRY: InsertIntegrationAction[] = [
  // Google Calendar Actions
  {
    provider: "google-calendar",
    actionKey: "createEvent",
    displayName: "Créer un événement",
    description: "Créer un nouvel événement dans Google Calendar",
    category: "calendar",
    inputSchema: {
      type: "object",
      properties: {
        summary: { type: "string", description: "Titre de l'événement" },
        description: { type: "string", description: "Description de l'événement" },
        startTime: { type: "string", format: "date-time", description: "Heure de début" },
        endTime: { type: "string", format: "date-time", description: "Heure de fin" },
        attendees: { type: "array", items: { type: "string" }, description: "Liste d'emails des participants" },
        location: { type: "string", description: "Lieu de l'événement" },
      },
      required: ["summary", "startTime", "endTime"],
    },
    outputSchema: {
      type: "object",
      properties: {
        eventId: { type: "string" },
        htmlLink: { type: "string" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },
  {
    provider: "google-calendar",
    actionKey: "listEvents",
    displayName: "Lister les événements",
    description: "Récupérer la liste des événements à venir",
    category: "calendar",
    inputSchema: {
      type: "object",
      properties: {
        timeMin: { type: "string", format: "date-time" },
        timeMax: { type: "string", format: "date-time" },
        maxResults: { type: "number", default: 10 },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        events: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              summary: { type: "string" },
              start: { type: "object" },
              end: { type: "object" },
            },
          },
        },
      },
    },
    version: "1.0.0",
    enabled: true,
  },

  // Notion Actions
  {
    provider: "notion",
    actionKey: "createPage",
    displayName: "Créer une page",
    description: "Créer une nouvelle page dans Notion",
    category: "content",
    inputSchema: {
      type: "object",
      properties: {
        parentId: { type: "string", description: "ID de la page parente ou database" },
        title: { type: "string", description: "Titre de la page" },
        content: { type: "string", description: "Contenu de la page" },
        properties: { type: "object", description: "Propriétés personnalisées" },
      },
      required: ["parentId", "title"],
    },
    outputSchema: {
      type: "object",
      properties: {
        pageId: { type: "string" },
        url: { type: "string" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },
  {
    provider: "notion",
    actionKey: "createDatabaseEntry",
    displayName: "Créer une entrée",
    description: "Ajouter une entrée dans une base de données Notion",
    category: "database",
    inputSchema: {
      type: "object",
      properties: {
        databaseId: { type: "string", description: "ID de la database" },
        properties: { type: "object", description: "Propriétés de l'entrée" },
      },
      required: ["databaseId", "properties"],
    },
    outputSchema: {
      type: "object",
      properties: {
        pageId: { type: "string" },
        url: { type: "string" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },

  // HubSpot Actions
  {
    provider: "hubspot",
    actionKey: "createContact",
    displayName: "Créer un contact",
    description: "Créer un nouveau contact dans HubSpot CRM",
    category: "crm",
    inputSchema: {
      type: "object",
      properties: {
        email: { type: "string", format: "email" },
        firstname: { type: "string" },
        lastname: { type: "string" },
        phone: { type: "string" },
        company: { type: "string" },
      },
      required: ["email"],
    },
    outputSchema: {
      type: "object",
      properties: {
        contactId: { type: "string" },
        vid: { type: "number" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },
  {
    provider: "hubspot",
    actionKey: "createDeal",
    displayName: "Créer une opportunité",
    description: "Créer une nouvelle opportunité dans HubSpot",
    category: "crm",
    inputSchema: {
      type: "object",
      properties: {
        dealName: { type: "string" },
        amount: { type: "number" },
        pipeline: { type: "string" },
        stage: { type: "string" },
        closeDate: { type: "string", format: "date-time" },
      },
      required: ["dealName"],
    },
    outputSchema: {
      type: "object",
      properties: {
        dealId: { type: "string" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },

  // Google Sheets Actions
  {
    provider: "google-sheets",
    actionKey: "appendRow",
    displayName: "Ajouter une ligne",
    description: "Ajouter une nouvelle ligne dans Google Sheets",
    category: "data",
    inputSchema: {
      type: "object",
      properties: {
        spreadsheetId: { type: "string" },
        range: { type: "string", description: "Ex: Sheet1!A1:D1" },
        values: { type: "array", items: { type: "string" } },
      },
      required: ["spreadsheetId", "range", "values"],
    },
    outputSchema: {
      type: "object",
      properties: {
        updatedRange: { type: "string" },
        updatedRows: { type: "number" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },
  {
    provider: "google-sheets",
    actionKey: "readRange",
    displayName: "Lire des données",
    description: "Lire les données d'une plage de cellules",
    category: "data",
    inputSchema: {
      type: "object",
      properties: {
        spreadsheetId: { type: "string" },
        range: { type: "string" },
      },
      required: ["spreadsheetId", "range"],
    },
    outputSchema: {
      type: "object",
      properties: {
        values: { type: "array" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },

  // Asana Actions
  {
    provider: "asana",
    actionKey: "createTask",
    displayName: "Créer une tâche",
    description: "Créer une nouvelle tâche dans Asana",
    category: "tasks",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        projectId: { type: "string" },
        notes: { type: "string" },
        assignee: { type: "string" },
        dueDate: { type: "string", format: "date" },
      },
      required: ["name", "projectId"],
    },
    outputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        permalink_url: { type: "string" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },

  // Slack Actions
  {
    provider: "slack",
    actionKey: "sendMessage",
    displayName: "Envoyer un message",
    description: "Envoyer un message dans un canal Slack",
    category: "messaging",
    inputSchema: {
      type: "object",
      properties: {
        channel: { type: "string", description: "ID ou nom du canal" },
        text: { type: "string", description: "Contenu du message" },
        threadTs: { type: "string", description: "ID du thread pour répondre" },
      },
      required: ["channel", "text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        messageTs: { type: "string" },
        channel: { type: "string" },
      },
    },
    version: "1.0.0",
    enabled: true,
  },
];

/**
 * Seed integration actions into the database
 */
export async function seedIntegrationActions(storage: any): Promise<void> {
  console.log("Seeding integration actions...");
  
  for (const action of INTEGRATION_ACTIONS_REGISTRY) {
    // Check if action already exists
    const existing = await storage.getIntegrationAction(action.provider, action.actionKey);
    
    if (!existing) {
      await storage.createIntegrationAction(action);
      console.log(`✓ Created action: ${action.provider}.${action.actionKey}`);
    } else {
      // Update if needed
      await storage.updateIntegrationAction(existing.id, {
        displayName: action.displayName,
        description: action.description,
        inputSchema: action.inputSchema,
        outputSchema: action.outputSchema,
        enabled: action.enabled,
      });
      console.log(`✓ Updated action: ${action.provider}.${action.actionKey}`);
    }
  }
  
  console.log(`Seeded ${INTEGRATION_ACTIONS_REGISTRY.length} integration actions`);
}

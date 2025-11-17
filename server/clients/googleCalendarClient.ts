import { google } from 'googleapis';
import type { Integration } from '@shared/schema';

/**
 * Create a Google Calendar client using OAuth tokens from database
 * This allows each organization to connect their own Google Calendar account
 */
async function getGoogleCalendarClient(integration: Integration) {
  if (!integration.accessToken) {
    throw new Error('Google Calendar access token not found');
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    access_token: integration.accessToken,
    refresh_token: integration.refreshToken || undefined,
  });

  // Handle automatic token refresh
  oauth2Client.on('tokens', (tokens) => {
    console.log('Google Calendar tokens refreshed');
    // TODO: Update tokens in database via storage interface
  });

  return google.calendar({ version: 'v3', auth: oauth2Client });
}

/**
 * Create a calendar event
 */
export async function createCalendarEvent(
  integration: Integration,
  params: {
    summary: string;
    description?: string;
    startTime: string;
    endTime: string;
    attendees?: string[];
    location?: string;
  }
) {
  const calendar = await getGoogleCalendarClient(integration);
  
  const event = {
    summary: params.summary,
    description: params.description,
    location: params.location,
    start: {
      dateTime: params.startTime,
      timeZone: 'Europe/Paris',
    },
    end: {
      dateTime: params.endTime,
      timeZone: 'Europe/Paris',
    },
    attendees: params.attendees?.map(email => ({ email })),
  };

  const response = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: event,
  });

  return response.data;
}

/**
 * List upcoming calendar events
 */
export async function listCalendarEvents(
  integration: Integration,
  params?: {
    maxResults?: number;
    timeMin?: string;
    timeMax?: string;
  }
) {
  const calendar = await getGoogleCalendarClient(integration);

  const response = await calendar.events.list({
    calendarId: 'primary',
    timeMin: params?.timeMin || new Date().toISOString(),
    timeMax: params?.timeMax,
    maxResults: params?.maxResults || 10,
    singleEvents: true,
    orderBy: 'startTime',
  });

  return response.data.items || [];
}

// ElevenLabs API Client

export interface ElevenLabsVoice {
  voiceId: string;
  name: string;
  previewUrl: string;
  category: string;
  labels: {
    accent?: string;
    description?: string;
    age?: string;
    gender?: string;
    useCase?: string;
  };
  settings?: {
    stability?: number;
    similarityBoost?: number;
  };
}

export class ElevenLabsClient {
  private apiKey: string;
  private baseUrl = "https://api.elevenlabs.io/v1";

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getVoices(): Promise<ElevenLabsVoice[]> {
    try {
      const response = await fetch(`${this.baseUrl}/voices`, {
        headers: {
          "xi-api-key": this.apiKey,
        },
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.voices.map((voice: any) => ({
        voiceId: voice.voice_id,
        name: voice.name,
        previewUrl: voice.preview_url,
        category: voice.category || "generated",
        labels: voice.labels || {},
        settings: voice.settings,
      }));
    } catch (error) {
      console.error("Failed to fetch ElevenLabs voices:", error);
      throw error;
    }
  }

  async getVoice(voiceId: string): Promise<ElevenLabsVoice> {
    try {
      const response = await fetch(`${this.baseUrl}/voices/${voiceId}`, {
        headers: {
          "xi-api-key": this.apiKey,
        },
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.statusText}`);
      }

      const voice = await response.json();
      return {
        voiceId: voice.voice_id,
        name: voice.name,
        previewUrl: voice.preview_url,
        category: voice.category || "generated",
        labels: voice.labels || {},
        settings: voice.settings,
      };
    } catch (error) {
      console.error(`Failed to fetch ElevenLabs voice ${voiceId}:`, error);
      throw error;
    }
  }
}

export function createElevenLabsClient(apiKey: string): ElevenLabsClient {
  return new ElevenLabsClient(apiKey);
}

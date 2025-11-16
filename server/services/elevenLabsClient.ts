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

  /**
   * Text-to-Speech with streaming support
   */
  async textToSpeech(
    text: string,
    voiceId: string,
    options: {
      modelId?: string;
      stability?: number;
      similarityBoost?: number;
      stream?: boolean;
    } = {}
  ): Promise<Buffer | ReadableStream> {
    try {
      const response = await fetch(
        `${this.baseUrl}/text-to-speech/${voiceId}${options.stream ? "/stream" : ""}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": this.apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text,
            model_id: options.modelId || "eleven_multilingual_v2",
            voice_settings: {
              stability: options.stability ?? 0.5,
              similarity_boost: options.similarityBoost ?? 0.75,
            },
          }),
        }
      );

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`ElevenLabs TTS error: ${response.statusText} - ${error}`);
      }

      if (options.stream && response.body) {
        return response.body;
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      console.error("ElevenLabs TTS error:", error);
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

// Singleton instance using platform API key
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.warn('ELEVENLABS_API_KEY not configured - TTS will not work');
}
export const elevenLabsClient = new ElevenLabsClient(apiKey || '');

// Deepgram Speech-to-Text Client

export interface DeepgramTranscription {
  transcript: string;
  confidence: number;
  words?: Array<{
    word: string;
    start: number;
    end: number;
    confidence: number;
  }>;
}

export class DeepgramClient {
  private apiKey: string;
  private baseUrl = "https://api.deepgram.com/v1";

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Transcribe audio file (batch processing)
   */
  async transcribeAudio(
    audioBuffer: Buffer,
    options: {
      language?: string;
      model?: string;
      punctuate?: boolean;
      diarize?: boolean;
    } = {}
  ): Promise<DeepgramTranscription> {
    try {
      const response = await fetch(`${this.baseUrl}/listen`, {
        method: "POST",
        headers: {
          "Authorization": `Token ${this.apiKey}`,
          "Content-Type": "audio/wav",
        },
        body: audioBuffer,
      });

      if (!response.ok) {
        throw new Error(`Deepgram API error: ${response.statusText}`);
      }

      const data = await response.json();
      const result = data.results?.channels?.[0]?.alternatives?.[0];

      return {
        transcript: result?.transcript || "",
        confidence: result?.confidence || 0,
        words: result?.words || [],
      };
    } catch (error) {
      console.error("Deepgram transcription error:", error);
      throw error;
    }
  }

  /**
   * Get WebSocket URL for real-time streaming transcription
   */
  getStreamingUrl(options: {
    language?: string;
    model?: string;
    punctuate?: boolean;
    interimResults?: boolean;
  } = {}): string {
    const params = new URLSearchParams({
      language: options.language || "fr",
      model: options.model || "nova-2",
      punctuate: String(options.punctuate ?? true),
      interim_results: String(options.interimResults ?? true),
    });

    return `wss://api.deepgram.com/v1/listen?${params.toString()}`;
  }
}

export function createDeepgramClient(apiKey: string): DeepgramClient {
  return new DeepgramClient(apiKey);
}

// Singleton instance using platform API key
const apiKey = process.env.DEEPGRAM_API_KEY;
if (!apiKey) {
  console.warn('DEEPGRAM_API_KEY not configured - STT will not work');
}
export const deepgramClient = new DeepgramClient(apiKey || '');

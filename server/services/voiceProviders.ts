// Voice Provider Configuration and Metadata

export interface VoiceProvider {
  id: string;
  name: string;
  description: string;
  costPerMinute: number; // in euros
  features: string[];
  languages: string[];
}

export const VOICE_PROVIDERS: Record<string, VoiceProvider> = {
  "elevenlabs": {
    id: "elevenlabs",
    name: "ElevenLabs",
    description: "Most natural and expressive AI voices",
    costPerMinute: 0.18,
    features: ["ultra realistic", "emotion control", "voice cloning"],
    languages: ["en", "fr", "es", "de", "it", "pt", "pl", "ja", "zh", "ko"]
  },
  "azure": {
    id: "azure",
    name: "Azure TTS",
    description: "Microsoft's neural text-to-speech",
    costPerMinute: 0.08,
    features: ["reliable", "low latency", "SSML support"],
    languages: ["en", "fr", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi"]
  },
  "openai": {
    id: "openai",
    name: "OpenAI TTS",
    description: "High-quality voice synthesis",
    costPerMinute: 0.12,
    features: ["natural", "6 voices", "fast"],
    languages: ["en", "fr", "es", "de", "it", "pt", "ja", "zh", "ko"]
  },
  "google": {
    id: "google",
    name: "Google Cloud TTS",
    description: "WaveNet and Neural2 voices",
    costPerMinute: 0.10,
    features: ["neural voices", "SSML", "wide language support"],
    languages: ["en", "fr", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi", "ru"]
  },
  "cartesia": {
    id: "cartesia",
    name: "Cartesia",
    description: "Ultra-low latency voice AI",
    costPerMinute: 0.15,
    features: ["lowest latency", "real-time", "emotional control"],
    languages: ["en", "fr", "es", "de", "it"]
  }
};

export interface TranscriptionProvider {
  id: string;
  name: string;
  description: string;
  costPerMinute: number; // in euros
  features: string[];
  languages: string[];
}

export const TRANSCRIPTION_PROVIDERS: Record<string, TranscriptionProvider> = {
  "deepgram": {
    id: "deepgram",
    name: "Deepgram",
    description: "Fastest and most accurate transcription",
    costPerMinute: 0.0043,
    features: ["streaming", "low latency", "diarization"],
    languages: ["en", "fr", "es", "de", "it", "pt", "ja", "zh", "ko", "nl", "sv"]
  },
  "azure": {
    id: "azure",
    name: "Azure Speech",
    description: "Microsoft's speech recognition",
    costPerMinute: 0.008,
    features: ["good for French", "high stability", "SSML"],
    languages: ["en", "fr", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi"]
  },
  "gladia": {
    id: "gladia",
    name: "Gladia",
    description: "European multilingual transcription",
    costPerMinute: 0.006,
    features: ["multilingual", "European languages", "fast"],
    languages: ["en", "fr", "es", "de", "it", "pt", "nl", "pl", "sv", "cs"]
  }
};

export function getVoiceProviders(): VoiceProvider[] {
  return Object.values(VOICE_PROVIDERS);
}

export function getTranscriptionProviders(): TranscriptionProvider[] {
  return Object.values(TRANSCRIPTION_PROVIDERS);
}

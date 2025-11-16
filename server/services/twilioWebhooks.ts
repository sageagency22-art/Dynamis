import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

/**
 * Validate Twilio webhook signature for security
 */
export function validateTwilioSignature(
  req: any,
  url: string
): boolean {
  const signature = req.headers["x-twilio-signature"];
  if (!signature || !authToken) {
    return false;
  }

  try {
    return twilio.validateRequest(authToken, signature, url, req.body);
  } catch (error) {
    console.error("Twilio signature validation error:", error);
    return false;
  }
}

/**
 * Generate TwiML response for incoming voice call
 */
export function generateVoiceTwiML(options: {
  welcomeMessage?: string;
  voiceUrl?: string;
  statusCallbackUrl?: string;
}): string {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const response = new VoiceResponse();

  if (options.welcomeMessage) {
    response.say({
      voice: "Polly.Lea",
      language: "fr-FR"
    }, options.welcomeMessage);
  }

  // Start media stream for real-time audio processing
  if (options.voiceUrl) {
    const connect = response.connect();
    connect.stream({
      url: options.voiceUrl,
    });
  }

  return response.toString();
}

/**
 * Generate TwiML to end call
 */
export function generateHangupTwiML(): string {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const response = new VoiceResponse();
  response.hangup();
  return response.toString();
}

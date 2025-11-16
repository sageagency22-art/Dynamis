import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

if (!accountSid || !authToken) {
  throw new Error("Missing Twilio credentials: TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are required");
}

const twilioClient = twilio(accountSid, authToken);

export interface AvailableNumber {
  phoneNumber: string;
  friendlyName: string;
  locality: string | null;
  region: string | null;
}

export interface PurchasedNumber {
  sid: string;
  phoneNumber: string;
  friendlyName: string;
}

/**
 * Search for available phone numbers in a specific country
 */
export async function searchAvailableNumbers(
  countryCode: string = "FR",
  areaCode?: number,
  contains?: string,
  limit: number = 10
): Promise<AvailableNumber[]> {
  try {
    const numbers = await twilioClient.availablePhoneNumbers(countryCode)
      .local
      .list({
        areaCode,
        contains,
        voiceEnabled: true,
        limit
      });

    return numbers.map(num => ({
      phoneNumber: num.phoneNumber,
      friendlyName: num.friendlyName,
      locality: num.locality || null,
      region: num.region || null,
    }));
  } catch (error: any) {
    console.error("Twilio search error:", error.message);
    throw new Error(`Failed to search available numbers: ${error.message}`);
  }
}

/**
 * Purchase a phone number from Twilio
 */
export async function purchaseNumber(
  phoneNumber: string,
  voiceUrl?: string,
  statusCallbackUrl?: string
): Promise<PurchasedNumber> {
  try {
    const number = await twilioClient.incomingPhoneNumbers.create({
      phoneNumber,
      voiceUrl: voiceUrl || undefined,
      voiceMethod: "POST",
      statusCallback: statusCallbackUrl || undefined,
      statusCallbackMethod: "POST",
    });

    return {
      sid: number.sid,
      phoneNumber: number.phoneNumber,
      friendlyName: number.friendlyName,
    };
  } catch (error: any) {
    console.error("Twilio purchase error:", error.message);
    throw new Error(`Failed to purchase number: ${error.message}`);
  }
}

/**
 * Configure voice webhook for an existing number
 */
export async function configureNumberVoiceWebhook(
  numberSid: string,
  voiceUrl: string,
  statusCallbackUrl?: string
): Promise<void> {
  try {
    await twilioClient.incomingPhoneNumbers(numberSid).update({
      voiceUrl,
      voiceMethod: "POST",
      statusCallback: statusCallbackUrl || undefined,
      statusCallbackMethod: "POST",
    });
  } catch (error: any) {
    console.error("Twilio webhook config error:", error.message);
    throw new Error(`Failed to configure webhook: ${error.message}`);
  }
}

/**
 * Delete/release a phone number
 */
export async function deleteNumber(numberSid: string): Promise<void> {
  try {
    await twilioClient.incomingPhoneNumbers(numberSid).remove();
  } catch (error: any) {
    console.error("Twilio delete error:", error.message);
    throw new Error(`Failed to delete number: ${error.message}`);
  }
}

export default twilioClient;

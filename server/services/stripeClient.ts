import Stripe from "stripe";

// Use testing key in development/test, production key in production
const stripeSecretKey = process.env.TESTING_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  throw new Error("Missing Stripe credentials: STRIPE_SECRET_KEY or TESTING_STRIPE_SECRET_KEY is required");
}

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2024-11-20.acacia",
});

export interface CheckoutSessionOptions {
  amount: number; // Amount in EUR
  organizationId: string;
  successUrl: string;
  cancelUrl: string;
}

/**
 * Create a Stripe Checkout session for payment
 */
export async function createCheckoutSession(
  options: CheckoutSessionOptions
): Promise<{ sessionId: string; url: string }> {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: "Recharge de crédit MGX Voice AI",
              description: `Ajout de ${options.amount}€ à votre solde`,
            },
            unit_amount: Math.round(options.amount * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: options.successUrl,
      cancel_url: options.cancelUrl,
      metadata: {
        organizationId: options.organizationId,
        amount: options.amount.toString(),
      },
    });

    if (!session.url) {
      throw new Error("Stripe session created but no URL returned");
    }

    return {
      sessionId: session.id,
      url: session.url,
    };
  } catch (error: any) {
    console.error("Stripe checkout error:", error.message);
    throw new Error(`Failed to create checkout session: ${error.message}`);
  }
}

/**
 * Retrieve a checkout session by ID
 */
export async function getCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  try {
    return await stripe.checkout.sessions.retrieve(sessionId);
  } catch (error: any) {
    console.error("Stripe session retrieval error:", error.message);
    throw new Error(`Failed to retrieve session: ${error.message}`);
  }
}

/**
 * Construct webhook event from raw body and signature
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  webhookSecret: string
): Stripe.Event {
  try {
    return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error: any) {
    console.error("Stripe webhook verification error:", error.message);
    throw new Error(`Webhook signature verification failed: ${error.message}`);
  }
}

export default stripe;

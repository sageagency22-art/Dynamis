import type { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { storage } from "./storage";
import { pool } from "./db";
import { hashPassword, verifyPassword, generateToken, generateTokenExpiry, isTokenExpired } from "./auth-utils";
import { OAuth2Client } from "google-auth-library";

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET environment variable must be set for security");
}

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.REPLIT_DOMAINS 
  ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}/api/auth/google/callback`
  : "http://localhost:5000/api/auth/google/callback";

const googleClient = GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET 
  ? new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI)
  : null;

declare module "express-session" {
  interface SessionData {
    userId?: string;
    googleOAuthState?: string;
  }
}

const PgSession = connectPgSimple(session);

export function setupCustomAuth(app: Express) {
  app.use(
    session({
      store: new PgSession({
        pool: pool, // Use native PostgreSQL pool instead of Drizzle client
        tableName: "sessions", // Plural to match schema
        createTableIfMissing: false, // Already exists from schema
      }),
      secret: SESSION_SECRET,
      name: "dynamis.sid", // Different from default "connect.sid" to avoid conflicts with Replit auth
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true, // Prevent XSS attacks by not allowing client-side JS to access cookie
        secure: process.env.NODE_ENV === "production", // Only send cookie over HTTPS in production
        sameSite: "lax", // CSRF protection: don't send cookie on cross-site POST requests
        maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
      },
    })
  );
}

export async function isCustomAuthenticated(req: any, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // Attach user object to request for compatibility with existing routes
  // that expect req.user.claims.sub
  const user = await storage.getUser(req.session.userId);
  if (!user) {
    req.session.destroy(() => {});
    return res.status(401).json({ message: "User not found" });
  }
  
  req.user = {
    claims: {
      sub: user.id,
      email: user.email,
    },
    ...user,
  };
  
  next();
}

export async function handleSignup(req: Request, res: Response) {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email et mot de passe requis" });
    }

    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: "Un compte existe déjà avec cet email" });
    }

    const passwordHash = await hashPassword(password);
    const emailVerificationToken = generateToken();
    const emailVerificationExpires = generateTokenExpiry(24);

    const user = await storage.upsertUser({
      email,
      firstName: firstName || null,
      lastName: lastName || null,
      passwordHash,
      emailVerified: false,
      emailVerificationToken,
      emailVerificationExpires,
      authProvider: "email",
    });

    // TODO: Send verification email
    console.log(`Verification token for ${email}: ${emailVerificationToken}`);
    console.log(`Verification link: ${process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 'http://localhost:5000'}/api/auth/verify-email?token=${emailVerificationToken}`);

    res.json({ 
      message: "Compte créé avec succès. Vérifiez votre email pour confirmer votre compte.",
      userId: user.id 
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Erreur lors de l'inscription" });
  }
}

export async function handleLogin(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email et mot de passe requis" });
    }

    const user = await storage.getUserByEmail(email);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" });
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" });
    }

    if (!user.emailVerified) {
      return res.status(403).json({ message: "Veuillez vérifier votre email avant de vous connecter" });
    }

    // Create organization for new users if they don't have one
    if (!user.organizationId) {
      const org = await storage.createOrganization({
        name: `${user.firstName || user.email}'s Organization`,
        balance: 15, // Initial free credits
      });

      await storage.updateUser(user.id, {
        organizationId: org.id,
      });
    }

    req.session.userId = user.id;
    res.json({ message: "Connexion réussie", user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Erreur lors de la connexion" });
  }
}

export async function handleLogout(req: Request, res: Response) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Erreur lors de la déconnexion" });
    }
    res.json({ message: "Déconnexion réussie" });
  });
}

export async function handleVerifyEmail(req: Request, res: Response) {
  try {
    const { token } = req.query;

    if (!token || typeof token !== "string") {
      return res.status(400).json({ message: "Token invalide" });
    }

    const user = await storage.getUserByEmailVerificationToken(token);
    if (!user) {
      return res.status(400).json({ message: "Token invalide ou expiré" });
    }

    if (user.emailVerificationExpires && isTokenExpired(user.emailVerificationExpires)) {
      return res.status(400).json({ message: "Le lien de vérification a expiré" });
    }

    await storage.updateUser(user.id, {
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    });

    res.json({ message: "Email vérifié avec succès ! Vous pouvez maintenant vous connecter." });
  } catch (error) {
    console.error("Email verification error:", error);
    res.status(500).json({ message: "Erreur lors de la vérification" });
  }
}

export async function handleForgotPassword(req: Request, res: Response) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email requis" });
    }

    const user = await storage.getUserByEmail(email);
    if (!user) {
      // Don't reveal if user exists
      return res.json({ message: "Si un compte existe avec cet email, vous recevrez un lien de réinitialisation" });
    }

    const passwordResetToken = generateToken();
    const passwordResetExpires = generateTokenExpiry(1); // 1 hour

    await storage.updateUser(user.id, {
      passwordResetToken,
      passwordResetExpires,
    });

    // TODO: Send password reset email
    console.log(`Password reset token for ${email}: ${passwordResetToken}`);
    console.log(`Reset link: ${process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 'http://localhost:5000'}/reset-password?token=${passwordResetToken}`);

    res.json({ message: "Si un compte existe avec cet email, vous recevrez un lien de réinitialisation" });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Erreur lors de la demande de réinitialisation" });
  }
}

export async function handleResetPassword(req: Request, res: Response) {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: "Token et mot de passe requis" });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères" });
    }

    const user = await storage.getUserByPasswordResetToken(token);
    if (!user) {
      return res.status(400).json({ message: "Token invalide ou expiré" });
    }

    if (user.passwordResetExpires && isTokenExpired(user.passwordResetExpires)) {
      return res.status(400).json({ message: "Le lien de réinitialisation a expiré" });
    }

    const passwordHash = await hashPassword(password);

    await storage.updateUser(user.id, {
      passwordHash,
      passwordResetToken: null,
      passwordResetExpires: null,
    });

    res.json({ message: "Mot de passe réinitialisé avec succès" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ message: "Erreur lors de la réinitialisation" });
  }
}

export function getGoogleAuthUrl(req: Request) {
  if (!googleClient) {
    throw new Error("Google OAuth not configured");
  }

  // Generate CSRF state token
  const state = generateToken(16);
  req.session.googleOAuthState = state;

  return googleClient.generateAuthUrl({
    access_type: "offline",
    scope: ["email", "profile"],
    prompt: "select_account",
    state,
  });
}

export async function handleGoogleCallback(req: Request, res: Response) {
  try {
    if (!googleClient) {
      console.warn("Google OAuth callback attempted but not configured");
      return res.redirect("/login?error=google_not_configured");
    }

    const { code, state } = req.query;

    if (!code || typeof code !== "string") {
      return res.redirect("/login?error=invalid_code");
    }

    // Validate CSRF state token
    if (!state || state !== req.session.googleOAuthState) {
      console.warn("Google OAuth CSRF state mismatch");
      return res.redirect("/login?error=invalid_state");
    }

    // Clear state after validation
    delete req.session.googleOAuthState;

    const { tokens } = await googleClient.getToken(code);
    googleClient.setCredentials(tokens);

    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token!,
      audience: GOOGLE_CLIENT_ID!,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      return res.status(400).json({ message: "Invalid Google token" });
    }

    const { sub: googleId, email, given_name: firstName, family_name: lastName, picture } = payload;

    if (!email) {
      return res.status(400).json({ message: "Email requis de Google" });
    }

    let user = await storage.getUserByGoogleId(googleId);

    if (!user) {
      user = await storage.getUserByEmail(email);

      if (user) {
        // Link Google account to existing email account
        await storage.updateUser(user.id, {
          googleId,
          authProvider: "google",
          emailVerified: true, // Google emails are verified
        });
      } else {
        // Create new user
        user = await storage.upsertUser({
          email,
          firstName: firstName || null,
          lastName: lastName || null,
          profileImageUrl: picture || null,
          googleId,
          authProvider: "google",
          emailVerified: true,
        });

        // Create organization for new user
        const org = await storage.createOrganization({
          name: `${firstName || email}'s Organization`,
          balance: 15,
        });

        await storage.updateUser(user.id, {
          organizationId: org.id,
        });
      }
    } else if (!user.organizationId) {
      // Create organization if missing
      const org = await storage.createOrganization({
        name: `${user.firstName || user.email}'s Organization`,
        balance: 15,
      });

      await storage.updateUser(user.id, {
        organizationId: org.id,
      });
    }

    req.session.userId = user.id;
    res.redirect("/");
  } catch (error) {
    console.error("Google callback error:", error);
    res.redirect("/login?error=google_auth_failed");
  }
}

export async function getCurrentUser(req: Request, res: Response) {
  try {
    if (!req.session.userId) {
      // Return null user instead of 401 to allow public pages
      return res.json({ user: null });
    }

    const user = await storage.getUser(req.session.userId);

    if (!user) {
      req.session.destroy(() => {});
      return res.json({ user: null });
    }

    // SECURITY: Remove sensitive fields before returning to client
    const sanitizedUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      profileImageUrl: user.profileImageUrl,
      emailVerified: user.emailVerified,
      authProvider: user.authProvider,
      organizationId: user.organizationId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      // Deliberately omit: passwordHash, emailVerificationToken, emailVerificationExpires,
      // passwordResetToken, passwordResetExpires, googleId
    };

    res.json(sanitizedUser);
  } catch (error) {
    console.error("Get current user error:", error);
    res.status(500).json({ message: "Erreur lors de la récupération de l'utilisateur" });
  }
}

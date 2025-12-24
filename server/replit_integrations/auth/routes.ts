import type { Express } from "express";
import { authStorage } from "./storage";
import { isAuthenticated } from "./replitAuth";
import { db } from "../../db";
import { users } from "@shared/models/auth";
import { eq, and, ne } from "drizzle-orm";
import { sql } from "drizzle-orm";

// Register auth-specific routes
export function registerAuthRoutes(app: Express): void {
  // Get current authenticated user
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await authStorage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if user is deleted - they should not have access
      if (user.isDeleted) {
        return res.status(403).json({ message: "Your account has been deactivated. Please contact an administrator." });
      }
      
      // Determine onboarding status
      // Check if any admin exists in the system
      const [adminCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(and(eq(users.role, "admin"), eq(users.isDeleted, false)));
      
      const hasAdmin = (adminCount?.count ?? 0) > 0;
      const hasPassword = !!user.password;
      
      let onboardingStatus: "requiresInitialization" | "requiresOnboarding" | "complete";
      
      if (!hasAdmin) {
        // No admin exists - first user needs to initialize system
        onboardingStatus = "requiresInitialization";
      } else if (user.role === "admin" || user.role === "staff") {
        // User has a role assigned - they're already in the system
        onboardingStatus = "complete";
      } else if (hasPassword) {
        // User was pre-created by admin with password
        onboardingStatus = "complete";
      } else {
        // New self-registered user - needs full onboarding
        onboardingStatus = "requiresOnboarding";
      }
      
      // Return user data with onboarding flags (never send actual password to client)
      const { password, ...safeUser } = user;
      res.json({
        ...safeUser,
        hasPassword,
        onboardingStatus,
        missingProfileFields: {
          firstName: !user.firstName,
          lastName: !user.lastName,
        },
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
}

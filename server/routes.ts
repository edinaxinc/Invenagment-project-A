import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { storage } from "./storage";
import {
  createUserSchema,
  resetPasswordSchema,
  insertPermissionGroupSchema,
  updatePermissionGroupSchema,
  updateSystemSettingsSchema,
} from "@shared/models/auth";
import { z } from "zod";

// Middleware to check if user is admin (use after isAuthenticated)
const isAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userReq = req as any;
    const userId = userReq.user?.claims?.sub;
    
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const user = await storage.getUserById(userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    userReq.adminUser = user;
    next();
  } catch (error) {
    console.error("Admin check error:", error);
    res.status(500).json({ message: "Authentication error" });
  }
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Replit Auth (MUST be before other routes)
  await setupAuth(app);
  registerAuthRoutes(app);

  // ============================================
  // SYSTEM STATUS ROUTES (Public)
  // ============================================

  // Check if system is initialized (admin exists)
  app.get("/api/system/status", async (req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      const adminCount = await storage.getAdminCount();
      
      res.json({
        systemInitialized: settings?.systemInitialized ?? false,
        hasAdmin: adminCount > 0,
        themeColor: settings?.themeColor ?? "#6366f1",
      });
    } catch (error) {
      console.error("Error fetching system status:", error);
      res.status(500).json({ message: "Failed to fetch system status" });
    }
  });

  // ============================================
  // ONBOARDING ROUTES (For new users)
  // ============================================

  // Initialize system (first admin setup)
  app.post("/api/system/initialize", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if already initialized
      const adminCount = await storage.getAdminCount();
      if (adminCount > 0) {
        return res.status(400).json({ message: "System already initialized" });
      }

      const settings = await storage.initializeSystem(userId);
      const user = await storage.getUserById(userId);
      
      res.json({ settings, user });
    } catch (error) {
      console.error("Error initializing system:", error);
      res.status(500).json({ message: "Failed to initialize system" });
    }
  });

  // Complete user name if missing (for first admin)
  app.post("/api/users/complete-name", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { firstName, lastName } = req.body;

      if (!firstName || !lastName) {
        return res.status(400).json({ message: "First and last name required" });
      }

      const user = await storage.updateUser(userId, { firstName, lastName });
      res.json(user);
    } catch (error) {
      console.error("Error updating user name:", error);
      res.status(500).json({ message: "Failed to update user name" });
    }
  });

  // Complete onboarding for new staff user (with invitation code)
  app.post("/api/users/complete-onboarding", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { firstName, lastName, password, invitationCode } = req.body;

      // Validate invitation code
      const isValidCode = await storage.validateInvitationCode(invitationCode);
      if (!isValidCode) {
        return res.status(400).json({ 
          message: "Invalid invitation code. Please contact your administrator." 
        });
      }

      const user = await storage.completeUserOnboarding(
        userId,
        firstName,
        lastName,
        password
      );
      
      res.json(user);
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  // ============================================
  // SYSTEM SETTINGS ROUTES (Admin only)
  // ============================================

  app.get("/api/settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      let settings = await storage.getSystemSettings();
      if (!settings) {
        settings = await storage.updateSystemSettings({
          companyName: "",
          companyEmail: "",
        });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.patch("/api/settings", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updateSystemSettingsSchema.parse(req.body);
      const settings = await storage.updateSystemSettings(validated);
      res.json(settings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating settings:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  app.post("/api/settings/regenerate-code", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const newCode = await storage.regenerateInvitationCode();
      res.json({ invitationCode: newCode });
    } catch (error) {
      console.error("Error regenerating invitation code:", error);
      res.status(500).json({ message: "Failed to regenerate invitation code" });
    }
  });

  // ============================================
  // USER ROUTES (Admin only)
  // ============================================

  app.get("/api/users", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get("/api/users/assigned", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAssignedUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching assigned users:", error);
      res.status(500).json({ message: "Failed to fetch assigned users" });
    }
  });

  app.get("/api/users/unassigned", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getUnassignedUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching unassigned users:", error);
      res.status(500).json({ message: "Failed to fetch unassigned users" });
    }
  });

  app.get("/api/users/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const user = await storage.getUserById(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/users", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = createUserSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(validated.email);
      if (existingUser) {
        return res.status(400).json({ message: "A user with this email already exists" });
      }

      const user = await storage.createUser(validated);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const user = await storage.updateUser(req.params.id, req.body);
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteUser(req.params.id);
      res.json({ message: "User deleted" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  app.post("/api/users/:id/reset-password", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = resetPasswordSchema.parse(req.body);
      await storage.resetUserPassword(
        req.params.id,
        validated.password,
        validated.isOneTimePassword ?? false
      );
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error resetting password:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  app.post("/api/users/:id/assign-properties", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { propertyIds } = req.body;
      if (!Array.isArray(propertyIds)) {
        return res.status(400).json({ message: "Property IDs must be an array" });
      }
      const user = await storage.assignPropertiesToUser(req.params.id, propertyIds);
      res.json(user);
    } catch (error) {
      console.error("Error assigning properties:", error);
      res.status(500).json({ message: "Failed to assign properties" });
    }
  });

  // ============================================
  // PERMISSION GROUP ROUTES (Admin only)
  // ============================================

  app.get("/api/permission-groups", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const groups = await storage.getPermissionGroups();
      
      // Add user count to each group
      const groupsWithCount = await Promise.all(
        groups.map(async (group) => ({
          ...group,
          usersCount: await storage.getPermissionGroupUsersCount(group.id),
        }))
      );
      
      res.json(groupsWithCount);
    } catch (error) {
      console.error("Error fetching permission groups:", error);
      res.status(500).json({ message: "Failed to fetch permission groups" });
    }
  });

  app.get("/api/permission-groups/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const group = await storage.getPermissionGroupById(parseInt(req.params.id));
      if (!group) {
        return res.status(404).json({ message: "Permission group not found" });
      }
      res.json(group);
    } catch (error) {
      console.error("Error fetching permission group:", error);
      res.status(500).json({ message: "Failed to fetch permission group" });
    }
  });

  app.post("/api/permission-groups", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertPermissionGroupSchema.parse(req.body);
      const group = await storage.createPermissionGroup(validated);
      res.status(201).json(group);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating permission group:", error);
      res.status(500).json({ message: "Failed to create permission group" });
    }
  });

  app.patch("/api/permission-groups/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updatePermissionGroupSchema.parse(req.body);
      const group = await storage.updatePermissionGroup(
        parseInt(req.params.id),
        validated
      );
      res.json(group);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating permission group:", error);
      res.status(500).json({ message: "Failed to update permission group" });
    }
  });

  app.delete("/api/permission-groups/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deletePermissionGroup(parseInt(req.params.id));
      res.json({ message: "Permission group deleted" });
    } catch (error) {
      console.error("Error deleting permission group:", error);
      res.status(500).json({ message: "Failed to delete permission group" });
    }
  });

  return httpServer;
}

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
import {
  insertCategorySchema,
  updateCategorySchema,
  insertVariantTypeSchema,
  updateVariantTypeSchema,
  insertVariantValueSchema,
  updateVariantValueSchema,
  insertVendorSchema,
  updateVendorSchema,
  insertProductSchema,
  updateProductSchema,
  insertProductVariantSchema,
  insertBundleSchema,
  updateBundleSchema,
  insertProductRequestSchema,
} from "@shared/models/products";
import {
  insertPropertySchema,
  updatePropertySchema,
  insertUnitSchema,
  updateUnitSchema,
} from "@shared/models/properties";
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

  // ============================================
  // CATEGORY ROUTES (Admin only)
  // ============================================

  app.get("/api/categories", isAuthenticated, async (req, res) => {
    try {
      const search = req.query.search as string | undefined;
      const categories = await storage.getCategories(search);
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.get("/api/categories/:id", isAuthenticated, async (req, res) => {
    try {
      const category = await storage.getCategoryById(parseInt(req.params.id));
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error fetching category:", error);
      res.status(500).json({ message: "Failed to fetch category" });
    }
  });

  app.post("/api/categories", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(validated);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating category:", error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  app.patch("/api/categories/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updateCategorySchema.parse(req.body);
      const category = await storage.updateCategory(parseInt(req.params.id), validated);
      res.json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating category:", error);
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  app.delete("/api/categories/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteCategory(parseInt(req.params.id));
      res.json({ message: "Category deleted" });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  app.post("/api/categories/bulk-delete", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: "IDs must be a non-empty array" });
      }
      await storage.deleteCategoriesBulk(ids);
      res.json({ message: "Categories deleted" });
    } catch (error) {
      console.error("Error bulk deleting categories:", error);
      res.status(500).json({ message: "Failed to delete categories" });
    }
  });

  // ============================================
  // VARIANT TYPE ROUTES (Admin only)
  // ============================================

  app.get("/api/variant-types", isAuthenticated, async (req, res) => {
    try {
      const types = await storage.getVariantTypes();
      res.json(types);
    } catch (error) {
      console.error("Error fetching variant types:", error);
      res.status(500).json({ message: "Failed to fetch variant types" });
    }
  });

  app.get("/api/variant-types/:id", isAuthenticated, async (req, res) => {
    try {
      const type = await storage.getVariantTypeById(parseInt(req.params.id));
      if (!type) {
        return res.status(404).json({ message: "Variant type not found" });
      }
      res.json(type);
    } catch (error) {
      console.error("Error fetching variant type:", error);
      res.status(500).json({ message: "Failed to fetch variant type" });
    }
  });

  app.post("/api/variant-types", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertVariantTypeSchema.parse(req.body);
      const type = await storage.createVariantType(validated);
      res.status(201).json(type);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating variant type:", error);
      res.status(500).json({ message: "Failed to create variant type" });
    }
  });

  app.patch("/api/variant-types/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updateVariantTypeSchema.parse(req.body);
      const type = await storage.updateVariantType(parseInt(req.params.id), validated);
      res.json(type);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating variant type:", error);
      res.status(500).json({ message: "Failed to update variant type" });
    }
  });

  app.delete("/api/variant-types/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteVariantType(parseInt(req.params.id));
      res.json({ message: "Variant type deleted" });
    } catch (error) {
      console.error("Error deleting variant type:", error);
      res.status(500).json({ message: "Failed to delete variant type" });
    }
  });

  // ============================================
  // VARIANT VALUE ROUTES (Admin only)
  // ============================================

  app.get("/api/variant-types/:typeId/values", isAuthenticated, async (req, res) => {
    try {
      const values = await storage.getVariantValuesByTypeId(parseInt(req.params.typeId));
      res.json(values);
    } catch (error) {
      console.error("Error fetching variant values:", error);
      res.status(500).json({ message: "Failed to fetch variant values" });
    }
  });

  app.post("/api/variant-values", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertVariantValueSchema.parse(req.body);
      const value = await storage.createVariantValue(validated);
      res.status(201).json(value);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating variant value:", error);
      res.status(500).json({ message: "Failed to create variant value" });
    }
  });

  app.patch("/api/variant-values/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updateVariantValueSchema.parse(req.body);
      const value = await storage.updateVariantValue(parseInt(req.params.id), validated);
      res.json(value);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating variant value:", error);
      res.status(500).json({ message: "Failed to update variant value" });
    }
  });

  app.delete("/api/variant-values/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteVariantValue(parseInt(req.params.id));
      res.json({ message: "Variant value deleted" });
    } catch (error) {
      console.error("Error deleting variant value:", error);
      res.status(500).json({ message: "Failed to delete variant value" });
    }
  });

  // ============================================
  // VENDOR ROUTES (Admin only)
  // ============================================

  app.get("/api/vendors", isAuthenticated, async (req, res) => {
    try {
      const search = req.query.search as string | undefined;
      const vendors = await storage.getVendors(search);
      res.json(vendors);
    } catch (error) {
      console.error("Error fetching vendors:", error);
      res.status(500).json({ message: "Failed to fetch vendors" });
    }
  });

  app.get("/api/vendors/:id", isAuthenticated, async (req, res) => {
    try {
      const vendor = await storage.getVendorById(parseInt(req.params.id));
      if (!vendor) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      res.json(vendor);
    } catch (error) {
      console.error("Error fetching vendor:", error);
      res.status(500).json({ message: "Failed to fetch vendor" });
    }
  });

  app.post("/api/vendors", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertVendorSchema.parse(req.body);
      const vendor = await storage.createVendor(validated);
      res.status(201).json(vendor);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating vendor:", error);
      res.status(500).json({ message: "Failed to create vendor" });
    }
  });

  app.patch("/api/vendors/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updateVendorSchema.parse(req.body);
      const vendor = await storage.updateVendor(parseInt(req.params.id), validated);
      res.json(vendor);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating vendor:", error);
      res.status(500).json({ message: "Failed to update vendor" });
    }
  });

  app.delete("/api/vendors/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteVendor(parseInt(req.params.id));
      res.json({ message: "Vendor deleted" });
    } catch (error) {
      console.error("Error deleting vendor:", error);
      res.status(500).json({ message: "Failed to delete vendor" });
    }
  });

  // ============================================
  // PRODUCT ROUTES
  // ============================================

  app.get("/api/products", isAuthenticated, async (req, res) => {
    try {
      const filters = {
        search: req.query.search as string | undefined,
        categoryId: req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined,
        vendorId: req.query.vendorId ? parseInt(req.query.vendorId as string) : undefined,
        accessType: req.query.accessType as string | undefined,
        hasVariants: req.query.hasVariants === "true" ? true : req.query.hasVariants === "false" ? false : undefined,
        isBundle: req.query.isBundle === "true" ? true : req.query.isBundle === "false" ? false : undefined,
        includeAlternates: req.query.includeAlternates === "true", // default false - exclude alternate products
      };
      const products = await storage.getProducts(filters);
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", isAuthenticated, async (req, res) => {
    try {
      const product = await storage.getProductById(parseInt(req.params.id));
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.post("/api/products", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(validated);
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.patch("/api/products/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updateProductSchema.parse(req.body);
      const product = await storage.updateProduct(parseInt(req.params.id), validated);
      res.json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteProduct(parseInt(req.params.id));
      res.json({ message: "Product deleted" });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // ============================================
  // PRODUCT VARIANT ROUTES
  // ============================================

  app.get("/api/products/:productId/variants", isAuthenticated, async (req, res) => {
    try {
      const variants = await storage.getProductVariants(parseInt(req.params.productId));
      res.json(variants);
    } catch (error) {
      console.error("Error fetching product variants:", error);
      res.status(500).json({ message: "Failed to fetch product variants" });
    }
  });

  app.post("/api/product-variants", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertProductVariantSchema.parse(req.body);
      const variant = await storage.createProductVariant(validated);
      res.status(201).json(variant);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating product variant:", error);
      res.status(500).json({ message: "Failed to create product variant" });
    }
  });

  app.post("/api/product-variants/bulk", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { variants } = req.body;
      if (!Array.isArray(variants)) {
        return res.status(400).json({ message: "Variants must be an array" });
      }
      const validated = variants.map((v: any) => insertProductVariantSchema.parse(v));
      const created = await storage.createProductVariantsBulk(validated);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating product variants:", error);
      res.status(500).json({ message: "Failed to create product variants" });
    }
  });

  app.delete("/api/product-variants/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteProductVariant(parseInt(req.params.id));
      res.json({ message: "Product variant deleted" });
    } catch (error) {
      console.error("Error deleting product variant:", error);
      res.status(500).json({ message: "Failed to delete product variant" });
    }
  });

  // ============================================
  // BUNDLE ROUTES
  // ============================================

  app.get("/api/bundles", isAuthenticated, async (req, res) => {
    try {
      const search = req.query.search as string | undefined;
      const bundles = await storage.getBundles(search);
      res.json(bundles);
    } catch (error) {
      console.error("Error fetching bundles:", error);
      res.status(500).json({ message: "Failed to fetch bundles" });
    }
  });

  app.get("/api/bundles/:id", isAuthenticated, async (req, res) => {
    try {
      const bundle = await storage.getBundleById(parseInt(req.params.id));
      if (!bundle) {
        return res.status(404).json({ message: "Bundle not found" });
      }
      res.json(bundle);
    } catch (error) {
      console.error("Error fetching bundle:", error);
      res.status(500).json({ message: "Failed to fetch bundle" });
    }
  });

  app.post("/api/bundles", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertBundleSchema.parse(req.body);
      const bundle = await storage.createBundle(validated);
      res.status(201).json(bundle);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating bundle:", error);
      res.status(500).json({ message: "Failed to create bundle" });
    }
  });

  app.patch("/api/bundles/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updateBundleSchema.parse(req.body);
      const bundle = await storage.updateBundle(parseInt(req.params.id), validated);
      res.json(bundle);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating bundle:", error);
      res.status(500).json({ message: "Failed to update bundle" });
    }
  });

  app.delete("/api/bundles/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteBundle(parseInt(req.params.id));
      res.json({ message: "Bundle deleted" });
    } catch (error) {
      console.error("Error deleting bundle:", error);
      res.status(500).json({ message: "Failed to delete bundle" });
    }
  });

  // ============================================
  // PRODUCT REQUEST ROUTES
  // ============================================

  app.get("/api/product-requests", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const filters = {
        status: req.query.status as string | undefined,
        propertyId: req.query.propertyId ? parseInt(req.query.propertyId as string) : undefined,
      };
      const requests = await storage.getProductRequests(filters);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching product requests:", error);
      res.status(500).json({ message: "Failed to fetch product requests" });
    }
  });

  app.get("/api/product-requests/my", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const requests = await storage.getUserProductRequests(userId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching user product requests:", error);
      res.status(500).json({ message: "Failed to fetch your product requests" });
    }
  });

  app.get("/api/product-requests/:id", isAuthenticated, async (req, res) => {
    try {
      const request = await storage.getProductRequestById(parseInt(req.params.id));
      if (!request) {
        return res.status(404).json({ message: "Product request not found" });
      }
      res.json(request);
    } catch (error) {
      console.error("Error fetching product request:", error);
      res.status(500).json({ message: "Failed to fetch product request" });
    }
  });

  app.post("/api/product-requests", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Strip any client-provided security-sensitive fields and set from authenticated user
      const { requestedByUserId: _ignored, status: _ignoredStatus, ...clientData } = req.body;
      const data = { ...clientData, requestedByUserId: userId };
      const validated = insertProductRequestSchema.parse(data);
      const request = await storage.createProductRequest(validated);
      res.status(201).json(request);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating product request:", error);
      res.status(500).json({ message: "Failed to create product request" });
    }
  });

  app.post("/api/product-requests/:id/approve", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { productId } = req.body;
      if (!productId) {
        return res.status(400).json({ message: "Product ID is required" });
      }
      const request = await storage.approveProductRequest(parseInt(req.params.id), productId);
      res.json(request);
    } catch (error) {
      console.error("Error approving product request:", error);
      res.status(500).json({ message: "Failed to approve product request" });
    }
  });

  app.post("/api/product-requests/:id/reject", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { reason } = req.body;
      const request = await storage.rejectProductRequest(parseInt(req.params.id), reason);
      res.json(request);
    } catch (error) {
      console.error("Error rejecting product request:", error);
      res.status(500).json({ message: "Failed to reject product request" });
    }
  });

  // ============================================
  // PROPERTIES ROUTES
  // ============================================

  app.get("/api/properties", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const userPropertyIds = user.role === "admin" ? undefined : (user.propertyIds || []);
      const properties = await storage.getProperties(userPropertyIds);
      res.json(properties);
    } catch (error) {
      console.error("Error fetching properties:", error);
      res.status(500).json({ message: "Failed to fetch properties" });
    }
  });

  app.get("/api/properties/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      const propertyId = parseInt(req.params.id);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(propertyId))) {
        return res.status(403).json({ message: "Access denied to this property" });
      }

      const property = await storage.getPropertyById(propertyId);
      if (!property) {
        return res.status(404).json({ message: "Property not found" });
      }
      res.json(property);
    } catch (error) {
      console.error("Error fetching property:", error);
      res.status(500).json({ message: "Failed to fetch property" });
    }
  });

  app.get("/api/properties/:id/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      const propertyId = parseInt(req.params.id);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(propertyId))) {
        return res.status(403).json({ message: "Access denied to this property" });
      }

      const stats = await storage.getPropertyStats(propertyId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching property stats:", error);
      res.status(500).json({ message: "Failed to fetch property stats" });
    }
  });

  app.post("/api/properties", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = insertPropertySchema.parse(req.body);
      const property = await storage.createProperty(validated);
      res.status(201).json(property);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating property:", error);
      res.status(500).json({ message: "Failed to create property" });
    }
  });

  app.patch("/api/properties/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const validated = updatePropertySchema.parse(req.body);
      const property = await storage.updateProperty(parseInt(req.params.id), validated);
      res.json(property);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating property:", error);
      res.status(500).json({ message: "Failed to update property" });
    }
  });

  app.delete("/api/properties/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteProperty(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting property:", error);
      res.status(500).json({ message: "Failed to delete property" });
    }
  });

  // ============================================
  // UNITS ROUTES
  // ============================================

  app.get("/api/properties/:propertyId/units", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      const propertyId = parseInt(req.params.propertyId);
      const search = req.query.search as string | undefined;
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(propertyId))) {
        return res.status(403).json({ message: "Access denied to this property" });
      }

      const units = await storage.getUnits(propertyId, search);
      res.json(units);
    } catch (error) {
      console.error("Error fetching units:", error);
      res.status(500).json({ message: "Failed to fetch units" });
    }
  });

  app.get("/api/units/:id", isAuthenticated, async (req: any, res) => {
    try {
      const unit = await storage.getUnitById(parseInt(req.params.id));
      if (!unit) {
        return res.status(404).json({ message: "Unit not found" });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(unit.propertyId))) {
        return res.status(403).json({ message: "Access denied to this unit" });
      }

      res.json(unit);
    } catch (error) {
      console.error("Error fetching unit:", error);
      res.status(500).json({ message: "Failed to fetch unit" });
    }
  });

  app.post("/api/properties/:propertyId/units", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      const propertyId = parseInt(req.params.propertyId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(propertyId))) {
        return res.status(403).json({ message: "Access denied to this property" });
      }

      const validated = insertUnitSchema.parse({ ...req.body, propertyId });
      const unit = await storage.createUnit(validated);
      res.status(201).json(unit);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating unit:", error);
      res.status(500).json({ message: "Failed to create unit" });
    }
  });

  app.patch("/api/units/:id", isAuthenticated, async (req: any, res) => {
    try {
      const unit = await storage.getUnitById(parseInt(req.params.id));
      if (!unit) {
        return res.status(404).json({ message: "Unit not found" });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(unit.propertyId))) {
        return res.status(403).json({ message: "Access denied to this unit" });
      }

      const validated = updateUnitSchema.parse(req.body);
      const updatedUnit = await storage.updateUnit(parseInt(req.params.id), validated);
      res.json(updatedUnit);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating unit:", error);
      res.status(500).json({ message: "Failed to update unit" });
    }
  });

  app.delete("/api/units/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteUnit(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting unit:", error);
      res.status(500).json({ message: "Failed to delete unit" });
    }
  });

  // ============================================
  // PRODUCT USAGE ROUTES
  // ============================================

  app.get("/api/properties/:propertyId/product-usage", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      const propertyId = parseInt(req.params.propertyId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(propertyId))) {
        return res.status(403).json({ message: "Access denied to this property" });
      }

      const filters: { propertyId?: number; unitId?: number; usageType?: string } = { propertyId };
      if (req.query.unitId) {
        filters.unitId = parseInt(req.query.unitId as string);
      }
      if (req.query.usageType) {
        filters.usageType = req.query.usageType as string;
      }

      const usage = await storage.getProductUsage(filters);
      res.json(usage);
    } catch (error) {
      console.error("Error fetching product usage:", error);
      res.status(500).json({ message: "Failed to fetch product usage" });
    }
  });

  // ============================================
  // STAFF BY PROPERTY ROUTES
  // ============================================

  app.get("/api/properties/:propertyId/staff", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      const propertyId = parseInt(req.params.propertyId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      if (user.role !== "admin" && (!user.propertyIds || !user.propertyIds.includes(propertyId))) {
        return res.status(403).json({ message: "Access denied to this property" });
      }

      const staff = await storage.getStaffByPropertyId(propertyId);
      res.json(staff);
    } catch (error) {
      console.error("Error fetching property staff:", error);
      res.status(500).json({ message: "Failed to fetch property staff" });
    }
  });

  return httpServer;
}

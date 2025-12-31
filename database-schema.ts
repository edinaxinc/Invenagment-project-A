/**
 * Property Management Procurement System - Complete Database Schema
 * 
 * This file contains the complete Drizzle ORM schema for PostgreSQL.
 * It is a faithful aggregation of all schema files from shared/models/*.ts
 * 
 * To use:
 * 1. Install dependencies: npm install drizzle-orm drizzle-zod pg zod
 * 2. Install dev dependencies: npm install -D drizzle-kit @types/pg
 * 3. Create drizzle.config.ts pointing to this file
 * 4. Run: npx drizzle-kit push
 * 
 * Tables (18 total):
 * - Auth: sessions, system_settings, permission_groups, users
 * - Products: categories, variant_types, variant_values, vendors, products, product_variants, bundles, product_requests
 * - Properties: properties, units, product_usage
 * - Orders: orders, order_items, purchase_orders, cart_items
 */

import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import { boolean, decimal, index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// SECTION 1: AUTH & SYSTEM TABLES (from shared/models/auth.ts)
// ============================================================================

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// System settings table (single row for app configuration)
export const systemSettings = pgTable("system_settings", {
  id: integer("id").primaryKey().default(1),
  companyName: varchar("company_name", { length: 255 }),
  companyEmail: varchar("company_email", { length: 255 }),
  companyLogoUrl: varchar("company_logo_url", { length: 500 }),
  themeColor: varchar("theme_color", { length: 7 }).default("#6366f1"),
  invitationCode: varchar("invitation_code", { length: 8 }),
  systemInitialized: boolean("system_initialized").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Permission Groups table
export const permissionGroups = pgTable("permission_groups", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  permissions: jsonb("permissions").default({}),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email", { length: 255 }).unique(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  password: varchar("password", { length: 255 }),
  role: varchar("role", { length: 20 }).default("staff"),
  propertyIds: integer("property_ids").array(),
  permissionGroupId: integer("permission_group_id").references(() => permissionGroups.id),
  individualPermissions: jsonb("individual_permissions"),
  isOneTimePassword: boolean("is_one_time_password").default(false),
  isDeleted: boolean("is_deleted").default(false),
  profileImageUrl: varchar("profile_image_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one }) => ({
  permissionGroup: one(permissionGroups, {
    fields: [users.permissionGroupId],
    references: [permissionGroups.id],
  }),
}));

export const permissionGroupsRelations = relations(permissionGroups, ({ many }) => ({
  users: many(users),
}));

// Zod schemas for validation
export const insertSystemSettingsSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateSystemSettingsSchema = insertSystemSettingsSchema.partial();

export const insertPermissionGroupSchema = createInsertSchema(permissionGroups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isDeleted: true,
});

export const updatePermissionGroupSchema = insertPermissionGroupSchema.partial();

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isDeleted: true,
});

export const updateUserSchema = insertUserSchema.partial();

export const createUserSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  isOneTimePassword: z.boolean().optional().default(false),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
  isOneTimePassword: z.boolean().optional().default(false),
});

export const onboardingSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  invitationCode: z.string().min(1, "Invitation code is required"),
});

// Types
export type SystemSettings = typeof systemSettings.$inferSelect;
export type InsertSystemSettings = z.infer<typeof insertSystemSettingsSchema>;
export type UpdateSystemSettings = z.infer<typeof updateSystemSettingsSchema>;

export type PermissionGroup = typeof permissionGroups.$inferSelect;
export type InsertPermissionGroup = z.infer<typeof insertPermissionGroupSchema>;
export type UpdatePermissionGroup = z.infer<typeof updatePermissionGroupSchema>;

export type User = typeof users.$inferSelect;
export type UpsertUser = typeof users.$inferInsert;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
export type CreateUser = z.infer<typeof createUserSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;
export type Onboarding = z.infer<typeof onboardingSchema>;

// ============================================================================
// SECTION 2: PRODUCT TABLES (from shared/models/products.ts)
// ============================================================================

// Categories
export const categories = pgTable("categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  color: varchar("color", { length: 20 }),
  productCount: integer("product_count").default(0),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Variant Types (e.g., "Color", "Size", "Finish")
export const variantTypes = pgTable("variant_types", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 100 }).notNull(),
  inputType: varchar("input_type", { length: 50 }).notNull(), // "color_picker", "image_upload", "measurement"
  measurementUnit: varchar("measurement_unit", { length: 50 }), // e.g., "inches", only if inputType = measurement
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Variant Values (e.g., "Red", "Blue", "12 inch")
export const variantValues = pgTable("variant_values", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  variantTypeId: integer("variant_type_id").notNull().references(() => variantTypes.id),
  name: varchar("name", { length: 100 }).notNull(),
  colorCode: varchar("color_code", { length: 20 }), // e.g., "#FF0000"
  imageUrl: varchar("image_url", { length: 500 }),
  measurementValue: decimal("measurement_value", { precision: 10, scale: 2 }),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Vendors
export const vendors = pgTable("vendors", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  logoUrl: varchar("logo_url", { length: 500 }),
  salesRepName: varchar("sales_rep_name", { length: 255 }),
  salesRepEmail: varchar("sales_rep_email", { length: 255 }),
  accountNumber: varchar("account_number", { length: 100 }),
  phone: varchar("phone", { length: 50 }),
  address: text("address"),
  notes: text("notes"),
  poSettings: jsonb("po_settings").default({}), // stores PO layout preferences
  productCount: integer("product_count").default(0),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Products
export const products = pgTable("products", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  sku: varchar("sku", { length: 100 }).notNull().default(""), // base SKU
  description: text("description"),
  categoryId: integer("category_id").references(() => categories.id),
  vendorId: integer("vendor_id").notNull().references(() => vendors.id),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull(),
  images: jsonb("images").default([]), // array of image URLs
  accessType: varchar("access_type", { length: 50 }).notNull().default("general"), // "general", "property_specific", "unit_specific"
  propertyIds: integer("property_ids").array(), // if property_specific
  unitIds: integer("unit_ids").array(), // if unit_specific
  hasVariants: boolean("has_variants").default(false),
  alternateProductId: integer("alternate_product_id"), // for out-of-stock replacement
  isAlternate: boolean("is_alternate").default(false), // true if this product is only used as an alternate
  isBundle: boolean("is_bundle").default(false),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_products_category").on(table.categoryId),
  index("idx_products_vendor").on(table.vendorId),
  index("idx_products_access_type").on(table.accessType),
]);

// Product Variants (specific combinations like "Red, Large")
export const productVariants = pgTable("product_variants", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  productId: integer("product_id").notNull().references(() => products.id),
  variantCombination: jsonb("variant_combination").notNull(), // e.g., {"color": "red_id", "size": "large_id"}
  sku: varchar("sku", { length: 100 }).notNull().unique(),
  priceAdjustment: decimal("price_adjustment", { precision: 10, scale: 2 }).default("0"),
  imageUrl: varchar("image_url", { length: 500 }),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Bundles
export const bundles = pgTable("bundles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  scopeType: varchar("scope_type", { length: 50 }).notNull().default("all"), // "all", "property_specific", "unit_specific", "exclude_properties", "exclude_units"
  scopeIds: integer("scope_ids").array(), // property or unit IDs based on scope_type
  productIds: integer("product_ids").array().notNull(), // array of product IDs
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Product Requests (from staff)
export const productRequests = pgTable("product_requests", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  requestedByUserId: varchar("requested_by_user_id").notNull().references(() => users.id),
  propertyId: integer("property_id"),
  productName: varchar("product_name", { length: 255 }).notNull(),
  description: text("description"),
  purchaseLink: varchar("purchase_link", { length: 500 }),
  storeName: varchar("store_name", { length: 255 }),
  storeAddress: text("store_address"),
  reason: text("reason"),
  imageUrl: varchar("image_url", { length: 500 }),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // "pending", "approved", "rejected"
  rejectionReason: text("rejection_reason"),
  approvedProductId: integer("approved_product_id").references(() => products.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_product_requests_user").on(table.requestedByUserId),
  index("idx_product_requests_status").on(table.status),
]);

// Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const variantTypesRelations = relations(variantTypes, ({ many }) => ({
  values: many(variantValues),
}));

export const variantValuesRelations = relations(variantValues, ({ one }) => ({
  variantType: one(variantTypes, {
    fields: [variantValues.variantTypeId],
    references: [variantTypes.id],
  }),
}));

export const vendorsRelations = relations(vendors, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  vendor: one(vendors, {
    fields: [products.vendorId],
    references: [vendors.id],
  }),
  alternateProduct: one(products, {
    fields: [products.alternateProductId],
    references: [products.id],
  }),
  variants: many(productVariants),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
}));

export const productRequestsRelations = relations(productRequests, ({ one }) => ({
  requestedBy: one(users, {
    fields: [productRequests.requestedByUserId],
    references: [users.id],
  }),
  approvedProduct: one(products, {
    fields: [productRequests.approvedProductId],
    references: [products.id],
  }),
}));

// Zod schemas for validation
// Note: generatedAlwaysAsIdentity() fields are automatically excluded by drizzle-zod
export const insertCategorySchema = createInsertSchema(categories, {
  name: z.string().min(1, "Name is required"),
}).omit({
  productCount: true,
  isDeleted: true,
  createdAt: true,
  updatedAt: true,
});
export const updateCategorySchema = insertCategorySchema.partial();

export const insertVariantTypeSchema = createInsertSchema(variantTypes, {
  name: z.string().min(1, "Name is required"),
  inputType: z.enum(["color_picker", "image_upload", "measurement"]),
}).omit({
  isDeleted: true,
  createdAt: true,
});
export const updateVariantTypeSchema = insertVariantTypeSchema.partial();

export const insertVariantValueSchema = createInsertSchema(variantValues, {
  name: z.string().min(1, "Name is required"),
}).omit({
  isDeleted: true,
  createdAt: true,
});
export const updateVariantValueSchema = insertVariantValueSchema.partial();

export const insertVendorSchema = createInsertSchema(vendors, {
  name: z.string().min(1, "Name is required"),
}).omit({
  productCount: true,
  isDeleted: true,
  createdAt: true,
  updatedAt: true,
});
export const updateVendorSchema = insertVendorSchema.partial();

export const insertProductSchema = createInsertSchema(products, {
  name: z.string().min(1, "Name is required"),
  accessType: z.enum(["general", "property_specific", "unit_specific"]),
}).omit({
  isDeleted: true,
  createdAt: true,
  updatedAt: true,
});
export const updateProductSchema = insertProductSchema.partial();

export const insertProductVariantSchema = createInsertSchema(productVariants, {
  sku: z.string().min(1, "SKU is required"),
}).omit({
  isDeleted: true,
  createdAt: true,
});
export const updateProductVariantSchema = insertProductVariantSchema.partial();

export const insertBundleSchema = createInsertSchema(bundles, {
  name: z.string().min(1, "Name is required"),
  scopeType: z.enum(["all", "property_specific", "unit_specific", "exclude_properties", "exclude_units"]),
}).omit({
  isDeleted: true,
  createdAt: true,
  updatedAt: true,
});
export const updateBundleSchema = insertBundleSchema.partial();

export const insertProductRequestSchema = createInsertSchema(productRequests, {
  productName: z.string().min(1, "Product name is required"),
}).omit({
  status: true,
  rejectionReason: true,
  approvedProductId: true,
  createdAt: true,
  updatedAt: true,
});
export const updateProductRequestSchema = insertProductRequestSchema.partial();

// Types
export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type UpdateCategory = z.infer<typeof updateCategorySchema>;

export type VariantType = typeof variantTypes.$inferSelect;
export type InsertVariantType = z.infer<typeof insertVariantTypeSchema>;
export type UpdateVariantType = z.infer<typeof updateVariantTypeSchema>;

export type VariantValue = typeof variantValues.$inferSelect;
export type InsertVariantValue = z.infer<typeof insertVariantValueSchema>;
export type UpdateVariantValue = z.infer<typeof updateVariantValueSchema>;

export type Vendor = typeof vendors.$inferSelect;
export type InsertVendor = z.infer<typeof insertVendorSchema>;
export type UpdateVendor = z.infer<typeof updateVendorSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type UpdateProduct = z.infer<typeof updateProductSchema>;

export type ProductVariant = typeof productVariants.$inferSelect;
export type InsertProductVariant = z.infer<typeof insertProductVariantSchema>;
export type UpdateProductVariant = z.infer<typeof updateProductVariantSchema>;

export type Bundle = typeof bundles.$inferSelect;
export type InsertBundle = z.infer<typeof insertBundleSchema>;
export type UpdateBundle = z.infer<typeof updateBundleSchema>;

export type ProductRequest = typeof productRequests.$inferSelect;
export type InsertProductRequest = z.infer<typeof insertProductRequestSchema>;
export type UpdateProductRequest = z.infer<typeof updateProductRequestSchema>;

// Extended types for queries with relations
export type ProductWithRelations = Product & {
  category?: Category | null;
  vendor: Vendor;
  variants?: ProductVariant[];
  alternateProduct?: Product | null;
};

export type BundleWithProducts = Bundle & {
  products: Product[];
};

export type ProductRequestWithUser = ProductRequest & {
  requestedBy: { firstName: string | null; lastName: string | null; email: string | null };
};

// ============================================================================
// SECTION 3: PROPERTY TABLES (from shared/models/properties.ts)
// ============================================================================

// Properties
export const properties = pgTable("properties", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zip_code", { length: 10 }),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  notes: text("notes"),
  unitCount: integer("unit_count").default(0),
  staffCount: integer("staff_count").default(0),
  storageRoomCount: integer("storage_room_count").default(0),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Units within properties
export const units = pgTable("units", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  propertyId: integer("property_id").notNull().references(() => properties.id),
  name: varchar("name", { length: 50 }).notNull(),
  layoutType: varchar("layout_type", { length: 50 }).default("standard"),
  floor: integer("floor"),
  bedrooms: integer("bedrooms"),
  bathrooms: decimal("bathrooms", { precision: 3, scale: 1 }),
  squareFeet: integer("square_feet"),
  notes: text("notes"),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_units_property").on(table.propertyId),
]);

// Product Usage - tracks when products are installed/replaced in units
export const productUsage = pgTable("product_usage", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  propertyId: integer("property_id").notNull().references(() => properties.id),
  unitId: integer("unit_id").references(() => units.id),
  productId: integer("product_id").references(() => products.id),
  productVariantId: integer("product_variant_id").references(() => productVariants.id),
  usageType: varchar("usage_type", { length: 50 }).notNull().default("installed"),
  quantity: integer("quantity").default(1),
  performedByUserId: varchar("performed_by_user_id").references(() => users.id),
  orderId: integer("order_id"),
  notes: text("notes"),
  usageDate: timestamp("usage_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_product_usage_property").on(table.propertyId),
  index("idx_product_usage_unit").on(table.unitId),
  index("idx_product_usage_product").on(table.productId),
]);

// Relations
export const propertiesRelations = relations(properties, ({ many }) => ({
  units: many(units),
  productUsage: many(productUsage),
}));

export const unitsRelations = relations(units, ({ one, many }) => ({
  property: one(properties, {
    fields: [units.propertyId],
    references: [properties.id],
  }),
  productUsage: many(productUsage),
}));

export const productUsageRelations = relations(productUsage, ({ one }) => ({
  property: one(properties, {
    fields: [productUsage.propertyId],
    references: [properties.id],
  }),
  unit: one(units, {
    fields: [productUsage.unitId],
    references: [units.id],
  }),
  product: one(products, {
    fields: [productUsage.productId],
    references: [products.id],
  }),
  productVariant: one(productVariants, {
    fields: [productUsage.productVariantId],
    references: [productVariants.id],
  }),
  performedBy: one(users, {
    fields: [productUsage.performedByUserId],
    references: [users.id],
  }),
}));

// Zod schemas
export const insertPropertySchema = z.object({
  name: z.string().min(1, "Property name is required"),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().length(2).optional(),
  zipCode: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  notes: z.string().optional(),
});

export const updatePropertySchema = insertPropertySchema.partial();

export const insertUnitSchema = z.object({
  propertyId: z.number(),
  name: z.string().min(1, "Unit name is required"),
  layoutType: z.string().optional().default("Standard"),
  floor: z.number().optional(),
  bedrooms: z.number().optional(),
  bathrooms: z.string().optional(),
  squareFeet: z.number().optional(),
  notes: z.string().optional(),
});

export const updateUnitSchema = insertUnitSchema.partial();

export const insertProductUsageSchema = z.object({
  propertyId: z.number(),
  unitId: z.number().optional(),
  productId: z.number().optional(),
  productVariantId: z.number().optional(),
  usageType: z.string().default("installed"),
  quantity: z.number().default(1),
  performedByUserId: z.string().optional(),
  orderId: z.number().optional(),
  notes: z.string().optional(),
  usageDate: z.date().optional(),
});

// Types
export type Property = typeof properties.$inferSelect;
export type InsertProperty = z.infer<typeof insertPropertySchema>;
export type UpdateProperty = z.infer<typeof updatePropertySchema>;

export type Unit = typeof units.$inferSelect;
export type InsertUnit = z.infer<typeof insertUnitSchema>;
export type UpdateUnit = z.infer<typeof updateUnitSchema>;

export type ProductUsage = typeof productUsage.$inferSelect;
export type InsertProductUsage = z.infer<typeof insertProductUsageSchema>;

// Extended types with relations
export type PropertyWithRelations = Property & {
  units?: Unit[];
  staffCount?: number;
};

export type UnitWithProperty = Unit & {
  property?: Property;
};

export type ProductUsageWithRelations = ProductUsage & {
  property?: Property;
  unit?: Unit;
  product?: {
    id: number;
    name: string;
    sku: string;
  };
  productVariant?: {
    id: number;
    sku: string;
  };
  performedBy?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
  };
};

// US States dropdown options
export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
] as const;

// Layout types for units
export const LAYOUT_TYPES = [
  "Standard",
  "Corner Unit",
  "Penthouse",
  "Studio",
  "Loft",
  "Townhouse",
  "Garden",
  "Efficiency",
] as const;

// Usage types
export const USAGE_TYPES = [
  "Installed",
  "Replaced",
  "Repaired",
  "Removed",
  "Returned",
] as const;

// ============================================================================
// SECTION 4: ORDER TABLES (from shared/models/orders.ts)
// ============================================================================

export const ORDER_STATUSES = [
  "draft",
  "pending",
  "approved", 
  "rejected",
  "processing",
  "shipped",
  "partial_received",
  "received",
  "completed",
  "cancelled"
] as const;

export type OrderStatus = typeof ORDER_STATUSES[number];

export const PURCHASE_TYPES = ["one-time", "restock", "inventory"] as const;
export type PurchaseType = typeof PURCHASE_TYPES[number];

export const PO_STATUSES = ["draft", "sent", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type POStatus = typeof PO_STATUSES[number];

export const orders = pgTable("orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderNumber: varchar("order_number", { length: 50 }).notNull().unique(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => users.id),
  propertyId: integer("property_id").notNull().references(() => properties.id),
  status: varchar("status", { length: 50 }).notNull().default("draft"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  notes: text("notes"),
  approvedBy: varchar("approved_by", { length: 255 }).references(() => users.id),
  approvedAt: timestamp("approved_at"),
  rejectedReason: text("rejected_reason"),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_orders_user").on(table.userId),
  index("idx_orders_property").on(table.propertyId),
  index("idx_orders_status").on(table.status),
]);

export const orderItems = pgTable("order_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  productId: integer("product_id").notNull().references(() => products.id),
  productVariantId: integer("product_variant_id").references(() => productVariants.id),
  vendorId: integer("vendor_id").notNull().references(() => vendors.id),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  purchaseType: varchar("purchase_type", { length: 50 }).notNull().default("one-time"),
  unitId: integer("unit_id").references(() => units.id),
  notes: text("notes"),
  receivedQuantity: integer("received_quantity").default(0),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_order_items_order").on(table.orderId),
  index("idx_order_items_product").on(table.productId),
  index("idx_order_items_vendor").on(table.vendorId),
]);

export const purchaseOrders = pgTable("purchase_orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  poNumber: varchar("po_number", { length: 50 }).notNull().unique(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  vendorId: integer("vendor_id").notNull().references(() => vendors.id),
  status: varchar("status", { length: 50 }).notNull().default("draft"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  shippingAddress: text("shipping_address"),
  vendorNotes: text("vendor_notes"),
  ccEmails: text("cc_emails"),
  bccEmails: text("bcc_emails"),
  trackingNumber: varchar("tracking_number", { length: 255 }),
  carrier: varchar("carrier", { length: 100 }),
  sentAt: timestamp("sent_at"),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_purchase_orders_order").on(table.orderId),
  index("idx_purchase_orders_vendor").on(table.vendorId),
  index("idx_purchase_orders_status").on(table.status),
]);

export const cartItems = pgTable("cart_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => users.id),
  productId: integer("product_id").notNull().references(() => products.id),
  productVariantId: integer("product_variant_id").references(() => productVariants.id),
  quantity: integer("quantity").notNull().default(1),
  purchaseType: varchar("purchase_type", { length: 50 }).notNull().default("one-time"),
  propertyId: integer("property_id").references(() => properties.id),
  unitId: integer("unit_id").references(() => units.id),
  notes: text("notes"),
  isDeleted: boolean("is_deleted").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_cart_items_user").on(table.userId),
]);

// Order Relations
export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  property: one(properties, {
    fields: [orders.propertyId],
    references: [properties.id],
  }),
  approver: one(users, {
    fields: [orders.approvedBy],
    references: [users.id],
    relationName: "approver",
  }),
  items: many(orderItems),
  purchaseOrders: many(purchaseOrders),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  productVariant: one(productVariants, {
    fields: [orderItems.productVariantId],
    references: [productVariants.id],
  }),
  vendor: one(vendors, {
    fields: [orderItems.vendorId],
    references: [vendors.id],
  }),
  unit: one(units, {
    fields: [orderItems.unitId],
    references: [units.id],
  }),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one }) => ({
  order: one(orders, {
    fields: [purchaseOrders.orderId],
    references: [orders.id],
  }),
  vendor: one(vendors, {
    fields: [purchaseOrders.vendorId],
    references: [vendors.id],
  }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  user: one(users, {
    fields: [cartItems.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [cartItems.productId],
    references: [products.id],
  }),
  productVariant: one(productVariants, {
    fields: [cartItems.productVariantId],
    references: [productVariants.id],
  }),
  property: one(properties, {
    fields: [cartItems.propertyId],
    references: [properties.id],
  }),
  unit: one(units, {
    fields: [cartItems.unitId],
    references: [units.id],
  }),
}));

// Order Zod Schemas
export const insertOrderSchema = z.object({
  orderNumber: z.string().min(1),
  userId: z.string().min(1),
  propertyId: z.number(),
  status: z.enum(ORDER_STATUSES).default("draft"),
  totalAmount: z.string().optional(),
  notes: z.string().optional(),
  approvedBy: z.string().optional(),
  approvedAt: z.date().optional(),
  rejectedReason: z.string().optional(),
});

export const insertOrderItemSchema = z.object({
  orderId: z.number(),
  productId: z.number(),
  productVariantId: z.number().optional(),
  vendorId: z.number(),
  quantity: z.number().min(1).default(1),
  unitPrice: z.string(),
  purchaseType: z.enum(PURCHASE_TYPES).default("one-time"),
  unitId: z.number().optional(),
  notes: z.string().optional(),
  receivedQuantity: z.number().optional(),
});

export const insertPurchaseOrderSchema = z.object({
  poNumber: z.string().min(1),
  orderId: z.number(),
  vendorId: z.number(),
  status: z.enum(PO_STATUSES).default("draft"),
  totalAmount: z.string().optional(),
  shippingAddress: z.string().optional(),
  vendorNotes: z.string().optional(),
  ccEmails: z.string().optional(),
  bccEmails: z.string().optional(),
  trackingNumber: z.string().optional(),
  carrier: z.string().optional(),
  sentAt: z.date().optional(),
});

export const insertCartItemSchema = z.object({
  userId: z.string().min(1),
  productId: z.number(),
  productVariantId: z.number().optional(),
  quantity: z.number().min(1).default(1),
  purchaseType: z.enum(PURCHASE_TYPES).default("one-time"),
  propertyId: z.number().optional(),
  unitId: z.number().optional(),
  notes: z.string().optional(),
});

// Order Types
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItems.$inferSelect;

export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;

export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type CartItem = typeof cartItems.$inferSelect;

// Extended Order Types
export interface OrderWithRelations extends Order {
  user?: { firstName: string | null; lastName: string | null; email: string };
  property?: { name: string };
  approver?: { firstName: string | null; lastName: string | null } | null;
  items?: OrderItemWithRelations[];
  purchaseOrders?: PurchaseOrderWithRelations[];
}

export interface OrderItemWithRelations extends OrderItem {
  product?: { id: number; name: string; sku: string; images: unknown };
  productVariant?: { id: number; sku: string; variantCombination: unknown } | null;
  vendor?: { id: number; name: string };
  unit?: { id: number; name: string } | null;
}

export interface PurchaseOrderWithRelations extends PurchaseOrder {
  order?: Order;
  vendor?: { id: number; name: string; salesRepEmail: string | null };
}

export interface CartItemWithRelations extends CartItem {
  product?: { id: number; name: string; sku: string; basePrice: string; images: unknown; vendorId: number };
  productVariant?: { id: number; sku: string; priceAdjustment: string | null; variantCombination: unknown } | null;
  property?: { id: number; name: string } | null;
  unit?: { id: number; name: string } | null;
}

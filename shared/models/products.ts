import { sql, relations } from "drizzle-orm";
import { boolean, decimal, index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";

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

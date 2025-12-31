import { relations } from "drizzle-orm";
import { boolean, decimal, index, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";
import { products, productVariants } from "./products";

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

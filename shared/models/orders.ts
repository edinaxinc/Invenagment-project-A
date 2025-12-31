import { relations } from "drizzle-orm";
import { boolean, decimal, index, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { z } from "zod";
import { users } from "./auth";
import { products, productVariants, vendors } from "./products";
import { properties, units } from "./properties";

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

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItems.$inferSelect;

export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;

export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type CartItem = typeof cartItems.$inferSelect;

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

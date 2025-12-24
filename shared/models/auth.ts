import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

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

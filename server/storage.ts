import { eq, and, sql, isNull, or, not, arrayContains } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  systemSettings,
  permissionGroups,
  type User,
  type SystemSettings,
  type PermissionGroup,
  type InsertPermissionGroup,
  type UpdatePermissionGroup,
  type CreateUser,
  type UpdateUser,
} from "@shared/models/auth";
import crypto from "crypto";

function generateInvitationCode(): string {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import("bcryptjs");
  return bcrypt.hash(password, 10);
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const bcrypt = await import("bcryptjs");
  return bcrypt.compare(password, hash);
}

export interface IStorage {
  // System Settings
  getSystemSettings(): Promise<SystemSettings | undefined>;
  initializeSystem(adminId: string): Promise<SystemSettings>;
  updateSystemSettings(data: Partial<SystemSettings>): Promise<SystemSettings>;
  regenerateInvitationCode(): Promise<string>;
  validateInvitationCode(code: string): Promise<boolean>;

  // Users
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getAdminCount(): Promise<number>;
  getAllUsers(): Promise<User[]>;
  getAssignedUsers(): Promise<User[]>;
  getUnassignedUsers(): Promise<User[]>;
  createUser(data: CreateUser): Promise<User>;
  updateUser(id: string, data: Partial<UpdateUser>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  resetUserPassword(id: string, password: string, isOneTimePassword: boolean): Promise<void>;
  assignPropertiesToUser(id: string, propertyIds: number[]): Promise<User>;
  verifyUserPassword(email: string, password: string): Promise<User | null>;
  completeUserOnboarding(
    replitUserId: string,
    firstName: string,
    lastName: string,
    password: string
  ): Promise<User>;

  // Permission Groups
  getPermissionGroups(): Promise<PermissionGroup[]>;
  getPermissionGroupById(id: number): Promise<PermissionGroup | undefined>;
  createPermissionGroup(data: InsertPermissionGroup): Promise<PermissionGroup>;
  updatePermissionGroup(id: number, data: UpdatePermissionGroup): Promise<PermissionGroup>;
  deletePermissionGroup(id: number): Promise<void>;
  getPermissionGroupUsersCount(id: number): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // System Settings
  async getSystemSettings(): Promise<SystemSettings | undefined> {
    const [settings] = await db.select().from(systemSettings).limit(1);
    return settings;
  }

  async initializeSystem(adminId: string): Promise<SystemSettings> {
    const invitationCode = generateInvitationCode();
    
    const [settings] = await db
      .insert(systemSettings)
      .values({
        id: 1,
        invitationCode,
        systemInitialized: true,
        companyName: "",
        companyEmail: "",
      })
      .onConflictDoUpdate({
        target: systemSettings.id,
        set: {
          systemInitialized: true,
          invitationCode,
          updatedAt: new Date(),
        },
      })
      .returning();

    // Update the user to be admin
    await db
      .update(users)
      .set({ role: "admin", updatedAt: new Date() })
      .where(eq(users.id, adminId));

    return settings;
  }

  async updateSystemSettings(data: Partial<SystemSettings>): Promise<SystemSettings> {
    const [settings] = await db
      .update(systemSettings)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(systemSettings.id, 1))
      .returning();
    return settings;
  }

  async regenerateInvitationCode(): Promise<string> {
    const newCode = generateInvitationCode();
    await db
      .update(systemSettings)
      .set({ invitationCode: newCode, updatedAt: new Date() })
      .where(eq(systemSettings.id, 1));
    return newCode;
  }

  async validateInvitationCode(code: string): Promise<boolean> {
    const settings = await this.getSystemSettings();
    return settings?.invitationCode === code;
  }

  // Users
  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.id, id), eq(users.isDeleted, false)));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.isDeleted, false)));
    return user;
  }

  async getAdminCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(and(eq(users.role, "admin"), eq(users.isDeleted, false)));
    return result[0]?.count ?? 0;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).where(eq(users.isDeleted, false));
  }

  async getAssignedUsers(): Promise<User[]> {
    return db
      .select()
      .from(users)
      .where(
        and(
          eq(users.isDeleted, false),
          not(isNull(users.propertyIds)),
          sql`array_length(${users.propertyIds}, 1) > 0`
        )
      );
  }

  async getUnassignedUsers(): Promise<User[]> {
    return db
      .select()
      .from(users)
      .where(
        and(
          eq(users.isDeleted, false),
          or(
            isNull(users.propertyIds),
            sql`array_length(${users.propertyIds}, 1) IS NULL`,
            sql`array_length(${users.propertyIds}, 1) = 0`
          )
        )
      );
  }

  async createUser(data: CreateUser): Promise<User> {
    const hashedPassword = await hashPassword(data.password);
    const [user] = await db
      .insert(users)
      .values({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: hashedPassword,
        role: "staff",
        isOneTimePassword: data.isOneTimePassword ?? false,
      })
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<UpdateUser>): Promise<User> {
    const updateData: any = { ...data, updatedAt: new Date() };
    
    if (data.password) {
      updateData.password = await hashPassword(data.password);
    }

    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    await db
      .update(users)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async resetUserPassword(
    id: string,
    password: string,
    isOneTimePassword: boolean
  ): Promise<void> {
    const hashedPassword = await hashPassword(password);
    await db
      .update(users)
      .set({
        password: hashedPassword,
        isOneTimePassword,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
  }

  async assignPropertiesToUser(id: string, propertyIds: number[]): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ propertyIds, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async verifyUserPassword(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user || !user.password) return null;
    
    const isValid = await verifyPassword(password, user.password);
    return isValid ? user : null;
  }

  async completeUserOnboarding(
    replitUserId: string,
    firstName: string,
    lastName: string,
    password: string
  ): Promise<User> {
    const hashedPassword = await hashPassword(password);
    const [user] = await db
      .update(users)
      .set({
        firstName,
        lastName,
        password: hashedPassword,
        role: "staff",
        updatedAt: new Date(),
      })
      .where(eq(users.id, replitUserId))
      .returning();
    return user;
  }

  // Permission Groups
  async getPermissionGroups(): Promise<PermissionGroup[]> {
    return db
      .select()
      .from(permissionGroups)
      .where(eq(permissionGroups.isDeleted, false));
  }

  async getPermissionGroupById(id: number): Promise<PermissionGroup | undefined> {
    const [group] = await db
      .select()
      .from(permissionGroups)
      .where(and(eq(permissionGroups.id, id), eq(permissionGroups.isDeleted, false)));
    return group;
  }

  async createPermissionGroup(data: InsertPermissionGroup): Promise<PermissionGroup> {
    const [group] = await db
      .insert(permissionGroups)
      .values(data)
      .returning();
    return group;
  }

  async updatePermissionGroup(
    id: number,
    data: UpdatePermissionGroup
  ): Promise<PermissionGroup> {
    const [group] = await db
      .update(permissionGroups)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(permissionGroups.id, id))
      .returning();
    return group;
  }

  async deletePermissionGroup(id: number): Promise<void> {
    await db
      .update(permissionGroups)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(permissionGroups.id, id));
  }

  async getPermissionGroupUsersCount(id: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(
        and(eq(users.permissionGroupId, id), eq(users.isDeleted, false))
      );
    return result[0]?.count ?? 0;
  }
}

export const storage = new DatabaseStorage();

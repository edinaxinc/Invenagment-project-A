import { users, type User, type UpsertUser } from "@shared/models/auth";
import { db } from "../../db";
import { eq, and, isNull, or } from "drizzle-orm";

// Interface for auth storage operations
// (IMPORTANT) These user operations are mandatory for Replit Auth.
export interface IAuthStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
}

class AuthStorage implements IAuthStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const userId = userData.id as string;
    
    // Check if user with this Replit ID already exists
    const [existingById] = await db.select().from(users).where(eq(users.id, userId));
    
    if (existingById) {
      // User exists with Replit ID - update only non-undefined fields to preserve data
      const updateData: Record<string, any> = { updatedAt: new Date() };
      if (userData.email !== undefined) updateData.email = userData.email;
      if (userData.firstName !== undefined) updateData.firstName = userData.firstName;
      if (userData.lastName !== undefined) updateData.lastName = userData.lastName;
      if (userData.profileImageUrl !== undefined) updateData.profileImageUrl = userData.profileImageUrl;

      const [user] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId))
        .returning();
      return user;
    }

    // Check if admin pre-created a user with this email (has email and password set)
    if (userData.email) {
      const [preCreatedUser] = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.email, userData.email),
            eq(users.isDeleted, false)
          )
        );

      if (preCreatedUser && preCreatedUser.password) {
        // Admin pre-created this user - update their ID to the Replit ID and preserve their data
        const [user] = await db
          .update(users)
          .set({
            id: userData.id,
            profileImageUrl: userData.profileImageUrl ?? preCreatedUser.profileImageUrl,
            updatedAt: new Date(),
          })
          .where(eq(users.email, userData.email))
          .returning();
        return user;
      }
    }

    // New user - create record
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }
}

export const authStorage = new AuthStorage();

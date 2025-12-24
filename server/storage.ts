// Storage interface for application-specific data
// Auth storage is handled separately in replit_integrations/auth/storage.ts

export interface IStorage {
  // Application-specific storage methods will be added in future prompts
  // For example: products, orders, inventory, properties, etc.
}

export class DatabaseStorage implements IStorage {
  // Application-specific storage implementations will be added in future prompts
}

export const storage = new DatabaseStorage();

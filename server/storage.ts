import { eq, and, sql, isNull, or, not, like, desc, asc, inArray } from "drizzle-orm";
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
import {
  categories,
  variantTypes,
  variantValues,
  vendors,
  products,
  productVariants,
  bundles,
  productRequests,
  type Category,
  type InsertCategory,
  type UpdateCategory,
  type VariantType,
  type InsertVariantType,
  type UpdateVariantType,
  type VariantValue,
  type InsertVariantValue,
  type UpdateVariantValue,
  type Vendor,
  type InsertVendor,
  type UpdateVendor,
  type Product,
  type InsertProduct,
  type UpdateProduct,
  type ProductVariant,
  type InsertProductVariant,
  type UpdateProductVariant,
  type Bundle,
  type InsertBundle,
  type UpdateBundle,
  type ProductRequest,
  type InsertProductRequest,
  type ProductWithRelations,
  type ProductRequestWithUser,
} from "@shared/models/products";
import {
  properties,
  units,
  productUsage,
  type Property,
  type InsertProperty,
  type UpdateProperty,
  type Unit,
  type InsertUnit,
  type UpdateUnit,
  type ProductUsage,
  type InsertProductUsage,
  type PropertyWithRelations,
  type ProductUsageWithRelations,
} from "@shared/models/properties";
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

  // Categories
  getCategories(search?: string): Promise<Category[]>;
  getCategoryById(id: number): Promise<Category | undefined>;
  createCategory(data: InsertCategory): Promise<Category>;
  updateCategory(id: number, data: UpdateCategory): Promise<Category>;
  deleteCategory(id: number): Promise<void>;
  deleteCategoriesBulk(ids: number[]): Promise<void>;

  // Variant Types
  getVariantTypes(): Promise<VariantType[]>;
  getVariantTypeById(id: number): Promise<VariantType | undefined>;
  createVariantType(data: InsertVariantType): Promise<VariantType>;
  updateVariantType(id: number, data: UpdateVariantType): Promise<VariantType>;
  deleteVariantType(id: number): Promise<void>;

  // Variant Values
  getVariantValuesByTypeId(typeId: number): Promise<VariantValue[]>;
  getVariantValueById(id: number): Promise<VariantValue | undefined>;
  createVariantValue(data: InsertVariantValue): Promise<VariantValue>;
  updateVariantValue(id: number, data: UpdateVariantValue): Promise<VariantValue>;
  deleteVariantValue(id: number): Promise<void>;

  // Vendors
  getVendors(search?: string): Promise<Vendor[]>;
  getVendorById(id: number): Promise<Vendor | undefined>;
  createVendor(data: InsertVendor): Promise<Vendor>;
  updateVendor(id: number, data: UpdateVendor): Promise<Vendor>;
  deleteVendor(id: number): Promise<void>;

  // Products
  getProducts(filters?: ProductFilters): Promise<ProductWithRelations[]>;
  getProductById(id: number): Promise<ProductWithRelations | undefined>;
  createProduct(data: InsertProduct): Promise<Product>;
  updateProduct(id: number, data: UpdateProduct): Promise<Product>;
  deleteProduct(id: number): Promise<void>;

  // Product Variants
  getProductVariants(productId: number): Promise<ProductVariant[]>;
  getProductVariantById(id: number): Promise<ProductVariant | undefined>;
  getProductVariantBySku(sku: string): Promise<ProductVariant | undefined>;
  createProductVariant(data: InsertProductVariant): Promise<ProductVariant>;
  updateProductVariant(id: number, data: UpdateProductVariant): Promise<ProductVariant>;
  deleteProductVariant(id: number): Promise<void>;
  createProductVariantsBulk(variants: InsertProductVariant[]): Promise<ProductVariant[]>;

  // Bundles
  getBundles(search?: string): Promise<Bundle[]>;
  getBundleById(id: number): Promise<Bundle | undefined>;
  createBundle(data: InsertBundle): Promise<Bundle>;
  updateBundle(id: number, data: UpdateBundle): Promise<Bundle>;
  deleteBundle(id: number): Promise<void>;

  // Product Requests
  getProductRequests(filters?: { status?: string; propertyId?: number; userId?: string }): Promise<ProductRequestWithUser[]>;
  getProductRequestById(id: number): Promise<ProductRequestWithUser | undefined>;
  createProductRequest(data: InsertProductRequest): Promise<ProductRequest>;
  approveProductRequest(id: number, productId: number): Promise<ProductRequest>;
  rejectProductRequest(id: number, reason?: string): Promise<ProductRequest>;
  getUserProductRequests(userId: string): Promise<ProductRequest[]>;

  // Properties
  getProperties(userPropertyIds?: number[]): Promise<PropertyWithRelations[]>;
  getPropertyById(id: number): Promise<PropertyWithRelations | undefined>;
  createProperty(data: InsertProperty): Promise<Property>;
  updateProperty(id: number, data: UpdateProperty): Promise<Property>;
  deleteProperty(id: number): Promise<void>;
  getPropertyStats(id: number): Promise<{ unitCount: number; staffCount: number; inventoryCount: number }>;

  // Units
  getUnits(propertyId: number, search?: string): Promise<Unit[]>;
  getUnitById(id: number): Promise<Unit | undefined>;
  createUnit(data: InsertUnit): Promise<Unit>;
  updateUnit(id: number, data: UpdateUnit): Promise<Unit>;
  deleteUnit(id: number): Promise<void>;

  // Product Usage
  getProductUsage(filters: { propertyId?: number; unitId?: number; dateFrom?: Date; dateTo?: Date; usageType?: string }): Promise<ProductUsageWithRelations[]>;
  createProductUsage(data: InsertProductUsage): Promise<ProductUsage>;

  // Staff by Property
  getStaffByPropertyId(propertyId: number): Promise<User[]>;
}

export interface ProductFilters {
  search?: string;
  categoryId?: number;
  vendorId?: number;
  accessType?: string;
  propertyIds?: number[];
  hasVariants?: boolean;
  isBundle?: boolean;
  includeAlternates?: boolean; // if false/undefined, exclude products marked as alternate-only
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

  // Categories
  async getCategories(search?: string): Promise<Category[]> {
    const conditions = [eq(categories.isDeleted, false)];
    if (search) {
      conditions.push(like(categories.name, `%${search}%`));
    }
    return db.select().from(categories).where(and(...conditions)).orderBy(asc(categories.name));
  }

  async getCategoryById(id: number): Promise<Category | undefined> {
    const [category] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, id), eq(categories.isDeleted, false)));
    return category;
  }

  async createCategory(data: InsertCategory): Promise<Category> {
    const [category] = await db.insert(categories).values(data).returning();
    return category;
  }

  async updateCategory(id: number, data: UpdateCategory): Promise<Category> {
    const [category] = await db
      .update(categories)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(categories.id, id))
      .returning();
    return category;
  }

  async deleteCategory(id: number): Promise<void> {
    await db
      .update(categories)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(categories.id, id));
    // Remove category from products
    await db
      .update(products)
      .set({ categoryId: null, updatedAt: new Date() })
      .where(eq(products.categoryId, id));
  }

  async deleteCategoriesBulk(ids: number[]): Promise<void> {
    await db
      .update(categories)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(inArray(categories.id, ids));
    await db
      .update(products)
      .set({ categoryId: null, updatedAt: new Date() })
      .where(inArray(products.categoryId, ids));
  }

  // Variant Types
  async getVariantTypes(): Promise<VariantType[]> {
    return db
      .select()
      .from(variantTypes)
      .where(eq(variantTypes.isDeleted, false))
      .orderBy(asc(variantTypes.name));
  }

  async getVariantTypeById(id: number): Promise<VariantType | undefined> {
    const [type] = await db
      .select()
      .from(variantTypes)
      .where(and(eq(variantTypes.id, id), eq(variantTypes.isDeleted, false)));
    return type;
  }

  async createVariantType(data: InsertVariantType): Promise<VariantType> {
    const [type] = await db.insert(variantTypes).values(data).returning();
    return type;
  }

  async updateVariantType(id: number, data: UpdateVariantType): Promise<VariantType> {
    const [type] = await db
      .update(variantTypes)
      .set(data)
      .where(eq(variantTypes.id, id))
      .returning();
    return type;
  }

  async deleteVariantType(id: number): Promise<void> {
    await db
      .update(variantTypes)
      .set({ isDeleted: true })
      .where(eq(variantTypes.id, id));
    // Also soft-delete associated values
    await db
      .update(variantValues)
      .set({ isDeleted: true })
      .where(eq(variantValues.variantTypeId, id));
  }

  // Variant Values
  async getVariantValuesByTypeId(typeId: number): Promise<VariantValue[]> {
    return db
      .select()
      .from(variantValues)
      .where(and(eq(variantValues.variantTypeId, typeId), eq(variantValues.isDeleted, false)))
      .orderBy(asc(variantValues.name));
  }

  async getVariantValueById(id: number): Promise<VariantValue | undefined> {
    const [value] = await db
      .select()
      .from(variantValues)
      .where(and(eq(variantValues.id, id), eq(variantValues.isDeleted, false)));
    return value;
  }

  async createVariantValue(data: InsertVariantValue): Promise<VariantValue> {
    const [value] = await db.insert(variantValues).values(data).returning();
    return value;
  }

  async updateVariantValue(id: number, data: UpdateVariantValue): Promise<VariantValue> {
    const [value] = await db
      .update(variantValues)
      .set(data)
      .where(eq(variantValues.id, id))
      .returning();
    return value;
  }

  async deleteVariantValue(id: number): Promise<void> {
    await db
      .update(variantValues)
      .set({ isDeleted: true })
      .where(eq(variantValues.id, id));
  }

  // Vendors
  async getVendors(search?: string): Promise<Vendor[]> {
    const conditions = [eq(vendors.isDeleted, false)];
    if (search) {
      conditions.push(like(vendors.name, `%${search}%`));
    }
    return db.select().from(vendors).where(and(...conditions)).orderBy(asc(vendors.name));
  }

  async getVendorById(id: number): Promise<Vendor | undefined> {
    const [vendor] = await db
      .select()
      .from(vendors)
      .where(and(eq(vendors.id, id), eq(vendors.isDeleted, false)));
    return vendor;
  }

  async createVendor(data: InsertVendor): Promise<Vendor> {
    const [vendor] = await db.insert(vendors).values(data).returning();
    return vendor;
  }

  async updateVendor(id: number, data: UpdateVendor): Promise<Vendor> {
    const [vendor] = await db
      .update(vendors)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(vendors.id, id))
      .returning();
    return vendor;
  }

  async deleteVendor(id: number): Promise<void> {
    await db
      .update(vendors)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(vendors.id, id));
  }

  // Products
  async getProducts(filters?: ProductFilters): Promise<ProductWithRelations[]> {
    const conditions = [eq(products.isDeleted, false)];

    // By default, exclude alternate-only products unless explicitly requested
    if (!filters?.includeAlternates) {
      conditions.push(eq(products.isAlternate, false));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(products.name, `%${filters.search}%`),
          like(products.description, `%${filters.search}%`)
        )!
      );
    }
    if (filters?.categoryId) {
      conditions.push(eq(products.categoryId, filters.categoryId));
    }
    if (filters?.vendorId) {
      conditions.push(eq(products.vendorId, filters.vendorId));
    }
    if (filters?.accessType) {
      conditions.push(eq(products.accessType, filters.accessType));
    }
    if (filters?.hasVariants !== undefined) {
      conditions.push(eq(products.hasVariants, filters.hasVariants));
    }
    if (filters?.isBundle !== undefined) {
      conditions.push(eq(products.isBundle, filters.isBundle));
    }

    const productList = await db
      .select()
      .from(products)
      .where(and(...conditions))
      .orderBy(desc(products.createdAt));

    // Fetch related data
    const result: ProductWithRelations[] = [];
    for (const product of productList) {
      const [category] = product.categoryId
        ? await db.select().from(categories).where(eq(categories.id, product.categoryId))
        : [null];
      const [vendor] = await db.select().from(vendors).where(eq(vendors.id, product.vendorId));
      const variants = await db
        .select()
        .from(productVariants)
        .where(and(eq(productVariants.productId, product.id), eq(productVariants.isDeleted, false)));

      let alternateProduct = null;
      if (product.alternateProductId) {
        const [alt] = await db.select().from(products).where(eq(products.id, product.alternateProductId));
        alternateProduct = alt || null;
      }

      result.push({
        ...product,
        category: category || null,
        vendor,
        variants,
        alternateProduct,
      });
    }

    return result;
  }

  async getProductById(id: number): Promise<ProductWithRelations | undefined> {
    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, id), eq(products.isDeleted, false)));

    if (!product) return undefined;

    const [category] = product.categoryId
      ? await db.select().from(categories).where(eq(categories.id, product.categoryId))
      : [null];
    const [vendor] = await db.select().from(vendors).where(eq(vendors.id, product.vendorId));
    const variants = await db
      .select()
      .from(productVariants)
      .where(and(eq(productVariants.productId, id), eq(productVariants.isDeleted, false)));

    let alternateProduct = null;
    if (product.alternateProductId) {
      const [alt] = await db.select().from(products).where(eq(products.id, product.alternateProductId));
      alternateProduct = alt || null;
    }

    return {
      ...product,
      category: category || null,
      vendor,
      variants,
      alternateProduct,
    };
  }

  async createProduct(data: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(data).returning();
    // Update vendor product count
    await db
      .update(vendors)
      .set({ productCount: sql`${vendors.productCount} + 1` })
      .where(eq(vendors.id, product.vendorId));
    // Update category product count if applicable
    if (product.categoryId) {
      await db
        .update(categories)
        .set({ productCount: sql`${categories.productCount} + 1` })
        .where(eq(categories.id, product.categoryId));
    }
    return product;
  }

  async updateProduct(id: number, data: UpdateProduct): Promise<Product> {
    const [existing] = await db.select().from(products).where(eq(products.id, id));
    const [product] = await db
      .update(products)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();

    // Update counts if category or vendor changed
    if (data.categoryId !== undefined && existing.categoryId !== data.categoryId) {
      if (existing.categoryId) {
        await db
          .update(categories)
          .set({ productCount: sql`GREATEST(0, ${categories.productCount} - 1)` })
          .where(eq(categories.id, existing.categoryId));
      }
      if (data.categoryId) {
        await db
          .update(categories)
          .set({ productCount: sql`${categories.productCount} + 1` })
          .where(eq(categories.id, data.categoryId));
      }
    }

    return product;
  }

  async deleteProduct(id: number): Promise<void> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    if (product) {
      await db
        .update(products)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(eq(products.id, id));
      // Update counts
      await db
        .update(vendors)
        .set({ productCount: sql`GREATEST(0, ${vendors.productCount} - 1)` })
        .where(eq(vendors.id, product.vendorId));
      if (product.categoryId) {
        await db
          .update(categories)
          .set({ productCount: sql`GREATEST(0, ${categories.productCount} - 1)` })
          .where(eq(categories.id, product.categoryId));
      }
    }
  }

  // Product Variants
  async getProductVariants(productId: number): Promise<ProductVariant[]> {
    return db
      .select()
      .from(productVariants)
      .where(and(eq(productVariants.productId, productId), eq(productVariants.isDeleted, false)));
  }

  async getProductVariantById(id: number): Promise<ProductVariant | undefined> {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(and(eq(productVariants.id, id), eq(productVariants.isDeleted, false)));
    return variant;
  }

  async getProductVariantBySku(sku: string): Promise<ProductVariant | undefined> {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(and(eq(productVariants.sku, sku), eq(productVariants.isDeleted, false)));
    return variant;
  }

  async createProductVariant(data: InsertProductVariant): Promise<ProductVariant> {
    const [variant] = await db.insert(productVariants).values(data).returning();
    return variant;
  }

  async updateProductVariant(id: number, data: UpdateProductVariant): Promise<ProductVariant> {
    const [variant] = await db
      .update(productVariants)
      .set(data)
      .where(eq(productVariants.id, id))
      .returning();
    return variant;
  }

  async deleteProductVariant(id: number): Promise<void> {
    await db
      .update(productVariants)
      .set({ isDeleted: true })
      .where(eq(productVariants.id, id));
  }

  async createProductVariantsBulk(variants: InsertProductVariant[]): Promise<ProductVariant[]> {
    if (variants.length === 0) return [];
    return db.insert(productVariants).values(variants).returning();
  }

  // Bundles
  async getBundles(search?: string): Promise<Bundle[]> {
    const conditions = [eq(bundles.isDeleted, false)];
    if (search) {
      conditions.push(like(bundles.name, `%${search}%`));
    }
    return db.select().from(bundles).where(and(...conditions)).orderBy(desc(bundles.createdAt));
  }

  async getBundleById(id: number): Promise<Bundle | undefined> {
    const [bundle] = await db
      .select()
      .from(bundles)
      .where(and(eq(bundles.id, id), eq(bundles.isDeleted, false)));
    return bundle;
  }

  async createBundle(data: InsertBundle): Promise<Bundle> {
    const [bundle] = await db.insert(bundles).values(data).returning();
    return bundle;
  }

  async updateBundle(id: number, data: UpdateBundle): Promise<Bundle> {
    const [bundle] = await db
      .update(bundles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(bundles.id, id))
      .returning();
    return bundle;
  }

  async deleteBundle(id: number): Promise<void> {
    await db
      .update(bundles)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(bundles.id, id));
  }

  // Product Requests
  async getProductRequests(filters?: { status?: string; propertyId?: number; userId?: string }): Promise<ProductRequestWithUser[]> {
    const conditions = [sql`1=1`];
    if (filters?.status) {
      conditions.push(eq(productRequests.status, filters.status));
    }
    if (filters?.propertyId) {
      conditions.push(eq(productRequests.propertyId, filters.propertyId));
    }
    if (filters?.userId) {
      conditions.push(eq(productRequests.requestedByUserId, filters.userId));
    }

    const requests = await db
      .select()
      .from(productRequests)
      .where(and(...conditions))
      .orderBy(desc(productRequests.createdAt));

    const result: ProductRequestWithUser[] = [];
    for (const request of requests) {
      const [user] = await db
        .select({ firstName: users.firstName, lastName: users.lastName, email: users.email })
        .from(users)
        .where(eq(users.id, request.requestedByUserId));
      result.push({
        ...request,
        requestedBy: user || { firstName: null, lastName: null, email: null },
      });
    }

    return result;
  }

  async getProductRequestById(id: number): Promise<ProductRequestWithUser | undefined> {
    const [request] = await db
      .select()
      .from(productRequests)
      .where(eq(productRequests.id, id));

    if (!request) return undefined;

    const [user] = await db
      .select({ firstName: users.firstName, lastName: users.lastName, email: users.email })
      .from(users)
      .where(eq(users.id, request.requestedByUserId));

    return {
      ...request,
      requestedBy: user || { firstName: null, lastName: null, email: null },
    };
  }

  async createProductRequest(data: InsertProductRequest): Promise<ProductRequest> {
    const [request] = await db.insert(productRequests).values(data).returning();
    return request;
  }

  async approveProductRequest(id: number, productId: number): Promise<ProductRequest> {
    const [request] = await db
      .update(productRequests)
      .set({ status: "approved", approvedProductId: productId, updatedAt: new Date() })
      .where(eq(productRequests.id, id))
      .returning();
    return request;
  }

  async rejectProductRequest(id: number, reason?: string): Promise<ProductRequest> {
    const [request] = await db
      .update(productRequests)
      .set({ status: "rejected", rejectionReason: reason, updatedAt: new Date() })
      .where(eq(productRequests.id, id))
      .returning();
    return request;
  }

  async getUserProductRequests(userId: string): Promise<ProductRequest[]> {
    return db
      .select()
      .from(productRequests)
      .where(eq(productRequests.requestedByUserId, userId))
      .orderBy(desc(productRequests.createdAt));
  }

  // Properties
  async getProperties(userPropertyIds?: number[]): Promise<PropertyWithRelations[]> {
    const conditions = [eq(properties.isDeleted, false)];
    
    if (userPropertyIds && userPropertyIds.length > 0) {
      conditions.push(inArray(properties.id, userPropertyIds));
    }

    const propertyList = await db
      .select()
      .from(properties)
      .where(and(...conditions))
      .orderBy(asc(properties.name));

    const result: PropertyWithRelations[] = [];
    for (const property of propertyList) {
      const propertyUnits = await db
        .select()
        .from(units)
        .where(and(eq(units.propertyId, property.id), eq(units.isDeleted, false)));

      const staffCount = await db
        .select({ count: sql<number>`count(*)` })
        .from(users)
        .where(
          and(
            eq(users.isDeleted, false),
            sql`${property.id} = ANY(${users.propertyIds})`
          )
        );

      result.push({
        ...property,
        units: propertyUnits,
        staffCount: Number(staffCount[0]?.count || 0),
      });
    }

    return result;
  }

  async getPropertyById(id: number): Promise<PropertyWithRelations | undefined> {
    const [property] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, id), eq(properties.isDeleted, false)));

    if (!property) return undefined;

    const propertyUnits = await db
      .select()
      .from(units)
      .where(and(eq(units.propertyId, id), eq(units.isDeleted, false)));

    const staffCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(
        and(
          eq(users.isDeleted, false),
          sql`${id} = ANY(${users.propertyIds})`
        )
      );

    return {
      ...property,
      units: propertyUnits,
      staffCount: Number(staffCount[0]?.count || 0),
    };
  }

  async createProperty(data: InsertProperty): Promise<Property> {
    const [property] = await db.insert(properties).values(data).returning();
    return property;
  }

  async updateProperty(id: number, data: UpdateProperty): Promise<Property> {
    const [property] = await db
      .update(properties)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(properties.id, id))
      .returning();
    return property;
  }

  async deleteProperty(id: number): Promise<void> {
    await db
      .update(properties)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(properties.id, id));
    
    await db
      .update(units)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(units.propertyId, id));
  }

  async getPropertyStats(id: number): Promise<{ unitCount: number; staffCount: number; inventoryCount: number }> {
    const unitCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(units)
      .where(and(eq(units.propertyId, id), eq(units.isDeleted, false)));

    const staffCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(
        and(
          eq(users.isDeleted, false),
          sql`${id} = ANY(${users.propertyIds})`
        )
      );

    return {
      unitCount: Number(unitCountResult[0]?.count || 0),
      staffCount: Number(staffCountResult[0]?.count || 0),
      inventoryCount: 0,
    };
  }

  // Units
  async getUnits(propertyId: number, search?: string): Promise<Unit[]> {
    const conditions = [
      eq(units.propertyId, propertyId),
      eq(units.isDeleted, false),
    ];

    if (search) {
      conditions.push(like(units.name, `%${search}%`));
    }

    return db
      .select()
      .from(units)
      .where(and(...conditions))
      .orderBy(asc(units.name));
  }

  async getUnitById(id: number): Promise<Unit | undefined> {
    const [unit] = await db
      .select()
      .from(units)
      .where(and(eq(units.id, id), eq(units.isDeleted, false)));
    return unit;
  }

  async createUnit(data: InsertUnit): Promise<Unit> {
    const [unit] = await db.insert(units).values(data).returning();
    
    await db
      .update(properties)
      .set({ 
        unitCount: sql`unit_count + 1`,
        updatedAt: new Date() 
      })
      .where(eq(properties.id, data.propertyId));

    return unit;
  }

  async updateUnit(id: number, data: UpdateUnit): Promise<Unit> {
    const [unit] = await db
      .update(units)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(units.id, id))
      .returning();
    return unit;
  }

  async deleteUnit(id: number): Promise<void> {
    const [unit] = await db
      .select()
      .from(units)
      .where(eq(units.id, id));

    if (unit) {
      await db
        .update(units)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(eq(units.id, id));

      await db
        .update(properties)
        .set({ 
          unitCount: sql`GREATEST(unit_count - 1, 0)`,
          updatedAt: new Date() 
        })
        .where(eq(properties.id, unit.propertyId));
    }
  }

  // Product Usage
  async getProductUsage(filters: { propertyId?: number; unitId?: number; dateFrom?: Date; dateTo?: Date; usageType?: string }): Promise<ProductUsageWithRelations[]> {
    const conditions = [sql`1=1`];

    if (filters.propertyId) {
      conditions.push(eq(productUsage.propertyId, filters.propertyId));
    }
    if (filters.unitId) {
      conditions.push(eq(productUsage.unitId, filters.unitId));
    }
    if (filters.usageType) {
      conditions.push(eq(productUsage.usageType, filters.usageType));
    }
    if (filters.dateFrom) {
      conditions.push(sql`${productUsage.usageDate} >= ${filters.dateFrom}`);
    }
    if (filters.dateTo) {
      conditions.push(sql`${productUsage.usageDate} <= ${filters.dateTo}`);
    }

    const usageList = await db
      .select()
      .from(productUsage)
      .where(and(...conditions))
      .orderBy(desc(productUsage.usageDate));

    const result: ProductUsageWithRelations[] = [];
    for (const usage of usageList) {
      const [property] = usage.propertyId
        ? await db.select().from(properties).where(eq(properties.id, usage.propertyId))
        : [undefined];
      const [unit] = usage.unitId
        ? await db.select().from(units).where(eq(units.id, usage.unitId))
        : [undefined];
      const [product] = usage.productId
        ? await db.select({ id: products.id, name: products.name, sku: products.sku }).from(products).where(eq(products.id, usage.productId))
        : [undefined];
      const [variant] = usage.productVariantId
        ? await db.select({ id: productVariants.id, sku: productVariants.sku }).from(productVariants).where(eq(productVariants.id, usage.productVariantId))
        : [undefined];
      const [performedBy] = usage.performedByUserId
        ? await db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName }).from(users).where(eq(users.id, usage.performedByUserId))
        : [undefined];

      result.push({
        ...usage,
        property,
        unit,
        product,
        productVariant: variant,
        performedBy,
      });
    }

    return result;
  }

  async createProductUsage(data: InsertProductUsage): Promise<ProductUsage> {
    const [usage] = await db.insert(productUsage).values(data).returning();
    return usage;
  }

  // Staff by Property
  async getStaffByPropertyId(propertyId: number): Promise<User[]> {
    return db
      .select()
      .from(users)
      .where(
        and(
          eq(users.isDeleted, false),
          sql`${propertyId} = ANY(${users.propertyIds})`
        )
      )
      .orderBy(asc(users.firstName), asc(users.lastName));
  }
}

export const storage = new DatabaseStorage();

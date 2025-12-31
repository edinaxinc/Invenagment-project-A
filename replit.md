# Property Management Procurement System

## Overview

A comprehensive procurement and inventory management system for a property management company with 20 properties. The system handles product requests, vendor management, inventory tracking, and order processing with role-based access controls.

## Project Status

**Current Phase:** Prompt 7 - Orders Section (Complete)

### Completed Features

#### Prompt 1 (Complete)
- React frontend with Tailwind CSS and Shadcn UI
- PostgreSQL database with Drizzle ORM
- Replit Auth integration (Google, GitHub, X, Apple, email/password)
- Light/Dark mode theme support
- Component folder structure following README architecture
- Basic landing and home pages

#### Prompt 2 (Complete)
- Extended database schema: system_settings, permission_groups, enhanced users table
- System initialization with invitation codes for staff
- First user automatically becomes admin
- Complete backend API: auth flow, settings, users, permission groups CRUD
- Reusable components: ConfirmDialog, DataTable, FormInput, ColorPicker, MultiSelect, FileUpload
- Admin Dashboard with 3 sections: Settings, Permission Groups, Users
- Users section with Assigned/Unassigned tabs
- Staff welcome page with "system being set up" message
- Onboarding flow: name → password → invitation code verification
- Dynamic theme color system from database settings
- Password hashing with bcryptjs
- Soft delete for all entities

#### Prompt 3 (Complete)
- AppLayout with collapsible sidebar using Shadcn Sidebar component
- Header with all required elements: company logo/name, search bar, cart icon, alerts bell, admin/staff toggle, dark mode toggle, profile dropdown
- Role-based navigation: Admin sees 9 menu items, Staff sees 5 items
- Breadcrumbs component for navigation context
- All section pages with tab navigation:
  - Dashboard (placeholder)
  - Products (Catalog, Variants, Vendors, Bundles tabs)
  - Inventory (Storage, Stock Levels, Withdrawals tabs)
  - Orders (Requests, Pending Approval, Purchase Orders, History tabs)
  - Properties & Units (Properties, Units tabs)
  - Reports, Alerts, Users, Settings, Permission Groups (admin only)
- Protected routes with role-based access control
- AdminViewContext for admin/staff view toggle
- Mobile responsive behavior with sidebar drawer and conditional header elements

#### Prompt 4 (Complete)
- Database tables: products, product_variants, categories, vendors, bundles, bundle_items, product_requests
- Full CRUD API for products, variants, categories, vendors, bundles
- Products page with grid/list views, filters, search
- ProductCard and ProductListItem reusable components
- ImageSlider for product images
- Collapsible FilterPanel component
- Categories tab with color badges and product counts
- Vendors tab with contact info and PO settings
- Variants tab showing all product variants
- Bundles tab with bundle management
- Product Requests tab (staff can request new products)
- Alternate product linking between products

#### Prompt 5 (Complete)
- SKU field added to products schema
- Products tab is now pure shopping experience (no admin actions)
- Product Management tab (admin only) with:
  - Search, filters, card/list view toggle
  - Bulk select/delete functionality
  - Import CSV with template download, preview, duplicate detection by SKU
  - Export CSV for filtered products
  - Add Product button with full modal
- Enhanced AddProductModal with:
  - Two-column layout (product info left, alternate product right)
  - SKU field, image upload, variant checkbox
  - Alternate product selection dropdown
- Multi-step AddToCartModal:
  - Step 1: Variant selection (if has variants)
  - Step 2: Purchase type (one-time/restock/inventory)
  - Step 3: Property & unit selection with notes
- CartContext with localStorage persistence
- Enhanced ProductDetailModal:
  - Collapsible alternate product section (admin only)
  - Manage Product button navigates to management tab with edit query param
- Query parameter navigation for product editing

#### Prompt 6 (Complete)
- Database tables: properties, units, product_usage with Drizzle schemas and Zod validation
- Storage interface methods for properties/units management (11 new methods)
- Full CRUD API routes with role-based access control:
  - Admin can create/edit/delete properties
  - Staff filtered by user.propertyIds array
  - Property access checks on all property/unit endpoints
- Properties page with responsive card grid layout
- PropertyCard component with stats (units, staff, storage rooms)
- PropertyModal for add/edit with full form validation
- Property detail view with Units tab
- UnitModal for add/edit with layout type, bedrooms, bathrooms, sqft
- Unit grid with quick edit/delete actions
- Search functionality for both properties and units
- Soft delete for properties (cascades to child units)
- Delete confirmation dialogs with affected counts warning
- 3 sample properties seeded (Downtown Apartments, Riverside Complex, Hillside Towers)
- Staff by Property API endpoint

#### Prompt 7 (Complete)
- Database tables: orders, order_items, purchase_orders with Drizzle schemas and Zod validation
- Order number format: ORD-YYMMDD-XXXX (auto-generated)
- PO number format: PO-YYMMDD-XXXX (auto-generated)
- Storage interface methods for orders/order items/purchase orders (30+ methods)
- Full CRUD API routes for orders with role-based access:
  - Staff sees only their own orders
  - Admin sees all orders across all properties
  - Order status workflow: draft → pending → approved/rejected → processing → shipped → received → completed
- CartDrawer component (slide-in sheet with items, quantity controls, subtotal)
- CartItemCard component with image, variant info, quantity controls, remove button
- CheckoutModal with vendor-grouped items and property selection
- VendorGroup component for displaying items grouped by vendor
- StatusBadge component with appropriate colors for all order statuses
- OrderCard component showing order summary (number, date, status, total)
- OrderDetail modal with items grouped by vendor and approval/rejection actions
- OrderList component with search and status tabs
- Orders page with admin/staff views:
  - Admin: Pending Approval, Active Orders, Order History tabs
  - Staff: My Orders view with all status filters
- Order submission creates order with items from cart
- Admin can approve/reject orders with rejection reason
- Staff can cancel their own pending orders

### Upcoming Phases
- Prompt 8: Complete Inventory section (storage, QR codes, withdrawals)
- Prompt 9: Complete Dashboard, Reports, Alerts, Users, Settings

## Business Logic

### Company Structure
- **Corporate Office**: Central approval and management hub
- **20 Properties**: Individual locations with unique needs
- **Pre-negotiated Vendor Pricing**: Deals with Home Depot, Lowe's, and other suppliers
- **Unit-Level Tracking**: Track product usage down to specific apartment units

### User Roles
1. **Admin**: Full system access, sees all properties, approves orders (first user = admin)
2. **Staff**: Access only to assigned property's data and functions
3. **Permission Groups**: Customizable permission templates

### Product Access Levels
1. **General Products**: Available to all properties
2. **Property-Specific**: Only visible to designated properties
3. **Unit-Specific**: For unique apartment layouts

### Invitation Code System
- Auto-generated 8-character alphanumeric code
- Required for new staff to complete registration
- Admin can regenerate code at any time
- Displayed in Users section of admin dashboard

## Project Architecture

```
/client/src
  /components
    /common       # Reusable components (ConfirmDialog, DataTable, FormInput, etc.)
    /layout       # Layout components (AppSidebar, Header, Breadcrumbs, PlaceholderContent, TabNavigation)
    /products     # Product catalog components
    /properties   # Property and unit management components (PropertyCard, PropertyModal, UnitModal)
    /inventory    # Inventory management components
    /orders       # Order workflow components
    /admin        # Admin-specific components
    /staff        # Staff-specific components
    /ui           # Shadcn UI primitives
  /contexts       # React contexts (Theme, Auth, AdminView, Permissions, CartContext)
  /hooks          # Custom React hooks (use-auth, use-toast)
  /lib            # Utilities and query client
  /pages
    /admin        # Admin dashboard sections (Settings, Permissions, Users)
    /products     # Products section pages
    /inventory    # Inventory section pages
    /orders       # Orders section pages
    /properties   # Properties & Units pages
    /reports      # Reports pages (admin only)
    /alerts       # Alerts pages (admin only)
    /users        # Users management (admin only)
    /settings     # Settings (admin only)
    /permission-groups  # Permission groups (admin only)
    landing.tsx   # Public landing page
    dashboard.tsx # Main dashboard with onboarding flow
    staff-welcome.tsx # Staff welcome page

/server
  /replit_integrations/auth  # Replit Auth module (DO NOT MODIFY)
  db.ts           # Database connection
  routes.ts       # API routes
  storage.ts      # Storage interface with CRUD operations
  index.ts        # Express server

/shared
  /models
    auth.ts       # User, PermissionGroup, SystemSettings schemas
    products.ts   # Product, Category, Vendor, Bundle schemas
    properties.ts # Property, Unit, ProductUsage schemas
    orders.ts     # Order, OrderItem, PurchaseOrder schemas
  schema.ts       # Main schema exports
```

## User Preferences

- **Design System**: Material Design with Enterprise Dashboard principles
- **Font**: Inter (primary)
- **Theme**: Light/Dark mode toggle with dynamic primary color from database
- **Responsive**: Mobile, tablet, desktop, laptop optimized
- **Accessibility**: Non-tech-savvy user friendly, idiot-proof design

## Technical Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI, Wouter, TanStack Query
- **Backend**: Express.js, TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit OpenID Connect + bcryptjs password hashing
- **Session**: PostgreSQL-backed sessions

## API Endpoints

### Auth & System
- `GET /api/auth/user` - Get current authenticated user
- `GET /api/system/status` - Get system initialization status
- `POST /api/system/initialize` - Initialize system (first user becomes admin)

### Settings
- `GET /api/settings` - Get system settings (admin only)
- `PATCH /api/settings` - Update system settings (admin only)
- `POST /api/settings/regenerate-code` - Regenerate invitation code (admin only)

### Users
- `GET /api/users/assigned` - Get users with assigned properties
- `GET /api/users/unassigned` - Get users without assigned properties
- `POST /api/users` - Create new user (admin only)
- `PATCH /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Soft delete user (admin only)
- `POST /api/users/:id/reset-password` - Reset user password (admin only)
- `POST /api/users/:id/assign-properties` - Assign properties to user (admin only)
- `POST /api/users/complete-name` - Complete user name during onboarding
- `POST /api/users/complete-onboarding` - Complete staff onboarding with invitation code

### Permission Groups
- `GET /api/permission-groups` - Get all permission groups
- `POST /api/permission-groups` - Create permission group (admin only)
- `PATCH /api/permission-groups/:id` - Update permission group (admin only)
- `DELETE /api/permission-groups/:id` - Soft delete permission group (admin only)

### Properties
- `GET /api/properties` - Get all properties (staff see only assigned)
- `GET /api/properties/:id` - Get property by ID (with access check)
- `GET /api/properties/:id/stats` - Get property statistics
- `POST /api/properties` - Create property (admin only)
- `PATCH /api/properties/:id` - Update property (admin only)
- `DELETE /api/properties/:id` - Soft delete property (admin only)
- `GET /api/properties/:propertyId/staff` - Get staff assigned to property

### Units
- `GET /api/properties/:propertyId/units` - Get units for property
- `GET /api/units/:id` - Get unit by ID
- `POST /api/properties/:propertyId/units` - Create unit
- `PATCH /api/units/:id` - Update unit
- `DELETE /api/units/:id` - Soft delete unit (admin only)

### Product Usage
- `GET /api/properties/:propertyId/product-usage` - Get product usage for property

### Orders
- `GET /api/orders` - Get orders (staff sees own orders, admin sees all)
- `GET /api/orders/:id` - Get order by ID with items and relations
- `POST /api/orders` - Create new order with items (status: pending)
- `POST /api/orders/:id/status` - Update order status (approve/reject/cancel)
- `DELETE /api/orders/:id` - Soft delete order (admin only)

### Purchase Orders
- `GET /api/purchase-orders` - Get all purchase orders (admin only)
- `GET /api/purchase-orders/:id` - Get purchase order by ID
- `POST /api/purchase-orders` - Create purchase order from approved order (admin only)
- `PATCH /api/purchase-orders/:id` - Update purchase order (admin only)
- `POST /api/purchase-orders/:id/status` - Update PO status (admin only)

## Development Commands

```bash
npm run dev       # Start development server
npm run db:push   # Push schema changes to database
npm run build     # Build for production
```

## Important Notes

- All features use universal soft delete
- Never modify files in `/server/replit_integrations/auth`
- Follow the component reuse pattern - never rebuild similar elements
- All interactive elements need `data-testid` attributes
- Permission groups created but permissions are placeholders until features are built
- First user to sign up automatically becomes admin
- Invitation code required for all subsequent staff users

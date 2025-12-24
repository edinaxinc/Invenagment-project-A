# Property Management Procurement System - Development Guide

## System Overview

This is a comprehensive procurement and inventory management system for a property management company with 20 properties. The system handles product requests, vendor management, inventory tracking, and order processing with role-based access controls.

---

## Core Business Logic

### Company Structure
- **Corporate Office**: Central approval and management hub
- **20 Properties**: Individual locations with unique needs
- **Pre-negotiated Vendor Pricing**: Deals with Home Depot, Lowe's, and other suppliers
- **Unit-Level Tracking**: Track product usage down to specific apartment units

### User Roles & Permissions
1. **Admin Users**: Full system access, can see all properties and data, first user to sign up becomes admin
2. **Staff Users**: Access only to their assigned property's data and functions
3. **Permission Groups**: Customizable permission templates that can be assigned to users
4. **Individual Permissions**: Override specific permissions for individual users

*Future: Maintenance Personnel with mobile app access for QR code scanning*

### Admin Toggle Feature
- **Admin View**: See all data across all properties
- **Staff View**: Toggle to see exactly what specific property staff see
- Located in header next to dark mode/profile options
- When in Staff View, must select a property to simulate

---

## Product System Architecture

### Product Types (Critical Business Logic)
1. **General Products**: Available to all properties (e.g., light bulbs)
2. **Property-Specific**: Only visible to designated properties (custom countertops)
3. **Unit-Specific**: For unique apartment layouts (corner unit kitchen countertops)

### Product Catalog Structure

#### Main Tabs (Products Section)
1. **Products**: Main catalog with card/list view toggle
2. **Categories**: Create/manage product categories (Lighting, Plumbing, etc.)
3. **Variants**: Create variant types (Color, Finish, Size) with values
4. **Vendors**: Vendor profiles with PO layout configuration
5. **Bundles**: Renovation packages with multiple products
6. **Product Requests**: Staff-submitted requests for new products

### Product Variants System
- **Variant Types**: Color (color picker/image), Finish (image upload), Size (measurement units)
- **SKU Management**: Each variant combination has unique vendor SKU
- **Bulk Import/Export**: CSV templates for mass product entry
- **Amazon-style Selection**: Popup for variant selection before cart

### Vendor Management
- **Vendor Profiles**: Name, logo, sales rep contact, account numbers
- **PO Layout Configuration**: Form-based template setup (checkboxes/dropdowns)
- **API Integration**: Lowe's API support, manual entry for others
- **Alternate Products**: Hidden backup items for out-of-stock situations

---

## Ordering Workflow

### Order Request Process (Staff)
1. **Product Selection**: Browse catalog → Add to cart
2. **Variant Selection**: Choose colors/finishes if applicable
3. **Purchase Type Selection**: One-time, Inventory Restock, Add to Inventory
4. **Property/Unit Assignment**: Select which property and unit
5. **Internal Notes**: Notes for admin review
6. **Save Options**: Save as draft OR Send request

### Admin Review Process
1. **Vendor Grouping**: Orders automatically grouped by vendor
2. **Review Options**: 
   - Approve All (bulk action)
   - Approve by vendor group
   - Save as Draft OR Send to Vendor
3. **Out-of-Stock Handling**: One-click switch to alternate products
4. **Order Preview**: Vendor-specific PO layouts with CC/BCC options

### Order Status Tracking
**Order Tabs for Staff**:
- Sent Requests (pending admin approval)
- Received (completed orders)
- Rejected (admin denied)
- Canceled (staff canceled)
- Draft (saved for later)

**Vendor-Grouped Updates**:
- Track each vendor separately within same order
- Partial receiving by vendor and by product
- Admin uploads tracking numbers per vendor

---

## Inventory Management System

### Storage Room Architecture
```
Property → Storage Room → Shelves (R1-R5, L1-L4) → Shelf Sides (L1-L, L1-R) → Bins → Products
```

### QR Code System
- **Product-Specific Codes**: Each product type gets unique QR code
- **Physical Placement**: QR stickers placed where products are stored
- **Mobile App Integration**: Maintenance scans to see product details and update quantities
- **Unit Assignment**: Scan → Enter unit → Enter quantity taken

### Inventory Workflow
1. **Admin Setup**: Add item to inventory → Select storage location → Goes to Setup Queue
2. **Setup Queue**: Products waiting for physical shelving
3. **Staff Physical Setup**: Print QR, shelve items, mark as "shelved"
4. **Live Inventory**: Products now available for withdrawals

### Inventory Tabs Structure

#### Admin Inventory Tabs
1. **Inventory**: All properties, total items/values per room
2. **Storage Rooms**: All properties' storage with filtering
3. **Withdrawals**: Manual withdrawals + withdrawals log for all properties
4. **Setups**: Setup queue across all properties

#### Staff Inventory Tabs
1. **Inventory**: Their property's products only
2. **Storage Rooms**: Their storage room layout with "Manage Storage"
3. **Withdrawals**: Their withdrawals log + manual withdrawal capability
4. **Setups**: Their setup to-dos (with permission-based location modifications)

---

## Bundle System

### Bundle Creation
- **Admin Access**: Create renovation packages (e.g., apartment turnover bundle)
- **Scope Options**: 
  - All properties
  - Property-specific
  - Unit-specific
  - All units except specific unit
- **Product Selection**: Reuse standard product selection interface
- **Multi-Select**: Choose multiple products at once

### Bundle Display
- **Visual Design**: Similar to regular products but with image slider
- **Interactive Elements**: Swipe/click through product images with dynamic text
- **Detail View**: Click anywhere except cart → see all bundled products
- **Distinct Styling**: Icon or visual indicator to show it's a bundle

---

## Navigation Structure

### Admin Navigation
- Dashboard
- Products (6 tabs: Products, Categories, Variants, Vendors, Bundles, Product Requests)
- Inventory (4 tabs: Inventory, Storage Rooms, Withdrawals, Setups)
- Orders (2 tabs: Admin Orders, Staff Orders)
- Properties and Units
- Reports
- Alerts
- Users
- Settings

### Staff Navigation
- Dashboard
- Products (1 tab: Products only, with "Request Product" button)
- Inventory (4 tabs: Inventory, Storage Rooms, Withdrawals, Setups)
- Orders (My Orders - no tabs)
- Properties and Units (their assigned property only)

---

## Critical Development Rules

### UI/UX Consistency Rules
1. **Component Reuse**: Never rebuild similar elements - create reusable components
2. **Universal Product Selection**: Same product browsing interface everywhere (cart, bundles, withdrawals, etc.)
3. **Consistent Click Behavior**: 
   - Cart/Action button = immediate action
   - Click anywhere else = detail view
4. **Search Implementation**: Dedicated search window with list layout and side images
5. **Filter Patterns**: Search bars and filters wherever applicable
6. **View Toggles**: Consistent card/list view options throughout
7. **Toast Notifications**: All actions need feedback with dismiss buttons, positioned to not interfere with UI

### Data Management Rules
1. **Universal Soft Delete**: Everything (users, products, properties) must have soft delete with bulk selection
2. **Permission-Based Access**: All features must respect user permissions
3. **Audit Trails**: Track all changes and actions with proper logging
4. **Data Validation**: Proper form validation and error handling

### Product Filtering Logic
**Admin Default View**: All products from all properties
**Staff Default View**: All products available to their property

**Filter Options (Multi-Select with Checkboxes)**:
- General Products
- Property-Specific → Cascading dropdown for property selection (multi-select)
- Unit-Specific → Cascading: Property → Unit (multi-select)
- Bundles → Filter to bundles only
- Inventory Items → Products currently in property's inventory

### Vendor Order Grouping Logic
- Orders automatically group products by vendor
- Each vendor group can be approved/processed independently
- Same vendor = revised PO when switching to alternate
- Different vendor = new PO with that vendor's template

### Alternate Product Logic
- **Hidden from Staff**: Never visible to property staff
- **Admin Detail View Only**: Only visible when admin clicks product details
- **Same Vendor Alternate**: Generates revised PO to same vendor
- **Different Vendor Alternate**: Generates new PO with different vendor's template

---

## Technical Architecture Standards

### Component Architecture
```
/src
  /components
    /common          # Reusable UI components
      - ProductCard.jsx
      - ProductList.jsx
      - SearchWindow.jsx
      - FilterDropdown.jsx
      - ToastNotification.jsx
      - SoftDeleteManager.jsx
      - BulkSelectToolbar.jsx
    /products
      - ProductCatalog.jsx
      - ProductSelection.jsx   # Reusable selection interface
      - VariantSelector.jsx
      - BundleCard.jsx
      - BundleSlider.jsx
    /inventory
      - StorageRoomManager.jsx
      - ShelfBinLayout.jsx
      - QRCodeGenerator.jsx
      - SetupQueue.jsx
      - WithdrawalLog.jsx
    /orders
      - OrderCart.jsx
      - VendorGroupedOrder.jsx
      - POPreview.jsx
      - OrderTracking.jsx
    /admin
      - AdminDashboard.jsx
      - UserManagement.jsx
      - PermissionManager.jsx
    /staff
      - StaffDashboard.jsx
      - PropertyView.jsx
  /hooks
    - usePermissions.js
    - useProductFilter.js
    - useVendorGrouping.js
    - useInventory.js
  /utils
    - softDelete.js
    - vendorGrouping.js
    - qrCodeGenerator.js
  /contexts
    - AuthContext.jsx
    - PermissionContext.jsx
    - CartContext.jsx
```

### Database Schema (Replit's Built-in Database)
```
Tables:

-- System & Authentication
- system_settings (id, company_name, company_email, company_logo_url, theme_color, invitation_code, system_initialized, created_at, updated_at)
- users (id, first_name, last_name, email, password, role, property_ids, permission_group_id, individual_permissions, is_one_time_password, is_deleted, created_at, updated_at)
- permission_groups (id, name, description, permissions, is_deleted, created_at, updated_at)

-- Properties & Units
- properties (id, name, address, city, state, zip_code, phone, email, notes, unit_count, is_deleted, created_at, updated_at)
- units (id, property_id, name, layout_type, floor, bedrooms, bathrooms, square_feet, notes, is_deleted, created_at, updated_at)
- product_usage (id, product_id, property_id, unit_id, order_id, quantity, usage_date, usage_type, notes, recorded_by_user_id, created_at)

-- Products & Catalog
- products (id, name, description, category_id, vendor_id, base_price, images, access_type, property_ids, unit_ids, has_variants, alternate_product_id, is_bundle, is_deleted, created_at, updated_at)
- product_variants (id, product_id, variant_combination, sku, price_adjustment, image_url, is_deleted, created_at)
- categories (id, name, description, product_count, is_deleted, created_at, updated_at)
- variant_types (id, name, input_type, measurement_unit, is_deleted, created_at)
- variant_values (id, variant_type_id, name, color_code, image_url, measurement_value, is_deleted, created_at)
- vendors (id, name, logo_url, sales_rep_name, sales_rep_email, account_number, phone, address, notes, po_settings, product_count, is_deleted, created_at, updated_at)
- bundles (id, name, description, scope_type, scope_ids, product_ids, is_deleted, created_at, updated_at)
- product_requests (id, requested_by_user_id, property_id, product_name, description, purchase_link, store_name, store_address, reason, image_url, status, rejection_reason, approved_product_id, created_at, updated_at)

-- Orders & Purchasing
- orders (id, order_number, user_id, property_id, status, notes, rejection_reason, total_amount, created_at, updated_at, submitted_at, approved_at, approved_by_user_id, is_deleted)
- order_items (id, order_id, product_id, product_variant_id, vendor_id, quantity, unit_price, total_price, unit_id, purchase_type, notes, received_quantity, is_received, created_at)
- purchase_orders (id, po_number, order_id, vendor_id, status, tracking_number, shipping_address, po_data, notes_to_vendor, cc_emails, bcc_emails, sent_at, created_at, updated_at)
- cart_items (id, user_id, product_id, product_variant_id, quantity, property_id, unit_id, purchase_type, notes, created_at)

-- Inventory & Storage
- storage_rooms (id, property_id, name, location, notes, is_deleted, created_at, updated_at)
- shelves (id, storage_room_id, name, position, is_deleted, created_at)
- bins (id, shelf_id, name, side, is_deleted, created_at)
- inventory_items (id, product_id, property_id, bin_id, quantity, alert_level, qr_code, status, is_deleted, created_at, updated_at)
- setup_queue (id, inventory_item_id, assigned_by_user_id, source_order_id, source_order_item_id, designated_room_id, designated_shelf_id, designated_bin_id, quantity, status, completed_at, completed_by_user_id, created_at)
- withdrawals (id, inventory_item_id, user_id, property_id, unit_id, quantity, from_bin_id, notes, created_at)
```

### Authentication System

**Initial Setup (First-Time):**
1. First user to sign up becomes Admin
2. System sets `system_initialized = true`
3. Public signup is disabled after first admin

**Admin Authentication:**
- Signs up/in via Replit auth (Google login)
- If name not pulled from Google, prompt to enter first/last name
- Full access to all sections

**Employee Authentication:**
1. Employee goes to login page
2. If email exists in users table → normal login
3. If email NOT in users table:
   - Enter first and last name
   - Create password
   - Enter invitation code (from admin)
   - If code valid → account created as staff

**Invitation Code System:**
- Admin generates/regenerates invitation codes
- One system-wide code at a time
- Employees need code to self-register
- Admin can also manually create user accounts

**Password Management:**
- Admin can reset any user's password
- "One-time password" option forces password change on first login
- "Forgot password" shows "Coming soon - contact admin"

---

## Step-by-Step Development Approach

### Phase 1: Foundation (Build First)
1. **Authentication & User System**
   - Set up Replit auth with first-user-is-admin logic
   - Invitation code system for employee registration
   - Create user roles (Admin, Staff)
   - Build Users section with Assigned/Unassigned tabs
   - Password management (create, reset, one-time password)

2. **Settings & Configuration**
   - Company settings (name, email, logo, theme color)
   - Theme color applies throughout app (CSS variables)
   - Permission Groups (structure, actual permissions come later)

3. **Core UI Components**
   - Create reusable Modal, Toast, ConfirmDialog components
   - Build DataTable with sorting and filtering
   - Create FormInput components with validation
   - Build MultiSelect dropdown component
   - Create FileUpload with preview

### Phase 2: Navigation & Layout (Build Second)
1. **App Layout**
   - Header with logo, search, cart, alerts, admin toggle, dark mode, profile
   - Collapsible sidebar with role-based menu items
   - Main content area with breadcrumbs

2. **Admin Toggle**
   - Switch between Admin View and Staff View
   - Property selector when in Staff View
   - Filters all data to selected property

3. **Placeholder Content**
   - All sections show "Coming Soon" until built
   - Proper routing structure

### Phase 3: Products (Continued)
1. **Product Catalog**
   - Products tab with card/list view
   - Product detail view
   - Click behavior (cart button vs detail view)

2. **Categories Tab**
   - Create/edit/delete categories
   - Assign products to categories

3. **Variants Tab**
   - Create variant types (Color, Finish, Size)
   - Add variant values with images/colors

4. **Vendors Tab**
   - Vendor profile creation
   - Logo upload
   - PO layout configuration (form-based)

5. **Bundles Tab**
   - Bundle creation with product selection
   - Scope assignment (property/unit)
   - Image slider component
   - Bundle card display

6. **Product Requests Tab**
   - Staff request form
   - Admin review queue
   - Approve → pre-fill Add Product form

### Phase 4: Properties & Units
1. **Property Management**
   - Create properties table (didn't exist before)
   - Integrate with Users section (assign properties to users)
   - Create sample properties for testing
   - Property detail with 4 tabs: Units, Staff, Product Usage, Storage Rooms

2. **Unit Management**
   - Create units within properties
   - Track unit-specific products
   - View unit product history

### Phase 5: Orders
1. **Cart System**
   - Add to cart with variant selection
   - Purchase type selection (one-time, restock, add inventory)
   - Property/unit assignment
   - Save as draft functionality

2. **Staff Order Flow**
   - Order preview/checkout
   - Send request to admin
   - Order status tabs

3. **Admin Order Flow**
   - Review incoming requests
   - Vendor-grouped display
   - Approve/reject by vendor group
   - Out-of-stock alternate handling
   - PO generation and preview
   - CC/BCC functionality

4. **Order Tracking**
   - Tracking number updates
   - Partial receiving
   - Status updates per vendor

### Phase 6: Inventory
1. **Integration with Orders**
   - Orders with "add_to_inventory" create setup queue items
   - Orders with "inventory_restock" increment existing inventory
   - "Inventory" badge on products now works
   - "Inventory Items" filter now works

2. **Storage Room Management**
   - Create storage rooms per property
   - Add shelves with naming (R1-R5, L1-L4)
   - Add bins within shelves
   - Visual hierarchy display

2. **Inventory Management**
   - Add products to inventory
   - Set stock alert levels
   - QR code generation

3. **Setup Queue**
   - Admin adds → goes to queue
   - Staff views setup to-dos
   - Mark as shelved workflow

4. **Withdrawals**
   - Manual withdrawal interface
   - Withdrawals log
   - Unit assignment for withdrawals

### Phase 7: Dashboard, Reports & Final Integration
1. **Admin Dashboard**
   - Overview of all properties
   - Pending orders count
   - Low stock alerts
   - Recent activity

2. **Staff Dashboard**
   - Property-specific overview
   - Setup queue to-dos
   - Recent orders

3. **Reports**
   - Order history reports
   - Inventory usage reports
   - Property/unit product usage

4. **Alerts**
   - Low stock alerts (automatic when qty <= alert_level)
   - New order alerts (when staff submits)
   - Order shipped alerts (when tracking added)
   - Setup pending alerts (items in queue > 3 days)
   - Header bell with unread count and dropdown

5. **Final Settings Integration**
   - Order settings (number prefix, approval rules)
   - Inventory settings (default alert level)
   - Notification settings (email recipients)
   - Import/Export functionality
   - Deleted Items management (restore or permanent delete)

6. **Permission Groups Completion**
   - All permissions now functional
   - Can assign to users and see actual effect

---

## Critical Reminders for Development

### DO's
- ✅ Always reuse the ProductSelection component for any product picking
- ✅ Implement search windows as overlays with image thumbnails
- ✅ Use multi-select checkboxes for all filter dropdowns
- ✅ Group orders by vendor automatically
- ✅ Include soft delete with bulk selection for ALL entities
- ✅ Add toast notifications for every action with dismiss buttons
- ✅ Respect permission checks before showing any feature
- ✅ Use consistent card/list view toggles
- ✅ Make bundles visually distinct with image sliders

### DON'Ts
- ❌ Don't create separate product selection UIs for different features
- ❌ Don't use simple dropdowns where product selection is needed
- ❌ Don't hard-delete any data - always soft delete
- ❌ Don't show alternate products to staff users
- ❌ Don't allow single-select where multi-select makes sense
- ❌ Don't position toasts where they block buttons
- ❌ Don't skip permission checks
- ❌ Don't rebuild components that already exist

---

## Mobile App (Future Phase)

A simplified maintenance app for:
- QR code scanning
- Quick product lookup
- Unit selection for withdrawals
- Quantity input
- Real-time inventory updates

This will be a separate, dumbed-down interface for maintenance personnel who don't need full system access.

---

## Summary

This system transforms property management procurement from chaotic individual ordering to a streamlined, trackable, approval-based workflow with:

1. **Centralized Product Catalog** with negotiated vendor pricing
2. **Role-Based Access** ensuring staff see only relevant products
3. **Vendor-Grouped Orders** for efficient purchasing
4. **Physical Inventory Tracking** with QR codes and storage mapping
5. **Renovation Bundles** for repeatable apartment turnovers
6. **Complete Audit Trail** for all product usage by property and unit

Build incrementally, test each phase thoroughly, and always prioritize component reuse and consistent user experience.

---

*Document Version: 2.0*
*Last Updated: December 2025*

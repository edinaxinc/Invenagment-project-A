## PROMPT 3: Complete Navigation & Layout Structure

```
Now build the COMPLETE navigation structure and layout. When this prompt is done, both admin and staff should see their full navigation with all sections. Clicking sections will show placeholder content.

IMPORTANT: Reference the README for development standards. The Settings, Permission Groups, and Users sections were already built in Prompt 2 - integrate them into this new layout.

---

**PART 1: APP LAYOUT STRUCTURE**

Create a responsive layout with three main areas:

```
+----------------------------------------------------------+
|                        HEADER                             |
+------------+---------------------------------------------+
|            |                                             |
|  SIDEBAR   |              MAIN CONTENT                   |
|            |                                             |
|            |                                             |
+------------+---------------------------------------------+
```

**Layout Specifications:**
- Header: Fixed at top, height: 64px, full width
- Sidebar: Fixed left, width: 260px (expanded) / 72px (collapsed)
- Main Content: Fills remaining space, scrollable, padding: 24px

---

**PART 2: HEADER COMPONENT**

Build header with these elements from LEFT to RIGHT:

| Position | Element | Details |
|----------|---------|---------|
| Far Left | Sidebar Toggle | Hamburger icon (☰), clicking collapses/expands sidebar |
| Left | Logo/App Name | Show company logo from Settings if uploaded, otherwise show company name, fallback to "Inventory Management" |
| Center | Search Bar | Input with search icon, placeholder: "Search products, orders, inventory..." Width: 400px max. Clicking opens SearchModal (empty for now, functionality in later prompts) |
| Right | Cart Icon | Shopping cart icon with badge showing item count (0 for now). Clicking opens CartDrawer (empty for now) |
| Right | Alerts Bell | Bell icon with badge showing unread count (0 for now). Only visible to Admin. Clicking opens AlertsDropdown (empty for now) |
| Right | Admin Toggle | Only visible to Admin users. See details below. |
| Right | Dark Mode | Sun/moon icon toggle. Switches between light and dark theme. |
| Right | Profile Menu | User avatar (or initials) + dropdown arrow. See details below. |

**Admin Toggle Component (Admin Only):**

Structure:
```
+----------------------------------+
| Admin View  [====o]  Staff View  |
+----------------------------------+
         ↓ (when Staff View selected)
+----------------------------------+
| Property: [Downtown Apartments ▼]|
+----------------------------------+
```

Behavior:
- Toggle switch with labels "Admin View" and "Staff View"
- Default: Admin View (toggle on left)
- When switched to "Staff View":
  - Property dropdown appears below the toggle
  - Dropdown lists all properties from database
  - Admin must select a property
  - Once selected, entire app filters to show only what staff at that property would see:
    - Sidebar changes to staff navigation
    - Data filters to selected property only
  - Store selected property in state/context
- When switched back to "Admin View":
  - Property dropdown hides
  - Full admin navigation and data returns

**Profile Dropdown Menu:**

When clicked, show dropdown with:
- User's full name (bold) at top
- User's email (gray, smaller)
- Divider line
- "My Profile" (Coming soon - just show toast "Coming soon")
- "Logout" → Logs user out, redirects to landing page

---

**PART 3: SIDEBAR NAVIGATION**

**Sidebar States:**
1. **Expanded (default):** Width 260px, shows icons + text labels
2. **Collapsed:** Width 72px, shows icons only, text appears as tooltip on hover

**Admin Sidebar Menu Items (9 items):**

| Icon | Label | Route | Has Sub-tabs |
|------|-------|-------|--------------|
| 🏠 (Home) | Dashboard | /dashboard | No |
| 📦 (Box) | Products | /products | Yes (6 tabs) |
| 📋 (Clipboard) | Inventory | /inventory | Yes (4 tabs) |
| 🛒 (Cart) | Orders | /orders | Yes (2 tabs) |
| 🏢 (Building) | Properties & Units | /properties | No |
| 📊 (Chart) | Reports | /reports | No |
| 🔔 (Bell) | Alerts | /alerts | Yes (badge with count) |
| 👥 (Users) | Users | /users | Yes (2 tabs from Prompt 2) |
| ⚙️ (Gear) | Settings | /settings | No |

**Staff Sidebar Menu Items (5 items):**

| Icon | Label | Route |
|------|-------|-------|
| 🏠 (Home) | Dashboard | /dashboard |
| 📦 (Box) | Products | /products |
| 📋 (Clipboard) | Inventory | /inventory |
| 🛒 (Cart) | Orders | /orders |
| 🏢 (Building) | Properties & Units | /properties |

(Staff does NOT see: Reports, Alerts, Users, Settings)

**Active State:**
- Active menu item has: primary color background, white text, left border accent
- Hover state: light gray background

**Sidebar Footer:**
- At bottom of sidebar
- Show: App version "v1.0.0"
- Collapse/expand button (alternative to header hamburger)

---

**PART 4: SUB-NAVIGATION (TABS)**

When a section has sub-tabs, show horizontal tabs below the section header in the main content area.

**Products Section Tabs:**
```
Admin sees:
+----------+------------+----------+---------+---------+------------------+
| Products | Categories | Variants | Vendors | Bundles | Product Requests |
+----------+------------+----------+---------+---------+------------------+

Staff sees:
+----------+
| Products |
+----------+
```

**Inventory Section Tabs:**
```
Both Admin and Staff see (same tabs, different data):
+-----------+---------------+-------------+--------+
| Inventory | Storage Rooms | Withdrawals | Setups |
+-----------+---------------+-------------+--------+
```

**Orders Section Tabs:**
```
Admin sees:
+--------------+--------------+
| Staff Orders | Admin Orders |
+--------------+--------------+

Staff sees:
+-----------+
| My Orders |  (no tabs needed, just the content)
+-----------+
```

**Users Section Tabs (already built in Prompt 2):**
```
Admin sees:
+----------+------------+
| Assigned | Unassigned |
+----------+------------+
```

**Tab Styling:**
- Active tab: Primary color text, bottom border in primary color
- Inactive tab: Gray text, no border
- Hover: Light primary color background

---

**PART 5: PLACEHOLDER CONTENT**

For each section/tab that isn't built yet, show a placeholder:

```
+------------------------------------------+
|                                          |
|            🚧  (construction icon)       |
|                                          |
|         [Section Name] Coming Soon       |
|                                          |
|   This section is under construction.    |
|   Check back after the next update.      |
|                                          |
+------------------------------------------+
```

Center this vertically and horizontally in the main content area.

**Sections that should show placeholder:**
- Dashboard
- Products (all 6 tabs)
- Inventory (all 4 tabs)
- Orders (all tabs)
- Properties & Units
- Reports
- Alerts

**Sections that are ALREADY BUILT (from Prompt 2) - integrate, don't replace:**
- Settings (company settings form)
- Users (two tabs with user management)
- Permission Groups (placeholder UI from Prompt 2)

---

**PART 6: DARK MODE**

**Implementation:**
- Store preference in localStorage: "theme" = "light" | "dark"
- Also respect system preference if no localStorage value
- Toggle updates localStorage and applies theme immediately

**Dark Mode Colors:**
| Element | Light Mode | Dark Mode |
|---------|------------|-----------|
| Background | #ffffff | #1a1a2e |
| Sidebar | #f8f9fa | #16213e |
| Header | #ffffff | #1a1a2e |
| Text Primary | #1a1a2e | #ffffff |
| Text Secondary | #6b7280 | #9ca3af |
| Borders | #e5e7eb | #374151 |
| Cards | #ffffff | #1f2937 |

**Primary color (from Settings) should work in both modes** - ensure contrast is readable.

---

**PART 7: MOBILE RESPONSIVE**

**Breakpoints:**
- Desktop: > 1024px - Full sidebar visible
- Tablet: 768px - 1024px - Sidebar collapsed by default
- Mobile: < 768px - Sidebar hidden, opens as drawer overlay

**Mobile Behavior:**
- Header: Hamburger menu, logo, profile only (search/cart move to sidebar)
- Sidebar: Slides in from left as overlay, dark backdrop behind
- Clicking outside sidebar closes it
- Swipe left to close sidebar

---

**PART 8: BREADCRUMBS**

Below the header, above the main content, show breadcrumbs:

```
Dashboard > Products > Categories
```

**Format:**
- Each level is a clickable link (except current page)
- Separated by ">" or "/" 
- Current page is not clickable, slightly bold
- Gray color, smaller text

**Examples:**
- `/dashboard` → "Dashboard"
- `/products` → "Dashboard > Products"
- `/products/categories` → "Dashboard > Products > Categories"
- `/users` → "Dashboard > Users"

---

**PART 9: ROUTE STRUCTURE**

Set up these routes:

```
/                     → Landing page (if not logged in) or redirect to /dashboard
/dashboard            → Dashboard (placeholder)
/products             → Products section, default to first tab
/products/categories  → Products > Categories tab
/products/variants    → Products > Variants tab
/products/vendors     → Products > Vendors tab
/products/bundles     → Products > Bundles tab
/products/requests    → Products > Product Requests tab
/inventory            → Inventory section, default to first tab
/inventory/storage    → Inventory > Storage Rooms tab
/inventory/withdrawals → Inventory > Withdrawals tab
/inventory/setups     → Inventory > Setups tab
/orders               → Orders section (Staff: My Orders, Admin: Staff Orders)
/orders/admin         → Orders > Admin Orders tab (Admin only)
/properties           → Properties & Units
/reports              → Reports (Admin only)
/alerts               → Alerts (Admin only)
/users                → Users section (Admin only) - already built
/users/unassigned     → Users > Unassigned tab (Admin only)
/settings             → Settings (Admin only) - already built
/permission-groups    → Permission Groups (Admin only) - already built
```

**Protected Routes:**
- If not logged in → redirect to landing page
- If staff tries to access admin-only route → redirect to /dashboard with toast "Access denied"

---

**PART 10: REUSABLE COMPONENTS TO BUILD**

1. **AppLayout** - Main layout wrapper with header, sidebar, content
2. **Header** - Top navigation bar
3. **Sidebar** - Left navigation with collapse functionality
4. **SidebarItem** - Individual menu item with icon, label, active state
5. **TabNavigation** - Horizontal tabs component
6. **Breadcrumbs** - Navigation breadcrumb trail
7. **PlaceholderContent** - "Coming soon" placeholder
8. **AdminToggle** - Admin/Staff view toggle with property selector
9. **SearchModal** - Empty search modal shell
10. **CartDrawer** - Empty cart drawer shell
11. **ProfileDropdown** - User profile menu

---

**AFTER THIS PROMPT IS COMPLETE:**

- [ ] Header displays with all elements (logo, search, cart, alerts, toggle, dark mode, profile)
- [ ] Admin Toggle works - switches between admin/staff view with property selection
- [ ] Sidebar shows correct menu items based on user role
- [ ] Sidebar collapses and expands smoothly
- [ ] All navigation routes work
- [ ] Correct tabs show for each section based on role
- [ ] Placeholder content shows for unbuilt sections
- [ ] Settings, Users, Permission Groups (from Prompt 2) are integrated into new layout
- [ ] Dark mode toggle works and persists
- [ ] Mobile responsive - sidebar becomes drawer
- [ ] Breadcrumbs update based on current route
- [ ] Active menu item is highlighted
- [ ] Profile dropdown shows logout option
- [ ] Protected routes redirect appropriately

Build this completely. The navigation should never need to be touched again.
```

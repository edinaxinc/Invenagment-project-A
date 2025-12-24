# Property Management Procurement System - Design Guidelines

## Design Approach

**Selected System:** Material Design with Enterprise Dashboard Principles  
**Rationale:** This is a data-heavy, utility-focused application requiring clarity, efficiency, and accessibility for non-tech-savvy users. Material Design provides excellent component patterns for forms, tables, and data displays while maintaining visual consistency.

**Key Design Principles:**
1. **Clarity Over Decoration** - Every element serves a functional purpose
2. **Consistent Patterns** - Same interactions work the same way everywhere
3. **Progressive Disclosure** - Show relevant information without overwhelming users
4. **Visual Hierarchy** - Important actions and data stand out clearly

---

## Typography System

**Font Family:** Inter (primary), Roboto (alternative)  
Load via Google Fonts CDN

**Type Scale:**
- **Headings:** 
  - H1: 2.25rem (36px) / Bold / Page titles
  - H2: 1.875rem (30px) / Semibold / Section headers
  - H3: 1.5rem (24px) / Semibold / Card headers, modal titles
  - H4: 1.25rem (20px) / Medium / Subsection headers
- **Body Text:**
  - Large: 1rem (16px) / Regular / Primary content
  - Default: 0.875rem (14px) / Regular / Secondary content, table data
  - Small: 0.75rem (12px) / Regular / Labels, captions
- **UI Elements:**
  - Buttons: 0.875rem / Medium / All button text
  - Input Labels: 0.875rem / Medium / Form labels
  - Table Headers: 0.75rem / Bold / Uppercase, letter-spacing: 0.5px

**Line Heights:**
- Headings: 1.2
- Body: 1.5
- Compact (tables/lists): 1.4

---

## Layout System

**Spacing Units:** Tailwind scale - consistently use 2, 4, 6, 8, 12, 16, 20, 24  
- **Micro spacing** (within components): 2, 4
- **Component spacing** (padding, gaps): 6, 8, 12
- **Section spacing** (between major elements): 16, 20, 24

**Grid System:**
- **Containers:** max-w-7xl with px-4 md:px-6 lg:px-8
- **Content Areas:** max-w-6xl for forms and detailed views
- **Data Tables:** Full width within container (w-full)

**Responsive Breakpoints:**
- Mobile: < 640px (single column)
- Tablet: 640px - 1024px (2 columns where appropriate)
- Desktop: > 1024px (multi-column layouts, side navigation)

---

## Navigation Structure

**Admin Navigation:**
Sidebar navigation (collapsed on mobile, expandable on desktop)
- Width: 16rem (256px) expanded, 4rem (64px) collapsed
- Top navigation bar: h-16 with logo, admin toggle, theme toggle, user profile
- Sidebar items: py-3 px-4 with icons (24px) and labels
- Nested items: pl-12 for sub-navigation

**Staff Navigation:**
Same structure with limited menu items based on permissions

**Navigation Patterns:**
- Active state: Distinct visual treatment with left border accent
- Hover state: Subtle background change
- Icon + text layout with 3-unit gap
- Collapsible sections with chevron indicators

---

## Component Library

### Data Display Components

**Tables:**
- Header row: sticky positioning, elevated appearance
- Row height: py-4 for comfortable scanning
- Cell padding: px-6 for breathing room
- Zebra striping for alternating rows
- Hover state on rows to show interactivity
- Sort indicators in headers (arrows)
- Pagination: 10/25/50/100 rows with page numbers

**Cards:**
- Standard padding: p-6
- Border radius: rounded-lg
- Subtle elevation (shadow-sm)
- Header section (if applicable): pb-4 with border-b
- Content section: pt-4
- Action footer: pt-4 with border-t

**Product Cards:**
- Aspect ratio: 4:3 for product images
- Image container: rounded-t-lg
- Content padding: p-4
- Price display: text-lg / Bold
- Add to cart button: full width at bottom

**Lists:**
- Item height: min-h-16 for touch targets
- Item padding: px-4 py-3
- Dividers between items
- Leading icons/images: 40px × 40px

### Forms & Inputs

**Form Layout:**
- Label above input (not inline)
- Input fields: h-10 (40px) for comfortable tapping
- Field spacing: space-y-6 between fields
- Group related fields with mb-8 separation
- Required field indicators: asterisk after label
- Helper text: mt-1 below input
- Error messages: mt-1 with icon

**Input Types:**
- Text inputs: border, rounded-md, px-3
- Dropdowns: chevron-down icon, same height as text inputs
- Checkboxes: 20px × 20px with label spacing of 3 units
- Radio buttons: Same sizing as checkboxes
- File uploads: Dropzone area with min-h-32

**Buttons:**
- Primary actions: px-6 py-2.5, rounded-md, font-medium
- Secondary actions: Same sizing with outline variant
- Icon buttons: 40px × 40px, rounded-full
- Button groups: gap-3 between buttons
- Loading state: spinner icon with text

### Modals & Overlays

**Modal Dialogs:**
- Max width: max-w-2xl for forms, max-w-4xl for content
- Padding: p-6
- Header: pb-4 with close button (top-right)
- Content: py-4
- Footer: pt-4 with action buttons (right-aligned)
- Backdrop: semi-transparent overlay

**Drawers (Side Panels):**
- Width: 24rem (384px) for detail views
- Full height
- Slide-in animation from right
- Same padding structure as modals

**Toasts/Notifications:**
- Position: Fixed top-right with 4-unit spacing from edges
- Width: max-w-md
- Auto-dismiss after 5 seconds
- Dismiss button always visible
- Stack multiple toasts with 3-unit gap

### Search & Filters

**Search Bar:**
- Height: h-10
- Icon prefix (magnifying glass)
- Full width on mobile, max-w-md on desktop
- Dropdown results: max-h-96 with scroll

**Filter Panel:**
- Collapsible sections with chevron indicators
- Checkbox groups: space-y-2
- Apply/Clear buttons at bottom
- Mobile: Full-screen overlay
- Desktop: Side panel or dropdown

**View Toggle:**
- Card/List icons
- Button group pattern
- Active state clearly indicated

---

## Dashboard Layouts

**Stat Cards:**
- Grid: grid-cols-1 md:grid-cols-2 lg:grid-cols-4
- Height: min-h-24
- Large number display: text-3xl / Bold
- Label below: text-sm
- Optional trend indicator (arrow + percentage)

**Data Widgets:**
- Minimum height: min-h-80 for charts
- Padding: p-6
- Title area: pb-4
- Full-bleed charts (negative margin technique)

**Activity Feed:**
- Timeline layout with connecting lines
- Avatar/icon: 32px × 32px
- Timestamp: text-sm on right
- Item spacing: py-4

---

## Inventory & Storage Components

**Storage Room Hierarchy:**
- Visual representation: nested cards
- Shelf layout: grid display with labels
- Bin indicators: small cards with counts
- QR code display: 128px × 128px centered

**Product Variants:**
- Swatch circles: 32px diameter for colors
- Image thumbnails: 48px × 48px for finishes
- Selection state: border accent + checkmark

---

## Responsive Behavior

**Mobile (< 640px):**
- Single column layouts
- Bottom navigation for primary actions
- Collapsible filters as full-screen overlay
- Hamburger menu for sidebar
- Larger touch targets (min 44px)

**Tablet (640px - 1024px):**
- 2-column grid for cards
- Condensed sidebar (icon only with tooltips)
- Side-by-side form fields where logical

**Desktop (> 1024px):**
- Multi-column data tables
- Persistent sidebar navigation
- Hover interactions enabled
- Keyboard shortcuts supported

---

## Accessibility Standards

- Focus indicators: 2px outline with 2px offset
- Skip navigation links
- ARIA labels on icon-only buttons
- Form field associations (label + input id)
- Keyboard navigation: Tab, Enter, Escape patterns
- Screen reader announcements for dynamic content

---

## Images

**Product Images:**
- Hero sections for product details: 16:9 ratio, full-width
- Product thumbnails in catalog: 4:3 ratio, 200px × 150px
- Variant option images: 48px × 48px square
- Vendor logos: max-h-12 with auto width

**Placeholder Images:**
- Use consistent placeholder graphics for missing product images
- Icon-based placeholders for empty states

**Image Treatment:**
- Rounded corners: rounded-lg for cards, rounded-md for inline
- Object-fit: cover for consistent sizing
- Loading state: skeleton shimmer animation
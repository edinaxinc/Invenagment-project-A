# Property Management Procurement System

## Overview

A comprehensive procurement and inventory management system for a property management company with 20 properties. The system handles product requests, vendor management, inventory tracking, and order processing with role-based access controls.

## Project Status

**Current Phase:** Prompt 1 - Project Foundation Setup (Complete)

### Completed Features
- React frontend with Tailwind CSS and Shadcn UI
- PostgreSQL database with Drizzle ORM
- Replit Auth integration (Google, GitHub, X, Apple, email/password)
- Light/Dark mode theme support
- Component folder structure following README architecture
- Basic landing and home pages

### Upcoming Phases
- Prompt 2: Complete user/auth system (roles, permissions, property assignment)
- Prompt 3: Complete navigation layout (sidebar, headers, role-based menus)
- Prompt 4: Complete Products section (catalog, variants, vendors, bundles)
- Prompt 5: Complete Properties & Units section
- Prompt 6: Complete Orders section (workflow, approvals, POs)
- Prompt 7: Complete Inventory section (storage, QR codes, withdrawals)
- Prompt 8: Complete Dashboard, Reports, Alerts, Users, Settings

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

## Project Architecture

```
/client/src
  /components
    /common       # Reusable UI components (ProductCard, SearchWindow, etc.)
    /products     # Product catalog components
    /inventory    # Inventory management components
    /orders       # Order workflow components
    /admin        # Admin-specific components
    /staff        # Staff-specific components
    /ui           # Shadcn UI primitives
  /contexts       # React contexts (Theme, Auth, Permissions, Cart)
  /hooks          # Custom React hooks
  /lib            # Utilities and query client
  /pages          # Route pages

/server
  /replit_integrations/auth  # Replit Auth module (DO NOT MODIFY)
  db.ts           # Database connection
  routes.ts       # API routes
  storage.ts      # Storage interface
  index.ts        # Express server

/shared
  /models         # Drizzle schemas
  schema.ts       # Main schema exports
```

## User Preferences

- **Design System**: Material Design with Enterprise Dashboard principles
- **Font**: Inter (primary)
- **Theme**: Light/Dark mode toggle
- **Responsive**: Mobile, tablet, desktop, laptop optimized
- **Accessibility**: Non-tech-savvy user friendly, idiot-proof design

## Technical Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI, Wouter, TanStack Query
- **Backend**: Express.js, TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit OpenID Connect
- **Session**: PostgreSQL-backed sessions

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

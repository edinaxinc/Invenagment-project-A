## PROMPT 2: Complete Authentication System, Users, Settings & Permission Groups

```
Now build the authentication system, user management, settings, and permission groups. When this prompt is done:
- Admin can log in and access 3 sections: Settings, Permission Groups, Users
- Staff sees a blank page (navigation layout comes in Prompt 3)
- The complete authentication flow works as described below

IMPORTANT: Reference the README for development standards. Build reusable components.

---

**PART 1: AUTHENTICATION FLOW**

**Landing Page Logic:**

1. Check if an admin account exists in the database:
   - If NO admin exists: Show landing page with "Get Started" button
   - If admin EXISTS: Show landing page with only "Sign In" button (hide signup)

2. When "Get Started" is clicked (first-time setup):
   - User signs up using Replit's authentication (Google login)
   - After successful auth, check if we got the user's name
   - If name is missing: Show modal "Enter your first and last name" with two input fields
   - Save user with role = "admin"
   - Set database flag: system_initialized = true
   - Redirect to admin dashboard

**Sign In Flow (after admin exists):**

When user clicks "Sign In":

1. User authenticates with Replit auth (enters email/password or Google)

2. After authentication, check if email exists in users table:
   
   **If email EXISTS in users table:**
   - Log them in
   - Redirect based on role (admin → admin sections, staff → blank page for now)
   
   **If email does NOT exist in users table:**
   - Show Step 1: Modal with "Enter your first and last name" (two fields)
   - Show Step 2: Modal with "Create your password" (password + confirm password)
   - Show Step 3: Modal with "Enter invitation code" (single input field)
   - Validate invitation code against the system's invitation code
   - If code is WRONG: Show error "Invalid invitation code. Please contact your administrator."
   - If code is CORRECT: Create user with role = "staff", redirect to blank page

**Forgot Password:**
- On login page, show "Forgot Password?" link
- When clicked, show message: "Coming soon. Please contact your administrator to reset your password."

---

**PART 2: DATABASE TABLES**

Create these tables:

```sql
-- System settings (single row)
system_settings:
  id
  company_name (string)
  company_email (string)
  company_logo_url (string, nullable)
  theme_color (string, default: "#6366f1" - purple)
  invitation_code (string, auto-generate random 8-character code on first admin creation)
  system_initialized (boolean, default: false)
  created_at
  updated_at

-- Users
users:
  id
  first_name (string)
  last_name (string)
  email (string, unique)
  password (string, hashed)
  role (string: "admin" or "staff")
  property_ids (array of property IDs, nullable - for future use)
  permission_group_id (foreign key, nullable)
  individual_permissions (JSON object, nullable - for future use)
  is_one_time_password (boolean, default: false)
  is_deleted (boolean, default: false)
  created_at
  updated_at

-- Permission Groups (structure only, functionality comes later)
permission_groups:
  id
  name (string)
  description (string, nullable)
  permissions (JSON object - will store permission key-value pairs)
  is_deleted (boolean, default: false)
  created_at
  updated_at

```

NOTE: Properties table will be created in Prompt 5. Until then, the "Assign Properties" feature in Users will show "No properties available yet."

---

**PART 3: ADMIN SECTIONS**

After admin logs in, they see a simple temporary layout with 3 sections (sidebar navigation comes in Prompt 3, so for now just use tabs or simple nav):

**Section 1: Settings**

Full-width form with these fields:

| Field | Type | Details |
|-------|------|---------|
| Company Name | Text input | Required, placeholder: "Enter company name" |
| Company Email | Email input | Required, placeholder: "contact@company.com" |
| Company Logo | Two options side by side: 1) Text input for image URL, 2) File upload button. Show logo preview below (150x150px) |
| Theme Color | Color picker input | Default: #6366f1. When changed, update the primary color throughout the app (buttons, links, active states, etc.) |

- "Save Settings" button at bottom
- Show toast notification on save: "Settings saved successfully"

**Section 2: Permission Groups**

This section shows placeholder UI since actual permissions aren't built yet:

- Header: "Permission Groups"
- Subheader: "Create reusable permission templates to quickly assign to users"

- "Add Permission Group" button (opens modal):
  - Group Name (text input, required)
  - Description (textarea, optional)
  - Permissions section shows message: "Permission options coming soon. Permissions will be available once system features are built."
  - Save / Cancel buttons

- List of permission groups (table or cards):
  - Columns: Name, Description, Users Count (show 0 for now), Actions (Edit, Delete)
  - If no groups: Show empty state "No permission groups created yet"

- Delete confirmation: "Are you sure you want to delete this permission group?"

**Section 3: Users**

**Two Tabs at top:** "Assigned" | "Unassigned"

**Above tabs, right side:**
- "Invitation Code" display box showing current code with:
  - Copy button (copies code to clipboard, shows toast "Code copied!")
  - Regenerate button (confirmation: "Are you sure? Old code will stop working." → generates new 8-char code)

- "Add User" button

**Assigned Tab:**
Shows users who have at least one property assigned (property_ids is not empty)

Table columns:
| Name | Email | Properties | Permission Group | Actions |
|------|-------|------------|------------------|---------|
| John Smith | john@email.com | Downtown Apartments, Riverside Complex | Property Manager | Edit, Reset Password, Delete |

- If no assigned users: "No users with assigned properties"

**Unassigned Tab:**
Shows users who have NO properties assigned (property_ids is empty or null)

Table columns:
| Name | Email | Permission Group | Created | Actions |
|------|-------|------------------|---------|---------|
| Jane Doe | jane@email.com | None | Dec 23, 2025 | Assign, Edit, Delete |

- "Assign" button opens property assignment modal
- If no unassigned users: "All users have been assigned to properties"

**Add User Modal:**

| Field | Type | Details |
|-------|------|---------|
| First Name | Text input | Required |
| Last Name | Text input | Required |
| Email | Email input | Required, must be unique |
| Password | Password input | Required, show/hide toggle, minimum 8 characters |
| Confirm Password | Password input | Must match password |
| One-time password | Checkbox | Label: "Require user to change password on first login" |

- Save / Cancel buttons
- On save: Create user with role = "staff", show toast "User created successfully"
- If email already exists: Show error "A user with this email already exists"

**Edit User Modal:**

Same fields as Add User, plus:

| Field | Type | Details |
|-------|------|---------|
| Role | Dropdown | "Admin" or "Staff" (only show if current user is admin) |
| Assigned Properties | Multi-select dropdown | List of all properties, can select multiple |
| Permission Group | Dropdown | List of permission groups + "None" option |
| Individual Permissions | Section header | Shows message: "Individual permission overrides coming soon" |

- Save / Cancel buttons
- On save: Show toast "User updated successfully"

**Reset Password (from Actions menu):**

Opens modal:
- Header: "Reset Password for [User Name]"
- New Password input (with show/hide toggle)
- Confirm Password input
- Checkbox: "Require user to change password on first login"
- Reset / Cancel buttons
- On reset: Show toast "Password reset successfully"

**Delete User:**
- Confirmation modal: "Are you sure you want to delete [User Name]? This action can be undone from Settings > Deleted Items."
- Soft delete (set is_deleted = true)
- Show toast "User deleted"

**Assign Properties Modal (from Unassigned tab):**
- Header: "Assign Properties to [User Name]"
- If NO properties exist yet: Show message "No properties available yet. Properties will be available after the Properties & Units section is built."
- If properties exist: Multi-select dropdown of all properties, must select at least one
- Assign / Cancel buttons
- On assign: User moves from Unassigned to Assigned tab, show toast "Properties assigned successfully"

---

**PART 4: STAFF VIEW**

When a staff user logs in:
- Show a simple page with message: "Welcome, [First Name]! The system is being set up. Please check back soon."
- No navigation, no sections (layout comes in Prompt 3)

---

**PART 5: THEME COLOR IMPLEMENTATION**

When admin changes the theme color in Settings:
- Store the hex color in system_settings.theme_color
- Apply this color as the primary color throughout the app:
  - Primary buttons background
  - Links
  - Active navigation items
  - Focus states on inputs
  - Any accent colors
- Use CSS variables for easy updating:
  ```css
  :root {
    --primary-color: #6366f1; /* Default, updated from database */
  }
  ```
- Color should persist across page refreshes (load from database on app init)

---

**PART 6: REUSABLE COMPONENTS TO BUILD**

1. **Modal** - Reusable modal component with header, body, footer slots
2. **Toast** - Notification system for success/error messages
3. **ConfirmDialog** - "Are you sure?" confirmation modals
4. **DataTable** - Sortable, filterable table component
5. **FormInput** - Text, email, password inputs with validation
6. **ColorPicker** - Color selection input
7. **MultiSelect** - Dropdown with multiple selection
8. **FileUpload** - File upload with preview

---

**AFTER THIS PROMPT IS COMPLETE:**

- [ ] First user can sign up and becomes admin
- [ ] After admin exists, signup is hidden, only sign-in shows
- [ ] New users (not in system) must enter name, password, and invitation code
- [ ] Existing users can sign in normally
- [ ] Admin sees 3 sections: Settings, Permission Groups, Users
- [ ] Settings: Company name, email, logo (URL or upload), theme color picker all work
- [ ] Theme color changes apply throughout the app
- [ ] Permission Groups: Can create/edit/delete groups (permissions placeholder for now)
- [ ] Users: Two tabs (Assigned/Unassigned) work correctly
- [ ] Users: Can add, edit, delete users
- [ ] Users: Can reset user passwords
- [ ] Users: Invitation code displays, can copy and regenerate
- [ ] Users: Can assign properties to users
- [ ] Staff sees welcome message only (blank page, no navigation)
- [ ] Forgot password shows "Coming soon" message
- [ ] All delete actions are soft delete with confirmation
- [ ] Toast notifications appear for all actions

Build this completely. The authentication and user management should be production-ready.
```

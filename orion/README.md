# Callisto - WorkExplorerr Admin Dashboard

Admin dashboard for WorkExplorerr freelancing marketplace.

## Features

- **Dashboard** - Overview statistics, recent activity
- **User Management** - View, suspend, lock, unlock, change roles
- **Project Moderation** - Approve/reject pending projects, suspend, force close
- **Dispute Management** - Assign, resolve, escalate disputes
- **Audit Logs** - Track all administrative actions

## Tech Stack

- Angular 18+
- NgRx Signals (state management)
- SCSS (styling)
- NX (build tooling)
- pnpm (package manager)

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm start
```

Navigate to `http://localhost:4200/`

### Build

```bash
pnpm build:prod
```

## Project Structure

```
src/
├── app/
│   ├── config/           # Configuration services
│   ├── core/
│   │   ├── guards/       # Route guards (admin, superAdmin)
│   │   ├── layout/       # Admin shell layout
│   │   ├── services/     # Core services (auth, API, notifications)
│   │   ├── state/        # NgRx auth state
│   │   └── enums/        # Shared enums
│   ├── shared/
│   │   └── ui/
│   │       ├── atoms/    # Button, Input, Badge
│   │       └── molecules/# DataTable, StatCard, FilterBar, ActionMenu
│   ├── features/
│   │   ├── auth/         # Login
│   │   ├── dashboard/    # Dashboard stats
│   │   ├── users/        # User management
│   │   ├── projects/     # Project moderation
│   │   ├── disputes/     # Dispute handling
│   │   └── audit-logs/   # Audit log viewer
│   ├── app.routes.ts
│   ├── app.config.ts
│   └── app.component.ts
├── environments/
└── styles.scss
```

## Security

- Role-based access (ADMIN, SUPER_ADMIN)
- Cookie-based authentication with httpOnly cookies
- Session restoration on page load
- Audit logging for all admin actions

## Deployment

Configured for Azure Static Web Apps. See `staticwebapp.config.json` for configuration.

Recommended: Deploy to subdomain `admin.workexplorerr.com`

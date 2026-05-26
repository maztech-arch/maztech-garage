# Maztech Garage Management System - Technical Documentation

## 📋 Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Database Schema](#database-schema)
3. [API Documentation](#api-documentation)
4. [Frontend Components](#frontend-components)
5. [Development Setup](#development-setup)
6. [Testing](#testing)
7. [Deployment](#deployment)

---

## Architecture Overview

### Technology Stack
- **Frontend**: React 19 + Tailwind CSS 4 + TypeScript
- **Backend**: Express 4 + tRPC 11 + Node.js
- **Database**: MySQL/TiDB
- **Authentication**: Manus OAuth
- **Testing**: Vitest
- **Build Tool**: Vite

### Project Structure
```
maztech-garage/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── pages/         # Page components (Dashboard, Customers, etc.)
│   │   ├── components/    # Reusable UI components
│   │   ├── lib/           # Utilities and helpers
│   │   ├── App.tsx        # Main app component
│   │   └── index.css      # Global styles
│   └── index.html
├── server/                # Backend Node.js application
│   ├── routers.ts         # tRPC procedure definitions
│   ├── db.ts              # Database query helpers
│   ├── storage.ts         # File storage helpers
│   └── _core/             # Core infrastructure
├── drizzle/               # Database schema and migrations
│   ├── schema.ts          # Table definitions
│   └── migrations/        # Migration SQL files
├── shared/                # Shared types and constants
├── tests/                 # Test files
└── package.json
```

---

## Database Schema

### Tables Overview

#### 1. users
Core authentication table (managed by template)
```sql
- id: int (PK, auto-increment)
- openId: varchar (unique, from Manus OAuth)
- name: text
- email: varchar
- loginMethod: varchar
- role: enum ('user', 'admin')
- createdAt: timestamp
- updatedAt: timestamp
- lastSignedIn: timestamp
```

#### 2. customers
Customer information
```sql
- id: int (PK, auto-increment)
- customerCode: varchar (unique, format: CUST-YYYY-XXXXX)
- customerName: text (not null)
- phone: varchar (not null)
- email: varchar
- address: text
- taxId: varchar
- status: enum ('active', 'inactive')
- createdAt: timestamp
- updatedAt: timestamp
```

#### 3. vehicles
Vehicle information
```sql
- id: int (PK, auto-increment)
- customerId: int (FK -> customers.id)
- licensePlate: varchar (unique, not null)
- brand: varchar (not null)
- model: varchar (not null)
- year: int (not null)
- color: varchar
- mileage: int
- vin: varchar
- createdAt: timestamp
- updatedAt: timestamp
```

#### 4. jobs
Job orders (repair work orders)
```sql
- id: int (PK, auto-increment)
- jobNumber: varchar (unique, format: JOB-YYYY-XXXXX)
- customerId: int (FK -> customers.id)
- vehicleId: int (FK -> vehicles.id)
- problemDescription: text (not null)
- status: enum ('received', 'in_progress', 'waiting_parts', 'waiting_approval', 'inspection', 'completed', 'ready_delivery', 'delivered')
- paymentStatus: enum ('pending', 'partial', 'paid', 'overdue')
- dueDate: datetime
- completedDate: datetime
- totalSell: decimal (calculated)
- totalCost: decimal (calculated)
- grossProfit: decimal (calculated)
- gpPercent: decimal (calculated)
- createdAt: timestamp
- updatedAt: timestamp
```

#### 5. job_items
Line items for jobs (labor, parts, discounts)
```sql
- id: int (PK, auto-increment)
- jobId: int (FK -> jobs.id)
- itemType: enum ('labor', 'part', 'discount')
- description: text (not null)
- quantity: decimal (not null)
- unitPrice: decimal (not null)
- totalPrice: decimal (calculated)
- costPrice: decimal
- createdAt: timestamp
- updatedAt: timestamp
```

#### 6. parts
Inventory/parts management
```sql
- id: int (PK, auto-increment)
- partCode: varchar (unique)
- partName: varchar (not null)
- costPrice: decimal (not null)
- sellPrice: decimal (not null)
- category: varchar (not null)
- stockQty: int (not null)
- minStockQty: int
- unit: varchar
- supplier: varchar
- remark: text
- createdAt: timestamp
- updatedAt: timestamp
```

#### 7. appointments
Appointment scheduling
```sql
- id: int (PK, auto-increment)
- customerId: int (FK -> customers.id)
- vehicleId: int (FK -> vehicles.id)
- appointmentDate: datetime (not null)
- description: text
- status: enum ('scheduled', 'completed', 'cancelled')
- createdAt: timestamp
- updatedAt: timestamp
```

#### 8. cashflow
Income and expense tracking
```sql
- id: int (PK, auto-increment)
- type: enum ('income', 'expense')
- category: varchar (not null)
- description: text
- amount: decimal (not null)
- paymentMethod: varchar
- referenceId: int (FK to jobs.id or null)
- createdAt: timestamp
- updatedAt: timestamp
```

#### 9. audit_logs
Change tracking for audit purposes
```sql
- id: int (PK, auto-increment)
- userId: int (FK -> users.id)
- action: varchar (not null)
- tableName: varchar (not null)
- recordId: int
- oldValue: json
- newValue: json
- createdAt: timestamp
```

#### 10. settings
System configuration
```sql
- id: int (PK, auto-increment)
- shopName: varchar
- reservePercent: decimal
- partnerPercent: decimal
- rentCost: decimal
- mechanicSalary: decimal
- utilitiesCost: decimal
- receiveAccount: text
- paymentAccount: text
- updatedAt: timestamp
```

---

## API Documentation

### tRPC Routers

#### 1. customers Router
```typescript
// List all customers
customers.list() -> Customer[]

// Get customer by ID
customers.get({ customerId: number }) -> Customer

// Create new customer
customers.create({
  customerCode: string
  customerName: string
  phone: string
  email?: string
  address?: string
  taxId?: string
  status: 'active' | 'inactive'
}) -> Customer

// Update customer
customers.update({
  customerId: number
  customerName?: string
  phone?: string
  email?: string
  address?: string
  taxId?: string
  status?: 'active' | 'inactive'
}) -> Customer

// Delete customer
customers.delete({ customerId: number }) -> { success: boolean }
```

#### 2. vehicles Router
```typescript
// List all vehicles
vehicles.list() -> Vehicle[]

// Get vehicle by ID
vehicles.get({ vehicleId: number }) -> Vehicle

// Create new vehicle
vehicles.create({
  customerId: number
  licensePlate: string
  brand: string
  model: string
  year: number
  color?: string
  mileage?: number
  vin?: string
}) -> Vehicle

// Update vehicle
vehicles.update({
  vehicleId: number
  licensePlate?: string
  brand?: string
  model?: string
  year?: number
  color?: string
  mileage?: number
  vin?: string
}) -> Vehicle

// Delete vehicle
vehicles.delete({ vehicleId: number }) -> { success: boolean }
```

#### 3. jobs Router
```typescript
// List all jobs
jobs.list() -> Job[]

// Get job by ID
jobs.get({ jobId: number }) -> Job

// Create new job
jobs.create({
  customerId: number
  vehicleId: number
  problemDescription: string
  dueDate: Date
  status: JobStatus
  paymentStatus: PaymentStatus
}) -> Job

// Update job
jobs.update({
  jobId: number
  problemDescription?: string
  dueDate?: Date
  status?: JobStatus
  paymentStatus?: PaymentStatus
}) -> Job

// Update job status
jobs.updateStatus({
  jobId: number
  status: JobStatus
}) -> Job

// Delete job
jobs.delete({ jobId: number }) -> { success: boolean }
```

#### 4. jobItems Router
```typescript
// List items for a job
jobItems.list({ jobId: number }) -> JobItem[]

// Create job item
jobItems.create({
  jobId: number
  itemType: 'labor' | 'part' | 'discount'
  description: string
  quantity: number
  unitPrice: number
  costPrice?: number
}) -> JobItem

// Update job item
jobItems.update({
  itemId: number
  description?: string
  quantity?: number
  unitPrice?: number
  costPrice?: number
}) -> JobItem

// Delete job item
jobItems.delete({ itemId: number }) -> { success: boolean }
```

#### 5. parts Router
```typescript
// List all parts
parts.list() -> Part[]

// Get part by ID
parts.get({ partId: number }) -> Part

// Create new part
parts.create({
  partCode?: string
  partName: string
  costPrice: string
  sellPrice: string
  category: string
  stockQty: number
  minStockQty: number
  unit: string
  supplier?: string
  remark?: string
}) -> Part

// Update part
parts.update({
  partId: number
  partName?: string
  costPrice?: string
  sellPrice?: string
  category?: string
  minStockQty?: number
  unit?: string
  supplier?: string
  remark?: string
}) -> Part

// Adjust stock
parts.adjustStock({
  partId: number
  quantity: number
}) -> Part

// Delete part
parts.delete({ partId: number }) -> { success: boolean }
```

#### 6. dashboard Router
```typescript
// Get KPIs
dashboard.getKPIs() -> {
  todayIncome: number
  todayExpense: number
  monthIncome: number
  monthExpense: number
  overdueJobs: number
  lowStockParts: number
  newCustomers: number
}

// Get dashboard data
dashboard.getDashboardData() -> {
  recentJobs: Job[]
  topExpenses: Expense[]
  cashFlowData: CashFlowData[]
  repairTypeDistribution: RepairType[]
  monthlyMetrics: MonthlyMetric[]
}
```

#### 7. settings Router
```typescript
// Get settings
settings.get() -> Settings

// Update settings
settings.update({
  shopName?: string
  reservePercent?: string
  partnerPercent?: string
  rentCost?: string
  mechanicSalary?: string
  utilitiesCost?: string
  receiveAccount?: string
  paymentAccount?: string
}) -> Settings
```

---

## Frontend Components

### Page Components
- **Dashboard.tsx**: Main dashboard with KPIs and charts
- **Customers.tsx**: Customer management
- **Vehicles.tsx**: Vehicle management
- **Jobs.tsx**: Job order management
- **Parts.tsx**: Parts/inventory management
- **Invoices.tsx**: Invoice management
- **Expenses.tsx**: Expense tracking
- **Reports.tsx**: Reports and analytics
- **Settings.tsx**: System settings

### Layout Components
- **MaztechLayout.tsx**: Main layout with sidebar navigation
- **DashboardLayout.tsx**: Template-provided dashboard layout

### UI Components
- shadcn/ui components (Button, Card, Dialog, Table, etc.)
- Custom Maztech Design System styling

---

## Development Setup

### Prerequisites
- Node.js 22.13.0+
- pnpm 10.4.1+
- MySQL/TiDB database

### Installation
```bash
# Install dependencies
pnpm install

# Setup environment variables
# Copy .env.example to .env and fill in values

# Generate database migrations
pnpm drizzle-kit generate

# Apply migrations
pnpm drizzle-kit migrate

# Start development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

### Environment Variables
```
DATABASE_URL=mysql://user:password@localhost:3306/maztech_garage
JWT_SECRET=your-secret-key
VITE_APP_ID=your-app-id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
```

---

## Testing

### Running Tests
```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test --watch

# Run specific test file
pnpm test server/api.test.ts
```

### Test Files
- `server/auth.logout.test.ts`: Authentication tests
- `server/api.test.ts`: API endpoint tests

### Writing Tests
Tests use Vitest with mock context:
```typescript
import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

describe("Feature", () => {
  it("should do something", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.feature.action();
    expect(result).toBeDefined();
  });
});
```

---

## Deployment

### Build Process
```bash
# Build frontend
pnpm build

# Build backend
pnpm build

# Combined build creates dist/ directory
```

### Deployment Steps
1. Ensure database migrations are applied
2. Set environment variables in production
3. Build the application
4. Start the production server with `pnpm start`

### Cloud Run Deployment
- Uses Node.js runtime
- Single process on port 3000
- Automatic scaling with min-instances=0
- 180s request timeout

---

## Key Features Implementation

### Job Number Generation
Job numbers are generated in format `JOB-YYYY-XXXXX`:
- YYYY: Current year
- XXXXX: Sequential 5-digit number (00001, 00002, etc.)

### Stock Management
- Automatic stock adjustment when parts are used in jobs
- Low stock alerts when quantity < minStockQty
- Stock history tracking in audit logs

### Financial Calculations
- Gross Profit = Total Sell - Total Cost
- GP% = (Gross Profit / Total Sell) × 100
- Monthly metrics calculated from cashflow entries

### Audit Logging
All changes are logged with:
- User ID
- Action type
- Table name
- Record ID
- Old and new values
- Timestamp

---

## Performance Considerations

### Database Optimization
- Indexes on frequently queried columns (customerId, vehicleId, jobId)
- Pagination for large result sets
- Efficient query helpers in server/db.ts

### Frontend Optimization
- React Query for caching and synchronization
- Lazy loading of pages
- Optimistic updates for better UX
- Tailwind CSS for minimal CSS bundle

### Caching Strategy
- Browser cache for static assets
- React Query cache for API responses
- Session storage for temporary data

---

## Security Considerations

### Authentication
- Manus OAuth for secure authentication
- Session cookies with secure flags
- CSRF protection via tRPC

### Data Protection
- SQL parameterization to prevent injection
- Input validation on frontend and backend
- Role-based access control (admin/user)

### Best Practices
- Never expose sensitive data in logs
- Validate all user inputs
- Use HTTPS in production
- Keep dependencies updated

---

## Troubleshooting

### Common Issues

**Database Connection Error**
- Check DATABASE_URL in .env
- Verify database is running
- Check network connectivity

**Build Errors**
- Clear node_modules: `rm -rf node_modules pnpm-lock.yaml`
- Reinstall: `pnpm install`
- Check TypeScript: `pnpm check`

**Tests Failing**
- Ensure database is available
- Check mock context setup
- Review error messages in test output

---

## Contributing

### Code Style
- Use TypeScript for type safety
- Follow existing code patterns
- Use descriptive variable names
- Add comments for complex logic

### Commit Messages
- Use conventional commits format
- Example: `feat: add customer search functionality`

### Pull Requests
- Include description of changes
- Add tests for new features
- Update documentation as needed

---

**Version**: 1.0.0  
**Last Updated**: 25 May 2026  
**Maintainer**: Maztech Development Team

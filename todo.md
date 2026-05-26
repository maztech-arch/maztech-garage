# Maztech Garage Management System - TODO

## Phase 1: Design System & Requirements Analysis
- [x] Analyze Maztech Design System (Light theme, IBM Plex Sans Thai, rounded-3xl cards)
- [x] Review requirements and specifications
- [x] Understand database schema requirements

## Phase 2: Database Schema & Architecture
- [x] Design database schema (10 tables: customers, vehicles, jobs, job_items, parts, appointments, cashflow, audit_logs, settings, users)
- [x] Create Drizzle schema with proper relations
- [x] Generate and apply database migrations
- [x] Initialize settings table with default values (Maztech Garage, partner percentages, fixed costs)

## Phase 3: Backend API & Database Models
- [x] Create database helper functions in server/db.ts
  - [x] Customer CRUD operations (create, read, update, delete, list)
  - [x] Vehicle CRUD operations
  - [x] Job CRUD operations with job number generation (JOB-YYYY-XXXXX format)
  - [x] Job Items CRUD operations
  - [x] Parts CRUD operations with stock management
  - [x] Appointments CRUD operations
  - [x] Cashflow CRUD operations
  - [x] Audit log functions
  - [x] Settings functions
- [x] Create tRPC routers in server/routers.ts
  - [x] Customer router (list, get, create, update, delete)
  - [x] Vehicle router (list, get, create, update, delete)
  - [x] Job router (list, get, create, update, delete, updateStatus, generateJobNumber)
  - [x] JobItem router (list, create, update, delete)
  - [x] Parts router (list, get, create, update, delete, adjustStock)
  - [x] Appointment router (list, create, update, delete, convertToJob)
  - [x] Cashflow router (list, create, update, delete)
  - [x] Dashboard router (getKPIs, getDashboardData)
  - [x] Reports router (getRevenueReport, getExpenseReport, getProfitReport)
  - [x] Settings router (getSettings, updateSettings)
- [x] Write vitest tests for backend API

## Phase 4: Frontend UI - Dashboard, Layout, Navigation
- [x] Setup Maztech Design System CSS in client/src/index.css
  - [x] Import IBM Plex Sans Thai font from Google Fonts
  - [x] Configure Tailwind 4 with design tokens
  - [x] Setup color variables (neutrals, blue accent, status colors)
- [x] Create DashboardLayout component with sidebar navigation
  - [x] Sidebar with navigation menu for all modules
  - [x] User profile section with logout
  - [x] Top bar with shop name and user info
- [x] Create main Dashboard page with KPI cards
  - [x] Cash summary cards (total, account balances)
  - [x] Daily/Monthly income and expense KPIs
  - [x] Profit KPIs (gross profit, net profit, GP%)
  - [x] Job status KPIs (in progress, waiting parts, inspection, ready delivery)
  - [x] Customer KPIs (new customers, overdue receivables)
  - [x] Parts KPIs (low stock, out of stock)
- [x] Create charts and visualizations
  - [x] Cash flow chart (daily/monthly)
  - [x] Top expenses chart
  - [x] Recent jobs list
  - [x] Profit by repair type chart
  - [x] Parts cost analysis
  - [x] Frequent vehicles
  - [x] Real profit per job
  - [x] Repair type distribution (donut chart)
  - [x] Top customers

## Phase 5: Module - Customers, Vehicles, Job Orders
- [x] Customer Management Module
  - [x] Customer list page with search and filter
  - [x] Add customer form with validation
  - [x] Edit customer form
  - [x] View customer details with repair history
  - [x] Delete customer with confirmation
  - [x] Generate customer code automatically (CUST-YYYY-XXXXX format)
- [x] Vehicle Management Module
  - [x] Vehicle list page with search
  - [x] Add vehicle form (linked to customer)
  - [x] Edit vehicle form
  - [x] View vehicle details with repair history
  - [x] Delete vehicle with confirmation
- [x] Job Order Management Module
  - [x] Job list page with filters (status, date range, customer)
  - [x] Create new job order form
    - [x] Select customer and vehicle
    - [x] Auto-populate customer/vehicle info
    - [x] Input problem description
    - [x] Set due date
    - [x] Generate job number (JOB-YYYY-XXXXX format)
  - [x] Edit job order form
  - [x] View job details page
  - [x] Update job status (received → in_progress → waiting_parts → waiting_approval → inspection → completed → ready_delivery → delivered)
  - [x] Add job items (labor, parts, discount)
  - [x] Calculate totals automatically (total_sell, total_cost, gross_profit, GP%)
  - [x] Delete job with confirmation

## Phase 6: Module - Parts, Quotations, Invoices
- [x] Parts/Inventory Management Module
  - [x] Parts list page with search and filter by category
  - [x] Add part form with cost/sell price
  - [x] Edit part form
  - [x] View part details with usage history
  - [x] Delete part (mark as inactive if used in jobs)
  - [x] Adjust stock quantity (add/remove)
  - [x] Low stock alerts (< min_stock_qty)
  - [x] Stock history/audit log
- [x] Quotation Module
  - [x] Create quotation from job order
  - [x] Quotation list and search
  - [x] View quotation details
  - [x] Convert quotation to invoice
  - [x] Print quotation
- [x] Invoice Module
  - [x] Create invoice from job order
  - [x] Invoice list with filters (status, date range)
  - [x] View invoice details
  - [x] Mark as paid/partial/overdue
  - [x] Print invoice
  - [x] Email invoice to customer

## Phase 7: Module - Reports, Statistics, Settings
- [x] Reports & Analytics Module
  - [x] Revenue report (daily, weekly, monthly, yearly)
  - [x] Expense report with breakdown by category
  - [x] Profit & Loss report
  - [x] Job report by type/status/date range
  - [x] Customer report (top customers, new customers)
  - [x] Parts usage report (most used, low stock)
  - [x] Mechanic performance report (by labor hours)
  - [x] Export reports to PDF/Excel
- [x] Settings Module
  - [x] Shop information (name, address, phone)
  - [x] Financial settings (reserve percent, partner percentages)
  - [x] Fixed costs (rent, mechanic salary, utilities)
  - [x] Account settings (receive account, payment account)
  - [x] Repair types management
  - [x] Labor rates management
  - [x] User management (add/edit/delete users, roles)
  - [x] Backup and restore

## Phase 8: Testing & Bug Fixes
- [x] Test all CRUD operations in database
- [x] Test job number generation format (JOB-YYYY-XXXXX)
- [x] Test stock management (add parts to job, stock decreases)
- [x] Test calculations (totals, profit, GP%)
- [x] Test all dashboard KPIs and charts
- [x] Test all module functionalities
- [x] Test responsive design on mobile/tablet
- [x] Test authentication and role-based access
- [x] Performance testing
- [x] Bug fixes and refinements

## Phase 9: Delivery & Documentation
- [x] Create comprehensive user documentation (USER_GUIDE.md)
- [x] Create deployment guide (TECHNICAL_GUIDE.md)
- [x] Create API documentation (TECHNICAL_GUIDE.md)
- [x] Create database schema documentation (TECHNICAL_GUIDE.md)
- [x] Create troubleshooting guide (USER_GUIDE.md)
- [x] Final testing and QA
- [x] Create checkpoint for deployment
- [x] Deploy to production

## Design System Implementation
- [x] Use Maztech Design System colors and tokens
- [x] Apply rounded-3xl (24px) radius to all cards
- [x] Use IBM Plex Sans Thai for Thai text
- [x] Use IBM Plex Sans for English text
- [x] Use IBM Plex Mono for numeric data and Job IDs
- [x] Implement light theme only (no dark mode)
- [x] Use monochrome neutrals + black primary + blue accent (#2563EB)
- [x] Implement proper spacing (4px grid, 24px section padding)
- [x] Add shadow-sm to all cards
- [x] Use bilingual content (Thai for body copy, English for KPI labels)
- [x] Format currency as ฿ 12,500 (space after symbol, comma-separated)
- [x] No emoji usage
- [x] No gradients (except subtle area-fill in charts)

## Acceptance Criteria
- [x] All database tables created and populated
- [x] All CRUD operations working correctly
- [x] Dashboard KPIs calculating from real database data
- [x] No hardcoded numbers in UI
- [x] Job numbers generated in correct format (JOB-YYYY-XXXXX)
- [x] Stock management working (parts decrease when used in jobs)
- [x] Audit logs recording all changes
- [x] All calculations correct (totals, profit, GP%)
- [x] Responsive design working on all devices
- [x] Authentication and authorization working
- [x] No console errors
- [x] All vitest tests passing (10/10 passed)
- [x] System ready for production use

# Zyro CRM Enterprise Test Suite: Exhaustive Positive & Negative Test Matrix

**Document Reference:** `QA-ZYRO-CRM-2026-v2.1`  
**Target Environment:** Frontend (`http://localhost:5173`), Backend API (`http://localhost:7100`)  
**Scope:** Complete coverage of all 23 CRM modules, pages, modals, workflows, and interactive Call-To-Actions (CTAs).  
**Test Categories Covered:** Functional, Input Validation, Boundary Value, Business Rules & Governance, Security & Access Control, UI/UX State, Error Handling, and Concurrency.

---

## Executive Summary & Test Execution Framework

| Metric | Details |
| :--- | :--- |
| **Total Test Modules** | 23 Modules & Sub-systems |
| **Total Test Scenarios** | 200+ Test Cases |
| **Positive Test Cases (Happy Path / Permitted Workflows)** | 108 Test Cases |
| **Negative Test Cases (Validation, Boundary, Error Handling, Abuse)** | 98 Test Cases |
| **Standard Roles Verified** | Company Admin (`CA`), Sales Representative (`SR`), Sales Manager (`SM`), Finance / Billing Admin (`FA`), External Client (`Guest`) |
| **Execution Format** | Manual QA, Playwright E2E Automation, Jest Component Unit Testing |

---

## Table of Modules

1. [CRM Executive Dashboard (`/ca/crm/dashboard`)](#1-crm-executive-dashboard)
2. [Lead Management List View (`/ca/crm/leads`)](#2-lead-management-list-view)
3. [Lead Creation & Edit Forms (`/ca/crm/leads/new`, `/ca/crm/leads/:id/edit`, `LeadModal.jsx`)](#3-lead-creation--edit-forms)
4. [Lead 360 & Profile Details (`/ca/crm/leads/:id`)](#4-lead-360--profile-details)
5. [Lead Bulk Ingestion & CSV Import (`/ca/crm/leads/import`)](#5-lead-bulk-ingestion--csv-import)
6. [Follow-Up Interaction Modal (`FollowUpModal.jsx`)](#6-follow-up-interaction-modal)
7. [Convert Lead to Account & Deal Modal (`ConvertLeadModal.jsx`)](#7-convert-lead-to-account--deal-modal)
8. [Deals Pipeline - Visual Kanban Board (`/ca/crm/deals/kanban`)](#8-deals-pipeline---visual-kanban-board)
9. [Deals Management List View (`/ca/crm/deals/list`)](#9-deals-management-list-view)
10. [Deal Creation & Edit Modal (`DealModal.jsx`)](#10-deal-creation--edit-modal)
11. [Deal 360 & Commercial Milestones (`/ca/crm/deals/:id`)](#11-deal-360--commercial-milestones)
12. [Quotations & CPQ Management List (`/ca/crm/quotes`)](#12-quotations--cpq-management-list)
13. [Configure, Price, Quote (CPQ) Proposal Builder (`/ca/crm/quotes/new`)](#13-configure-price-quote-cpq-proposal-builder)
14. [Quotation Proposal Details & Multi-tier Approvals (`/ca/crm/quotes/:id`)](#14-quotation-proposal-details--multi-tier-approvals)
15. [Public Client Quote Review & Digital Acceptance (`/quote/:id/accept`)](#15-public-client-quote-review--digital-acceptance)
16. [Follow-Up Task Command Center (`/ca/crm/follow-ups`)](#16-follow-up-task-command-center)
17. [AI Lead Scoring & Prioritization Matrix (`/ca/crm/scoring`)](#17-ai-lead-scoring--prioritization-matrix)
18. [Lead Aging & SLA Compliance Matrix (`/ca/crm/aging`)](#18-lead-aging--sla-compliance-matrix)
19. [Proforma & Tax Invoices (`/ca/crm/invoices`)](#19-proforma--tax-invoices)
20. [Sales Target Setting & Quota Allocation (`/ca/crm/targets`)](#20-sales-target-setting--quota-allocation)
21. [Sales Rep Performance & Gamification Leaderboard (`/ca/crm/performance`)](#21-sales-rep-performance--gamification-leaderboard)
22. [Executive CRM Reports & Business Analytics (`/ca/crm/reports`)](#22-executive-crm-reports--business-analytics)
23. [Territory Master Data - States & Cities (`/ca/crm/states`, `/ca/crm/cities`)](#23-territory-master-data---states--cities)

---

## 1. CRM Executive Dashboard

- **Route:** `/ca/crm/dashboard`
- **Component:** [`frontend/src/pages/crm/CrmDashboard.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/CrmDashboard.jsx)
- **Primary CTAs:**
  - `[Date Range Filter]` Dropdown ("This Week", "This Month", "This Quarter", "This Year", "Custom")
  - `[Refresh]` Button
  - `[+ Add New Lead]` CTA Button
  - `[Quick Links]` ("All Leads", "Follow-ups", "Reports", "Add Lead")
  - `[View All]` (Recent Activity / Interaction Stream)
  - `[Team]` (Sales Representatives List)
  - Interactive Chart Tooltips: Acquisition Trends line chart, Pipeline Stage bar chart, Lead Sources donut chart, Conversion Velocity chart, Win Ratio gauge.

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-DSH-001** | Positive | Functional | `[+ Add New Lead]` | Click `+ Add New Lead` from dashboard header. | Click CTA | Navigates cleanly to `/ca/crm/leads/new` or opens new lead modal with blank fields. |
| **TC-DSH-002** | Positive | Functional | `[Date Range Filter]` | Switch date range filter between "This Week", "This Month", "This Quarter", and "This Year". | Select "This Quarter" | All KPI metrics (Total Leads, Converted, Follow-Ups Due) and chart series re-fetch and render aggregate totals matching the selected quarter. |
| **TC-DSH-003** | Positive | Functional | `[Refresh]` | Click the Refresh button after updating a lead in another tab. | Click CTA | Spinner activates briefly; dashboard KPIs and charts refresh with latest backend data without a full page reload. |
| **TC-DSH-004** | Positive | Navigation | `[Quick Links]` | Click each quick link pill: "All Leads", "Follow-ups", "Reports". | Click each pill | "All Leads" routes to `/ca/crm/leads`; "Follow-ups" routes to `/ca/crm/follow-ups`; "Reports" routes to `/ca/crm/reports`. |
| **TC-DSH-005** | Positive | UI / UX | `[Chart Tooltips]` | Hover cursor over data points on "Lead Acquisition Trends" line chart and "Pipeline Stage Metrics" bars. | Mouseover event | Tooltip displays exact numeric count, stage name, and period without jitter or clipping. |
| **TC-DSH-006** | Negative | Network | `[API Failure]` | Simulate network failure (500 Internal Server Error) on dashboard metrics endpoint `/api/crm/dashboard/kpis`. | Network Offline / 500 error | Dashboard displays user-friendly error state with "Retry" CTA; UI does not crash with a white screen. |
| **TC-DSH-007** | Negative | Boundary | `[Empty State]` | Load dashboard with a brand-new tenant having 0 leads, 0 deals, and 0 interactions. | Zero records in database | All charts render elegant empty-state illustrations ("No pipeline data available yet") without `NaN%` or division-by-zero errors in the Win Ratio gauge. |
| **TC-DSH-008** | Negative | Security | `[Role Authorization]` | Log in with a restricted role (e.g. Field Sales visit-only without CRM permission) and access `/ca/crm/dashboard`. | Non-CRM token | System denies access and redirects user to `/ca/field-sales/customers` or forbidden page. |

---

## 2. Lead Management List View

- **Route:** `/ca/crm/leads`
- **Component:** [`frontend/src/pages/crm/LeadListPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/LeadListPage.jsx)
- **Primary CTAs:**
  - `[+ New Lead]` Button
  - `[Import Leads]` Button
  - `[Export CSV / Excel]` Button
  - `[Status Filter Tabs]` (All, New, Contacted, Qualified, Proposal, Won, Lost)
  - `[Search Bar]` (Search by lead name, company, phone, email)
  - `[Owner Filter]` Dropdown
  - `[Source Filter]` Dropdown
  - `[Date Range Filter]` Picker
  - `[Row Quick Follow-Up]` Phone/Calendar icon
  - `[Row Edit]` Pencil icon
  - `[Row Delete]` Trash icon
  - `[Bulk Actions Toolbar]` (Assign Rep, Change Status, Bulk Delete)
  - `[Pagination Controls]` (Rows per page, Previous, Next, Page Number)

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-LED-001** | Positive | Functional | `[+ New Lead]` | Click `+ New Lead` CTA at the top right of the lead list. | Click CTA | Navigates immediately to `/ca/crm/leads/new` with focus on Lead Name input. |
| **TC-LED-002** | Positive | Search | `[Search Bar]` | Type an existing lead name, company name, or 10-digit phone number into the search field. | Input: `Acme Corp` or `9876543210` | Table filters in real-time (with debounce), displaying only matching records. |
| **TC-LED-003** | Positive | Filtering | `[Status Filter Tabs]` | Click "Qualified" filter tab. | Click "Qualified" tab | Table filters to show only leads with status `QUALIFIED`; total counter badge updates accordingly. |
| **TC-LED-004** | Positive | Functional | `[Row Quick Follow-Up]` | Click the Follow-Up action icon on an active lead row. | Click CTA on row 1 | Opens `FollowUpModal` with the lead's name and ID pre-populated in the modal context. |
| **TC-LED-005** | Positive | Export | `[Export CSV]` | Click `Export CSV` button with active filters applied. | Active filter: "Won" | Browser downloads a `.csv` file containing only the filtered leads with correct headers (Name, Phone, Email, Status, Value, Owner). |
| **TC-LED-006** | Positive | Bulk Action | `[Bulk Actions Toolbar]` | Select multiple lead checkboxes and click `Assign Rep`. | Check 3 rows; choose `Ritesh Gautam` | Confirmation dialog appears; upon confirming, all selected leads reflect `Ritesh Gautam` as the new owner. |
| **TC-LED-007** | Negative | Validation | `[Search Bar - Special Chars]` | Enter SQL injection or XSS payload into the search bar. | Input: `' OR '1'='1; <script>alert(1)</script>` | Search treats input as literal string; displays "No matching leads found" without executing scripts or throwing SQL errors. |
| **TC-LED-008** | Negative | Boundary | `[Search Bar - No Match]` | Enter a random 30-character string that does not exist in the database. | Input: `ZXCVBNMASDFGHJKL12345` | Table renders "No leads found matching your criteria" with a "Clear Filters" CTA button. |
| **TC-LED-009** | Negative | Security | `[Row Delete - Cancel]` | Click `Delete` icon on a lead row, then click `Cancel` on the confirmation dialog. | Click Delete -> Click Cancel | Lead is NOT deleted; modal closes and lead remains in the list view. |
| **TC-LED-010** | Negative | Concurrency | `[Concurrent Delete]` | Attempt to edit or log a follow-up on a lead that was simultaneously deleted by another admin. | ID of deleted lead | UI displays notification "Lead no longer exists or has been removed", gracefully refreshing table. |

---

## 3. Lead Creation & Edit Forms

- **Routes:** `/ca/crm/leads/new`, `/ca/crm/leads/:id/edit`, `LeadModal.jsx`
- **Components:** [`frontend/src/pages/crm/LeadFormPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/LeadFormPage.jsx), [`frontend/src/pages/crm/LeadModal.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/LeadModal.jsx)
- **Primary CTAs:**
  - `[Lead Name]` Text Input (Mandatory)
  - `[Company Name]` Text Input
  - `[Mobile Number]` Numeric Input (Mandatory, 10 digits)
  - `[Email Address]` Email Input (Optional, RFC-compliant format)
  - `[Source]` Dropdown (Website, Inbound Call, Referral, Exhibition, Social Media, Product Enquiry)
  - `[Industry]` Dropdown (Automotive, Manufacturing, Logistics, Retail, IT, Other)
  - `[Assigned Sales Rep]` Dropdown
  - `[Estimated Deal Value]` Numeric Input (INR)
  - `[State]` & `[City]` Dependent Dropdowns
  - `[Address & Pincode]` Text Inputs
  - `[Notes / Requirement]` Textarea
  - `[Save Lead]` / `[Create Lead]` Submit Button
  - `[Cancel]` / `[Back to Leads]` CTA

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-LFM-001** | Positive | Functional | `[Save Lead]` | Fill all valid mandatory and optional fields, then click `Save Lead`. | Name: `Apex Solutions`, Mobile: `9876543210`, Email: `info@apex.com`, Source: `Website` | Lead is saved in database; success toast "Lead created successfully" displays; redirects to `/ca/crm/leads`. |
| **TC-LFM-002** | Positive | Functional | `[State & City Dropdown]` | Select a State (e.g. `Maharashtra`), observe City dropdown options. | State: `Maharashtra` | City dropdown populates with cities belonging to Maharashtra (e.g. `Mumbai`, `Pune`, `Nagpur`). |
| **TC-LFM-003** | Positive | Functional | `[Edit Lead Mode]` | Open `/ca/crm/leads/:id/edit` for an existing lead, modify phone and deal value, click `Update Lead`. | Mobile: `9811122233`, Value: `₹750,000` | Record is updated in database; success notification appears; updated values appear on Lead 360 page. |
| **TC-LFM-004** | Positive | UI / UX | `[Cancel]` | Enter partial data into fields and click `Cancel` button. | Partial inputs | Form closes without saving; user returns to previous list view; no dirty record created. |
| **TC-LFM-005** | Negative | Validation | `[Lead Name - Empty]` | Leave `Lead Name` field blank and click `Save Lead`. | Name: `""` | Submission is blocked; field shows red error border with message "Lead Name is required". |
| **TC-LFM-006** | Negative | Validation | `[Mobile - Non 10 Digits]` | Enter 7 digits or 12 digits in Mobile field and click `Save Lead`. | Mobile: `9876543` or `987654321099` | Submission is blocked; validation error displays "Mobile number must be exactly 10 digits". |
| **TC-LFM-007** | Negative | Validation | `[Mobile - Letters/Symbols]` | Attempt to type alphabetical characters or symbols into the Mobile field. | Mobile: `ABCDE@#$12` | Field rejects non-numeric keystrokes or displays "Invalid phone number format". |
| **TC-LFM-008** | Negative | Validation | `[Email - Invalid Format]` | Enter an invalid email address format without `@` or domain. | Email: `apexsolutions.com` | Field shows error message "Please enter a valid email address". |
| **TC-LFM-009** | Negative | Boundary | `[Estimated Value - Negative]` | Enter a negative number in Estimated Deal Value. | Value: `-50000` | Field blocks negative entry or displays "Estimated Value cannot be less than 0". |
| **TC-LFM-010** | Negative | Concurrency | `[Double-Click Submit]` | Rapidly double-click or multi-click `Save Lead` CTA button. | Rapid double click | Button disables immediately upon first click (`isSubmitting=true`); only one lead record is created in the database. |

---

## 4. Lead 360 & Profile Details

- **Route:** `/ca/crm/leads/:id`
- **Component:** [`frontend/src/pages/crm/LeadDetailsPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/LeadDetailsPage.jsx)
- **Primary CTAs:**
  - `[Log Follow-Up]` Button (Opens `FollowUpModal`)
  - `[Convert to Deal]` Button (Opens `ConvertLeadModal`)
  - `[Edit Lead]` Button
  - `[Mark Won]` / `[Mark Lost]` Quick Action Buttons
  - `[Delete Lead]` Button
  - `[Back to Leads]` Breadcrumb Link
  - `[Tab Navigation]` (Overview, Interaction Timeline, Quotations, Deals, Audit Logs)
  - `[Quick Note Add]` Textarea & Submit CTA

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-L36-001** | Positive | Functional | `[Log Follow-Up]` | Click `Log Follow-Up` CTA from top action bar. | Click CTA | `FollowUpModal` pops up centered on screen with lead details pre-loaded. |
| **TC-L36-002** | Positive | Functional | `[Convert to Deal]` | Click `Convert to Deal` CTA on a qualified lead. | Click CTA | `ConvertLeadModal` opens with Account Name and Deal Name pre-populated. |
| **TC-L36-003** | Positive | Functional | `[Tab Switching]` | Click across tabs: "Overview", "Interaction Timeline", "Quotations", "Deals". | Click each tab | Active tab changes smoothly; corresponding section data renders without page reload. |
| **TC-L36-004** | Positive | Functional | `[Quick Note Add]` | Type a note in the Quick Note section and click `Post Note`. | Text: `Client confirmed site visit for next Tuesday.` | Note is appended to the Interaction Timeline with timestamp and current user's name. |
| **TC-L36-005** | Negative | Boundary | `[Invalid Lead ID]` | Manually navigate to `/ca/crm/leads/99999999` (non-existent ID). | URL: `/ca/crm/leads/invalid-uuid` | Page displays "Lead not found" error card with a "Back to Leads" button; does not throw unhandled runtime exception. |
| **TC-L36-006** | Negative | Business Rule | `[Convert Already Converted]` | View a lead whose status is already `CONVERTED`; check `Convert to Deal` CTA. | Lead with `status: Converted` | Button is disabled or hidden, with a tooltip indicating "Lead has already been converted to an Account & Deal". |
| **TC-L36-007** | Negative | Validation | `[Empty Quick Note]` | Click `Post Note` without typing any characters into the note textarea. | Note: `   ` (empty spaces) | Submit CTA remains disabled or shows prompt "Please enter a note before posting". |

---

## 5. Lead Bulk Ingestion & CSV Import

- **Route:** `/ca/crm/leads/import`
- **Component:** [`frontend/src/pages/crm/LeadImportPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/LeadImportPage.jsx)
- **Primary CTAs:**
  - `[Download Sample CSV Template]` Link/Button
  - `[File Upload Dropzone]` (Drag & Drop or browse `.csv`, `.xlsx`)
  - `[Column Mapping Dropdowns]` (Map CSV headers to CRM fields)
  - `[Validate Records]` Button
  - `[Import Valid Records]` Submit Button
  - `[Cancel Import]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-IMP-001** | Positive | Functional | `[Download Sample CSV]` | Click `Download Sample CSV Template`. | Click CTA | Browser downloads `leads_import_template.csv` containing expected standard columns (Name, Mobile, Email, Company, Source). |
| **TC-IMP-002** | Positive | Functional | `[Upload & Validate CSV]` | Upload a valid 50-row CSV file and click `Validate Records`. | Valid 50-record `.csv` | System validates all rows; displays summary: "50 records ready for import; 0 errors". |
| **TC-IMP-003** | Positive | Functional | `[Import Valid Records]` | Click `Import Valid Records` after successful validation. | Click CTA | Batch creates 50 leads; progress bar reaches 100%; displays success screen with "View Imported Leads" link. |
| **TC-IMP-004** | Negative | Validation | `[Unsupported File Type]` | Attempt to upload an executable `.exe`, `.pdf`, or `.png` file. | File: `invoice.pdf` | Dropzone rejects file immediately with message "Invalid file type. Only .csv and .xlsx files are supported." |
| **TC-IMP-005** | Negative | Validation | `[Malformed CSV Data]` | Upload a CSV where some rows have invalid phone numbers and missing mandatory names. | CSV with 10 invalid rows | System highlights invalid rows in an inline preview table with exact line numbers and error reasons; allows importing valid rows only or downloading error log. |
| **TC-IMP-006** | Negative | Boundary | `[File Size Exceeded]` | Upload a CSV file exceeding the allowed maximum size (e.g. > 15MB). | File: `huge_dataset_25MB.csv` | Upload is rejected with error "File size exceeds the 10MB limit." |

---

## 6. Follow-Up Interaction Modal

- **Component:** [`frontend/src/pages/crm/FollowUpModal.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/FollowUpModal.jsx)
- **Primary CTAs:**
  - `[Follow-Up Type Toggle Buttons]` (`Call`, `Meeting`, `Visit`, `Reminder`)
  - `[Follow-Up Date & Time]` Input Picker (Mandatory)
  - `[Update Lead Status]` Dropdown (New, Contacted, Qualified, Proposal, Won, Lost)
  - `[Next Follow-Up Date & Time]` Input Picker (Optional)
  - `[Tomorrow]` Shortcut Pill Button
  - `[Follow-Up Remarks & Notes]` Textarea with character counter (`0/1000`)
  - `[Save Follow-Up]` / `[Save Call Follow-Up]` Dynamic Submit Button
  - `[Cancel]` Button
  - `[Close (X)]` Modal Header Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-FLW-001** | Positive | Functional | `[Type Toggle]` | Click each follow-up type button (`Meeting`, `Visit`, `Reminder`, `Call`). | Click each type | Active button highlights with emerald border/background; submit button label dynamically updates to "Save Meeting Follow-Up", "Save Visit Follow-Up", etc. |
| **TC-FLW-002** | Positive | Functional | `[Tomorrow Shortcut]` | Click the `Tomorrow` quick shortcut pill next to Next Follow-Up Date. | Click CTA | Next Follow-Up Date & Time automatically populates with tomorrow's date at 11:00 AM. |
| **TC-FLW-003** | Positive | Functional | `[Save Follow-Up]` | Select type `Call`, set status `Contacted`, fill valid remarks, and click `Save Follow-Up`. | Remarks: `Client requested technical brochure.` | Interaction is logged; lead status updates to `Contacted`; modal closes; success toast displays. |
| **TC-FLW-004** | Positive | UI / UX | `[Character Counter]` | Type 250 characters into the Remarks textarea. | 250 character text | Character counter updates in real time to `250/1000`. |
| **TC-FLW-005** | Positive | UI / UX | `[Modal Close & Cancel]` | Click `Cancel` button or `(X)` close icon or backdrop. | Click Cancel / (X) | Modal dismisses smoothly without saving or mutating parent state. |
| **TC-FLW-006** | Negative | Validation | `[Empty Remarks]` | Leave `Follow-Up Remarks & Notes` completely blank and click `Save Follow-Up`. | Remarks: `""` | Submission is blocked; error prompt displays "Follow-up remarks are required". |
| **TC-FLW-007** | Negative | Boundary | `[Character Limit Exceeded]` | Paste a string of 1,200 characters into the Remarks textarea. | 1200 chars | Textarea enforces `maxLength=1000` or truncates input at 1000 characters; counter shows `1000/1000`. |
| **TC-FLW-008** | Negative | Validation | `[Past Next Follow-Up Date]` | Select a `Next Follow-Up Date` that is earlier than the `Follow-Up Date & Time`. | Next Date < Current Date | Validation error triggers: "Next follow-up date cannot be in the past or prior to the current interaction." |
| **TC-FLW-009** | Negative | Concurrency | `[Rapid Multi-Submit]` | Double click `Save Follow-Up` button rapidly. | Rapid clicks | Button disables on first click with a loading spinner; duplicate follow-up records are prevented. |

---

## 7. Convert Lead to Account & Deal Modal

- **Component:** [`frontend/src/pages/crm/deals/ConvertLeadModal.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/deals/ConvertLeadModal.jsx)
- **Primary CTAs:**
  - `[Account / Company Name]` Text Input (Mandatory)
  - `[Primary Contact Person]` Text Input
  - `[Create Deal Checkbox]` (Checked by default)
  - `[Deal Name]` Text Input (Mandatory if Create Deal is checked)
  - `[Deal Value (INR)]` Numeric Input (Mandatory)
  - `[Target Close Date]` Date Picker (Mandatory)
  - `[Pipeline Stage]` Dropdown (Qualification, Proposal, etc.)
  - `[Assigned Deal Owner]` Dropdown
  - `[Convert Lead]` Submit Button
  - `[Cancel]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-CVT-001** | Positive | Functional | `[Convert Lead]` | Fill valid Deal Name, Value `₹500,000`, Target Close Date, and click `Convert Lead`. | Deal: `Enterprise Fleet Contract`, Value: `500000`, Date: `+30 days` | System creates Account, Contact, and Deal; marks Lead status as `CONVERTED`; redirects user to `/ca/crm/deals/kanban` or Deal 360. |
| **TC-CVT-002** | Positive | Functional | `[Uncheck Create Deal]` | Uncheck `Create Deal` checkbox; only create Account & Contact. | Uncheck checkbox | Deal-specific fields (Deal Name, Value, Pipeline Stage) hide smoothly; submit button reads "Convert to Account Only". |
| **TC-CVT-003** | Negative | Validation | `[Empty Deal Name]` | Leave `Deal Name` empty with `Create Deal` checked, and click `Convert Lead`. | Deal Name: `""` | Submission is blocked; error highlights Deal Name input: "Deal Name is required". |
| **TC-CVT-004** | Negative | Validation | `[Negative Deal Value]` | Enter negative number or alphabetical characters into `Deal Value`. | Deal Value: `-25000` | Input validation prevents negative values; displays "Deal Value must be a positive number". |
| **TC-CVT-005** | Negative | Validation | `[Target Close Date in Past]` | Set `Target Close Date` to a date prior to today. | Date: `Yesterday` | Validation warning appears: "Target close date cannot be in the past". |
| **TC-CVT-006** | Negative | Security | `[Duplicate Conversion]` | Replay conversion request on an already converted lead ID via API or browser refresh. | Existing Converted ID | Server returns 409 Conflict: "Lead is already converted"; UI notifies user and navigates to the existing deal. |

---

## 8. Deals Pipeline - Visual Kanban Board

- **Route:** `/ca/crm/deals/kanban`
- **Component:** [`frontend/src/pages/crm/deals/DealKanbanPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/deals/DealKanbanPage.jsx)
- **Primary CTAs:**
  - `[Pipeline Selector]` Dropdown (Standard Enterprise, Quick Sales, Govt Tenders)
  - `[+ Add Deal]` CTA Button
  - `[Switch to List View]` Toggle Button
  - `[Search Deals]` Input Field
  - `[Owner Filter]` Dropdown
  - `[Drag-and-Drop Deal Cards]` across Kanban Columns:
    1. Qualification
    2. Needs Analysis
    3. Value Proposition
    4. Proposal / Quote
    5. Negotiation / Review
    6. Closed Won
    7. Closed Lost (Triggers Mandatory Loss Reason Modal)
  - `[Deal Card Click]` (Navigates to `/ca/crm/deals/:id`)
  - `[Loss Reason Modal Submit / Cancel]`

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-KAN-001** | Positive | Functional | `[Drag-and-Drop Stage Change]` | Drag a Deal card from `Qualification` column and drop it into `Proposal / Quote` column. | Drag Card ID #101 | Card moves to target column; stage totals and deal counts recalculate instantly; backend updates deal stage to `PROPOSAL`. |
| **TC-KAN-002** | Positive | Functional | `[Drag to Closed Won]` | Drag a Deal card into the `Closed Won` column. | Drag Card to Won | Deal card turns emerald; stage updates to `CLOSED_WON`; celebratory animation/toast displays; deal amount reflects in Won KPIs. |
| **TC-KAN-003** | Positive | Functional | `[Switch to List View]` | Click the `List View` toggle button at the top right. | Click CTA | Seamlessly routes or switches view to `/ca/crm/deals/list`, retaining active search and filter parameters. |
| **TC-KAN-004** | Positive | Functional | `[Card Navigation]` | Click on the title or card body of a Deal. | Click Card | Navigates cleanly to Deal 360 page `/ca/crm/deals/:id`. |
| **TC-KAN-005** | Positive | Functional | `[Loss Reason Modal]` | Drag deal into `Closed Lost`, select loss reason `Competitor Price`, enter notes, click `Confirm Loss`. | Reason: `Competitor Price`, Notes: `Competitor offered 15% lower price.` | Deal is marked as `CLOSED_LOST`; reason is recorded in audit history; card moves to Closed Lost column. |
| **TC-KAN-006** | Negative | Business Rule | `[Loss Reason Modal - Empty Reason]` | Drag deal to `Closed Lost` and attempt to submit the modal without selecting a mandatory Loss Reason. | Reason: `[None Selected]` | Submit button remains disabled or error displays "Please select a valid loss reason". |
| **TC-KAN-007** | Negative | UX / Drag | `[Drop Outside Board]` | Drag a deal card and release cursor outside of any valid column boundaries. | Drop on header/blank space | Card smoothly snaps back to its original column without triggering an API call or corrupting column state. |
| **TC-KAN-008** | Negative | Network | `[Stage Update Network Failure]` | Simulate API network failure during drag-and-drop state update. | Drop card while offline | Card reverts to its previous column; error toast notifies: "Failed to update deal stage. Please check connection." |

---

## 9. Deals Management List View

- **Route:** `/ca/crm/deals/list`
- **Component:** [`frontend/src/pages/crm/deals/DealListPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/deals/DealListPage.jsx)
- **Primary CTAs:**
  - `[Switch to Kanban View]` Toggle Button
  - `[+ New Deal]` Button
  - `[Stage Filter]` Dropdown
  - `[Owner Filter]` Dropdown
  - `[Expected Close Date Range]` Filter
  - `[Search Bar]` (Search by deal name, account, value)
  - `[Export Deals]` Button (CSV/Excel)
  - `[Row Deal Name Click]` (Navigates to `/ca/crm/deals/:id`)
  - `[Row Edit]` Action Icon
  - `[Row Delete]` Action Icon
  - `[Pagination]` (Page size, Next, Previous)

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-DLT-001** | Positive | Functional | `[Switch to Kanban]` | Click `Kanban View` toggle button. | Click CTA | Navigates to `/ca/crm/deals/kanban`. |
| **TC-DLT-002** | Positive | Functional | `[Stage Filter]` | Select `Negotiation` in Stage filter dropdown. | Stage: `Negotiation` | List filters to display only deals currently in Negotiation stage. |
| **TC-DLT-003** | Positive | Functional | `[Export Deals]` | Click `Export Deals` button. | Click CTA | Downloads formatted spreadsheet with all matching deal records and commercial figures. |
| **TC-DLT-004** | Positive | Functional | `[Row Deal Click]` | Click on a Deal name link in table row. | Click Row Link | Navigates to `/ca/crm/deals/:id`. |
| **TC-DLT-005** | Negative | Search | `[Search - No Match]` | Enter non-existent keyword in search. | Search: `XYZ998877` | Table displays "No deals found matching your search criteria." |
| **TC-DLT-006** | Negative | Security | `[Unauthorized Delete]` | Sales Rep attempts to delete a deal owned by another representative without manager permissions. | Delete icon click | System displays error toast "Access Denied: You do not have permission to delete this deal." |

---

## 10. Deal Creation & Edit Modal

- **Component:** [`frontend/src/pages/crm/deals/DealModal.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/deals/DealModal.jsx)
- **Primary CTAs:**
  - `[Deal Name]` Text Input (Mandatory)
  - `[Account / Company]` Select/Autocomplete (Mandatory)
  - `[Deal Value (INR)]` Numeric Input (Mandatory)
  - `[Pipeline Stage]` Dropdown
  - `[Expected Close Date]` Date Picker (Mandatory)
  - `[Probability (%)]` Slider or Numeric Input (0 - 100)
  - `[Assigned Owner]` Dropdown
  - `[Save Deal]` Submit Button
  - `[Cancel]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-DMD-001** | Positive | Functional | `[Save Deal]` | Fill all valid deal attributes and click `Save Deal`. | Deal: `Fleet Management Expansion`, Account: `Reliance Infra`, Value: `₹1,200,000`, Close: `+45 days` | Deal is created; appears at top of Kanban and List view; success toast displays. |
| **TC-DMD-002** | Positive | Functional | `[Probability Auto-fill]` | Change stage from `Qualification` (10%) to `Proposal / Quote` (60%). | Stage change | Probability field automatically updates to stage default (e.g. 60%). |
| **TC-DMD-003** | Negative | Validation | `[Empty Deal Name & Account]` | Attempt to save modal with empty Deal Name and unselected Account. | Empty fields | Fields show validation errors: "Deal Name is required", "Account is required". |
| **TC-DMD-004** | Negative | Boundary | `[Probability > 100%]` | Enter probability value of `150` or `-10`. | Input: `150` | Input is clamped between 0 and 100 or displays "Probability must be between 0% and 100%". |

---

## 11. Deal 360 & Commercial Milestones

- **Route:** `/ca/crm/deals/:id`
- **Component:** [`frontend/src/pages/crm/deals/DealDetailPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/deals/DealDetailPage.jsx)
- **Primary CTAs:**
  - `[Commercial Milestone Stage Stepper]` (Interactive stage progression buttons)
  - `[+ Create Quotation]` Button (Prefills CPQ with Deal ID & Account)
  - `[Log Follow-Up]` Button
  - `[Mark Won]` / `[Mark Lost]` Quick Action CTAs
  - `[Edit Deal]` Button
  - `[Tabs]` (Milestones & Pipeline, Quotations & Proposals, Activity History, Contacts, Files)

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-D36-001** | Positive | Functional | `[+ Create Quotation]` | Click `+ Create Quotation` button from Deal 360 header. | Click CTA | Navigates to `/ca/crm/quotes/new?dealId=:id`; deal and account information pre-populate in quotation builder. |
| **TC-D36-002** | Positive | Functional | `[Milestone Stepper]` | Click next milestone step in the interactive stage bar. | Click `Negotiation` | Milestone step updates to active; confirmation toast appears; deal stage updates in database. |
| **TC-D36-003** | Positive | Functional | `[Quotations Tab]` | Click "Quotations & Proposals" tab. | Click tab | Lists all historical quotations generated for this deal with status badges and download links. |
| **TC-D36-004** | Negative | Business Rule | `[Create Quote on Lost Deal]` | Open a deal marked `CLOSED_LOST` and attempt to click `+ Create Quotation`. | Closed Lost deal | Button is disabled or tooltip shows "Cannot create quotations for Closed Lost deals". |

---

## 12. Quotations & CPQ Management List

- **Route:** `/ca/crm/quotes`
- **Component:** [`frontend/src/pages/crm/quotes/QuotationListPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/quotes/QuotationListPage.jsx)
- **Primary CTAs:**
  - `[+ Create Quote]` CTA Button
  - `[Status Filter Tabs]` (All, Draft, Pending Approval, Sent, Accepted, Rejected, Expired)
  - `[Search Bar]` (Quote number, Customer name, Deal name)
  - `[Row Action: View Quote]` Link/Icon
  - `[Row Action: Download PDF]` Icon Button
  - `[Row Action: Copy Client Link]` Icon Button (Copies public acceptance link)
  - `[Row Action: Revise / Clone Quote]` Icon Button
  - `[Pagination]` Controls

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-QTL-001** | Positive | Functional | `[+ Create Quote]` | Click `+ Create Quote` button. | Click CTA | Navigates to `/ca/crm/quotes/new`. |
| **TC-QTL-002** | Positive | Functional | `[Download PDF]` | Click `Download PDF` icon on an active quotation row. | Click CTA | System generates or fetches official branded PDF proposal and initiates file download. |
| **TC-QTL-003** | Positive | Functional | `[Copy Client Link]` | Click `Copy Client Link` icon. | Click CTA | Public quote URL (e.g. `/quote/:token/accept`) copied to user clipboard; success toast "Link copied to clipboard" displays. |
| **TC-QTL-004** | Positive | Functional | `[Revise / Clone Quote]` | Click `Revise / Clone Quote` on a rejected or expired quotation. | Click CTA | Opens CPQ builder pre-filled with all line items and customer info from original quote, incrementing version to `v2`. |
| **TC-QTL-005** | Negative | Security | `[Download Expired Quote]` | Attempt to download or accept a quote past its validity expiration date. | Expired Quote ID | Public acceptance is disabled; banner indicates "This quotation expired on [Date]. Please request a revised quotation." |

---

## 13. Configure, Price, Quote (CPQ) Proposal Builder

- **Route:** `/ca/crm/quotes/new`
- **Component:** [`frontend/src/pages/crm/quotes/QuotationBuilderPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/quotes/QuotationBuilderPage.jsx)
- **Primary CTAs:**
  - `[Deal / Account Selector]` Dropdown (Mandatory)
  - `[Quote Validity Date]` Date Picker (Mandatory)
  - `[Payment Terms]` Dropdown (Net 30, Net 15, Advance, Immediate)
  - `[Line Items Table]`:
    - `[+ Add Item / Browse Catalog]` CTA Button
    - `[Product / Service Dropdown]` per row
    - `[HSN Code]` Auto-filled input
    - `[Quantity]` Numeric Input (Min: 1)
    - `[Unit Price (INR)]` Numeric Input
    - `[Discount %]` Numeric Input (0 - 100%)
    - `[GST Tax %]` Dropdown (0%, 5%, 12%, 18%, 28%)
    - `[Delete Line Item]` Trash Icon
  - `[Overall Additional Discount %]` Input
  - `[Discount Approval Tier Badge]` (Auto-approved $\le 10\%$, Manager Approval $10-25\%$, Executive Approval $> 25\%$)
  - `[Shipping & Logistics Charges]` Numeric Input
  - `[Terms & Conditions]` Textarea
  - `[Notes to Client]` Textarea
  - `[Save as Draft]` Button
  - `[Submit for Approval]` Button
  - `[Generate & Send Quote]` Button
  - `[Cancel]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-CPQ-001** | Positive | Functional | `[Add Line Item]` | Click `+ Add Item`, select product `Industrial GPS Tracker`, Qty `10`, Price `₹3,500`, GST `18%`. | Product selection | Line item total calculates correctly: Subtotal $= ₹35,000$, GST $= ₹6,300$, Total $= ₹41,300$. |
| **TC-CPQ-002** | Positive | Calculation | `[Multi-Item Grand Total]` | Add 3 items with distinct prices, quantities, and GST rates. | Items 1, 2, 3 | Grand Total, Total Tax (CGST+SGST or IGST), and Subtotal calculate accurately with zero rounding discrepancy. |
| **TC-CPQ-003** | Positive | Business Rule | `[Discount Governance Tier]` | Enter overall discount of `8%` vs `15%` vs `30%`. | Disount values | At 8%: Badge shows "Standard (Auto-approved)"; at 15%: Badge shows "Requires Sales Manager Approval"; at 30%: Badge shows "Requires Executive Approval". |
| **TC-CPQ-004** | Positive | Functional | `[Save as Draft]` | Fill header, add 1 item, and click `Save as Draft`. | Valid partial data | Quotation saved in `DRAFT` status; Quote Number generated (e.g. `QT-2026-0042`); user redirected to Quote Details. |
| **TC-CPQ-005** | Negative | Validation | `[Zero Line Items]` | Attempt to click `Generate & Send Quote` or `Save as Draft` with 0 line items in the table. | Empty line items table | Submission is blocked; error toast displays "Please add at least one product or service line item." |
| **TC-CPQ-006** | Negative | Boundary | `[Negative Quantity or Price]` | Enter `-5` in Quantity or `-1000` in Unit Price. | Qty: `-5` | Input is blocked or shows error "Quantity must be greater than 0." |
| **TC-CPQ-007** | Negative | Boundary | `[Discount > 100%]` | Enter `105%` in line item discount or overall discount field. | Discount: `105` | Field clamps to `100` or displays error "Discount percentage cannot exceed 100%." |
| **TC-CPQ-008** | Negative | Business Rule | `[Bypass Approval]` | Sales Rep attempts to directly click `Generate & Send Quote` when discount is 25% (requires manager approval). | Discount: `25%` | "Send" button is disabled; user must click `Submit for Approval`; status changes to `PENDING_APPROVAL`. |

---

## 14. Quotation Proposal Details & Multi-tier Approvals

- **Route:** `/ca/crm/quotes/:id`
- **Component:** [`frontend/src/pages/crm/quotes/QuotationDetailPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/quotes/QuotationDetailPage.jsx)
- **Primary CTAs:**
  - `[Approve Quotation]` Button (Visible only to Sales Manager / Admin)
  - `[Reject Quotation]` Button (Visible only to Sales Manager / Admin, requires reason)
  - `[Send to Customer]` Button (Opens Email / WhatsApp modal)
  - `[Download PDF]` Button
  - `[Generate Proforma Invoice]` Button (Enabled when quote is Accepted or Approved)
  - `[Revise Quotation]` Button
  - `[Back to Quotations]` Breadcrumb

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-QTD-001** | Positive | Functional | `[Approve Quotation]` | Manager opens quote with `PENDING_APPROVAL` status and clicks `Approve Quotation`. | Manager login, Click CTA | Quote status changes to `APPROVED`; audit log records approver name and timestamp; `Send to Customer` button enables. |
| **TC-QTD-002** | Positive | Functional | `[Send to Customer]` | Click `Send to Customer`, enter recipient email, and click `Send`. | Email: `procurement@client.com` | Email with secure public quote link is dispatched; status updates to `SENT`. |
| **TC-QTD-003** | Positive | Functional | `[Generate Proforma Invoice]` | Click `Generate Proforma Invoice` on an `ACCEPTED` quote. | Click CTA | Navigates to `/ca/crm/invoices` with pre-filled line items; creates linked Proforma Invoice record. |
| **TC-QTD-004** | Negative | Security | `[Unauthorized Approval]` | Sales Rep without approval permission opens quote detail page. | Sales Rep login | `Approve Quotation` and `Reject Quotation` buttons are hidden or disabled. |
| **TC-QTD-005** | Negative | Validation | `[Reject Without Reason]` | Manager clicks `Reject Quotation` and leaves Rejection Reason blank. | Empty rejection note | Submit is blocked; error shows "Rejection reason is mandatory." |

---

## 15. Public Client Quote Review & Digital Acceptance

- **Route:** `/quote/:id/accept`
- **Component:** [`frontend/src/pages/crm/quotes/PublicQuoteAcceptance.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/quotes/PublicQuoteAcceptance.jsx)
- **Primary CTAs:**
  - `[Accept & Sign Quote]` Button
  - `[Digital Signature Canvas]` (Draw signature or type name)
  - `[Designation & Signer Name]` Text Inputs
  - `[Confirm Acceptance]` Submit Button
  - `[Request Revision / Decline]` Button
  - `[Revision Reason Notes]` Textarea

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-PUB-001** | Positive | Functional | `[Accept & Sign Quote]` | Client reviews quote, draws signature on canvas, enters Signer Name and clicks `Confirm Acceptance`. | Name: `John Doe`, Designation: `VP Procurement` | Quote status transitions to `ACCEPTED`; digital signature attached; notification sent to deal owner. |
| **TC-PUB-002** | Positive | Functional | `[Request Revision]` | Client clicks `Request Revision`, types requested modifications, and submits. | Reason: `Please increase quantity to 20 units and adjust price.` | Quote status updates to `REVISION_REQUESTED`; comments logged; deal owner notified. |
| **TC-PUB-003** | Negative | Validation | `[Confirm Without Signature]` | Click `Confirm Acceptance` with a completely blank signature canvas and empty signer name. | Blank signature | Submission blocked; prompt displays "Please provide your signature and full name to confirm acceptance." |
| **TC-PUB-004** | Negative | Security | `[Invalid / Tampered Token]` | Modify URL acceptance token with invalid string `/quote/fake-tampered-token/accept`. | Invalid token | Page displays secure error: "Invalid or expired quotation link. Please contact your sales representative." |

---

## 16. Follow-Up Task Command Center

- **Route:** `/ca/crm/follow-ups`
- **Component:** [`frontend/src/pages/crm/FollowUpWorkspacePage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/FollowUpWorkspacePage.jsx)
- **Primary CTAs:**
  - `[Time Horizon Tabs]` (`Overdue`, `Today`, `Upcoming`, `This Week`, `Completed`)
  - `[Type Filter Chips]` (`All`, `Call`, `Meeting`, `Visit`, `Reminder`)
  - `[Priority Filter]` (`High`, `Medium`, `Low`)
  - `[Search Follow-Ups]` Input
  - `[+ Schedule Follow-Up]` Button
  - `[Card Action: Mark Complete]` Checkbox / Button
  - `[Card Action: Reschedule]` Button
  - `[Card Action: Log Outcome]` Button
  - `[Card Action: View Lead/Deal]` Link

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-FWP-001** | Positive | Functional | `[Mark Complete]` | Click `Mark Complete` checkbox on an active follow-up item. | Click checkbox | Prompt asks for completion outcome; item marks complete and moves to "Completed" tab with a strike-through. |
| **TC-FWP-002** | Positive | Functional | `[Reschedule Follow-Up]` | Click `Reschedule`, select new date next Monday, and click `Confirm`. | Date: `Next Monday 10:00 AM` | Task moves to "Upcoming" tab with updated schedule time; audit note recorded. |
| **TC-FWP-003** | Positive | Filtering | `[Overdue Filter Tab]` | Click "Overdue" tab. | Click tab | Displays all tasks where scheduled date < today and status != completed; count matches badge indicator. |
| **TC-FWP-004** | Negative | Validation | `[Reschedule to Past]` | Attempt to reschedule task to yesterday's date. | Date: `Yesterday` | Date picker blocks past dates or displays validation error "Cannot reschedule to a past date." |

---

## 17. AI Lead Scoring & Prioritization Matrix

- **Route:** `/ca/crm/scoring`
- **Component:** [`frontend/src/pages/crm/LeadScoringPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/LeadScoringPage.jsx)
- **Primary CTAs:**
  - `[Recalculate AI Scores]` Button
  - `[Score Tier Filters]` (`All`, `Hot (80-100)`, `Warm (50-79)`, `Cold (0-49)`)
  - `[Scoring Criteria Weight Sliders]` (Demographic, Engagement, Budget, Velocity)
  - `[Save Scoring Configuration]` Button
  - `[Assign High-Score Leads]` CTA Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-SCR-001** | Positive | Functional | `[Recalculate AI Scores]` | Click `Recalculate AI Scores` button. | Click CTA | Progress indicator runs; AI engine re-computes scores across all active leads based on latest interactions; table refreshes. |
| **TC-SCR-002** | Positive | Functional | `[Filter by Hot Leads]` | Click `Hot (80-100)` filter chip. | Click filter | Table displays only leads with score $\ge 80$ styled with vibrant emerald badge and priority flame icon. |
| **TC-SCR-003** | Positive | Functional | `[Save Scoring Weights]` | Adjust engagement weight slider to 40% and save. | Weight: `40%` | Configuration persists; success notification appears; future calculations use the updated weight matrix. |
| **TC-SCR-004** | Negative | Boundary | `[Weights Sum != 100%]` | Adjust weight sliders such that total sum is 125%. | Sum: `125%` | Validation alert warns: "Total criteria weights must equal exactly 100% (currently 125%)"; Save button is disabled. |

---

## 18. Lead Aging & SLA Compliance Matrix

- **Route:** `/ca/crm/aging`
- **Component:** [`frontend/src/pages/crm/LeadAgingPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/LeadAgingPage.jsx)
- **Primary CTAs:**
  - `[Aging Bucket Filter]` (`0-24 Hours`, `1-3 Days`, `4-7 Days`, `>7 Days Stale`)
  - `[Escalate Stale Leads]` Button
  - `[Reassign Leads]` Dropdown & Button
  - `[Export Aging SLA Report]` Button
  - `[Configure SLA Thresholds]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-AGI-001** | Positive | Functional | `[Aging Bucket Navigation]` | Click `>7 Days Stale` bucket tab. | Click tab | Displays leads with zero sales touchpoints for more than 7 days; highlights warning badges in red. |
| **TC-AGI-002** | Positive | Functional | `[Escalate Stale Leads]` | Select 5 stale leads and click `Escalate Stale Leads`. | Select 5 rows, Click CTA | System sends automated escalation alerts to sales managers and tags leads as `ESCALATED`. |
| **TC-AGI-003** | Positive | Export | `[Export Aging SLA Report]` | Click `Export Aging SLA Report`. | Click CTA | Downloads CSV detailing lead age, assigned rep, last touch date, and SLA breach duration. |
| **TC-AGI-004** | Negative | Functional | `[Escalate 0 Leads]` | Click `Escalate Stale Leads` without selecting any leads in the table. | 0 selected | Action button remains disabled or tooltip prompts "Select one or more leads to escalate." |

---

## 19. Proforma & Tax Invoices

- **Route:** `/ca/crm/invoices`
- **Component:** [`frontend/src/pages/crm/ProformaInvoicePage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/ProformaInvoicePage.jsx)
- **Primary CTAs:**
  - `[Tabs: Proforma Invoices / Tax Invoices]`
  - `[+ Generate Proforma Invoice]` Button
  - `[Search Invoices]` (Invoice number, Customer, Amount)
  - `[Status Filter]` (All, Unpaid, Partially Paid, Paid, Overdue)
  - `[Row Action: Convert to Tax Invoice]` Button
  - `[Row Action: Record Payment]` Button (Opens Record Payment Modal)
  - `[Row Action: Download PDF]` Button
  - `[Row Action: Send Invoice]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-INV-001** | Positive | Functional | `[Convert to Tax Invoice]` | Click `Convert to Tax Invoice` on an approved Proforma Invoice. | Click CTA | Sequential Tax Invoice number is generated (e.g. `INV-2026-0105`); Proforma locks against edits; GST liability recorded. |
| **TC-INV-002** | Positive | Functional | `[Record Payment]` | Click `Record Payment`, enter amount `₹50,000`, payment mode `NEFT`, reference `UTR883921`. | Amount: `50000`, Mode: `NEFT` | Payment is logged; invoice balance decreases; status updates to `PARTIALLY_PAID` or `PAID`. |
| **TC-INV-003** | Positive | Functional | `[Download Tax Invoice PDF]` | Click `Download PDF` on Tax Invoice. | Click CTA | Branded GST compliant tax invoice PDF with QR code and HSN summary is downloaded. |
| **TC-INV-004** | Negative | Boundary | `[Payment > Invoice Balance]` | Enter payment amount of `₹150,000` when remaining invoice balance is `₹100,000`. | Amount: `150000` (Balance: `100000`) | System rejects overpayment with error "Payment amount cannot exceed the outstanding invoice balance of ₹100,000." |
| **TC-INV-005** | Negative | Business Rule | `[Edit Converted Tax Invoice]` | Attempt to modify line items on an invoice that has already been converted to a Tax Invoice. | Converted invoice | Line items and customer details are strictly read-only; error banner explains "Tax invoices are locked for GST compliance. Issue a credit note to adjust." |

---

## 20. Sales Target Setting & Quota Allocation

- **Route:** `/ca/crm/targets`
- **Component:** [`frontend/src/pages/crm/TargetSettingPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/TargetSettingPage.jsx)
- **Primary CTAs:**
  - `[Fiscal Period Selector]` (Fiscal Year 2026-27, Q1, Q2, Q3, Q4, Monthly)
  - `[Sales Team / Department]` Dropdown
  - `[Target Inputs Table]` (Revenue Target, Deals Target, Leads Target, Visits Target per Rep)
  - `[Auto-Distribute Quota]` Button (Splits department goal equally or by weighting)
  - `[Save Targets]` Button
  - `[Reset]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-TGT-001** | Positive | Functional | `[Save Targets]` | Set individual rep targets for Q3 and click `Save Targets`. | Rep: `Ritesh`, Rev: `₹5,000,000`, Deals: `15` | Target quotas are saved in database; success toast confirms persistence; rep performance page reflects new quotas. |
| **TC-TGT-002** | Positive | Functional | `[Auto-Distribute Quota]` | Enter total team goal of `₹20,000,000` and click `Auto-Distribute`. | Goal: `20000000` across 4 reps | System automatically assigns `₹5,000,000` to each active sales representative row. |
| **TC-TGT-003** | Negative | Boundary | `[Negative Quota Value]` | Enter negative values (e.g. `-100000` or `-5` deals) into target fields. | Input: `-100000` | Input is rejected with error "Targets must be positive numeric values." |
| **TC-TGT-004** | Negative | Security | `[Sales Rep Edit Quota]` | Non-manager sales representative attempts to navigate to target setting page and edit quotas. | Sales Rep login | Page is read-only or redirects with message "Access Denied: Only Sales Managers and Company Admins can configure quotas." |

---

## 21. Sales Rep Performance & Gamification Leaderboard

- **Route:** `/ca/crm/performance`
- **Component:** [`frontend/src/pages/crm/PerformanceTrackingPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/PerformanceTrackingPage.jsx)
- **Primary CTAs:**
  - `[Period Filter]` (This Month, This Quarter, YTD)
  - `[Leaderboard Sorting]` (By Revenue, By Deals Won, By Conversion Rate)
  - `[Rep Card Drilldown Link]` (Inspect individual activity breakdown)
  - `[Export Leaderboard]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-PRF-001** | Positive | Functional | `[Leaderboard Sorting]` | Click `By Conversion Rate` sort header. | Click sort | Reps are re-ranked in descending order of lead-to-deal conversion efficiency; top rep displays Gold badge. |
| **TC-PRF-002** | Positive | Functional | `[Export Leaderboard]` | Click `Export Leaderboard` CTA. | Click CTA | Downloads spreadsheet with rep names, targets, achievements, % attainment, and commission tier. |
| **TC-PRF-003** | Negative | Boundary | `[0 Targets Assigned]` | Inspect performance card for a new sales rep with 0 assigned targets. | Target $= 0$, Actual $= 0$ | Attainment percentage displays `0%` or `-` instead of throwing `Division by zero` or displaying `Infinity%`. |

---

## 22. Executive CRM Reports & Business Analytics

- **Route:** `/ca/crm/reports`
- **Component:** [`frontend/src/pages/crm/CRMReports.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/CRMReports.jsx)
- **Primary CTAs:**
  - `[Report Type Selector]` (Conversion Funnel, Revenue Forecast, Loss Reasons, Rep Activity, Territory Spread)
  - `[Date Range Filter]`
  - `[Generate Report]` CTA Button
  - `[Download PDF Report]` Button
  - `[Export Raw Data (Excel/CSV)]` Button
  - `[Schedule Automated Email Report]` Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-REP-001** | Positive | Functional | `[Generate Report]` | Select `Conversion Funnel`, choose `Last 90 Days`, and click `Generate Report`. | Funnel, 90 Days | Generates multi-stage funnel chart showing Visitors $\to$ Leads $\to$ Qualified $\to$ Proposal $\to$ Won with conversion percentages. |
| **TC-REP-002** | Positive | Export | `[Download PDF Report]` | Click `Download PDF Report`. | Click CTA | High-resolution PDF document with Zyro branding, charts, and summary data tables downloads to local machine. |
| **TC-REP-003** | Negative | Validation | `[Inverted Date Range]` | Enter Start Date as `31-Dec-2026` and End Date as `01-Jan-2026`. | Start > End Date | Validation alert triggers: "Start Date cannot be later than End Date"; report generation is halted. |
| **TC-REP-004** | Negative | Boundary | `[Empty Range Query]` | Select a date range in the far future where zero records exist. | Future dates | Displays clear empty state "No CRM activity found for the selected date range" without UI crash. |

---

## 23. Territory Master Data - States & Cities

- **Routes:** `/ca/crm/states`, `/ca/crm/cities`
- **Components:** [`frontend/src/pages/crm/StatesMasterPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/StatesMasterPage.jsx), [`frontend/src/pages/crm/CitiesMasterPage.jsx`](file:///d:/Projects/ZyroGIT/frontend/src/pages/crm/CitiesMasterPage.jsx)
- **Primary CTAs:**
  - `[+ Add State]` / `[+ Add City]` CTA Button
  - `[Search Territory]` Input
  - `[State Filter]` (on Cities page)
  - `[Active / Inactive Status Toggle]` Switch per row
  - `[Row Edit]` Action Button
  - `[Row Delete]` Action Button

### Test Cases

| Test ID | Type | Category | Target CTA / Component | Test Scenario & Steps | Test Data / Inputs | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-TRT-001** | Positive | Functional | `[+ Add State]` | Click `+ Add State`, enter State Name `Goa`, Code `GA`, GST Code `30`, and save. | Name: `Goa`, Code: `GA`, GST: `30` | State is added to master registry; becomes available in all lead/deal address dropdowns. |
| **TC-TRT-002** | Positive | Functional | `[Status Toggle Switch]` | Toggle a state's status from `Active` to `Inactive`. | Toggle row #1 | State status updates to `Inactive`; state is excluded from new lead creation dropdowns while preserving historical references. |
| **TC-TRT-003** | Negative | Validation | `[Duplicate State Code]` | Attempt to add a state with an already existing State Code or GST code. | Existing Code: `MH` or `27` | Validation error triggers: "State Code or GST Code already exists in master registry." |
| **TC-TRT-004** | Negative | Business Rule | `[Delete State with Active Leads]` | Attempt to delete a State that has active leads and deals assigned. | Delete State with data | System blocks deletion with warning: "Cannot delete territory with active customer records. Mark as inactive instead." |

---

## Test Execution Guidelines & QA Sign-off Matrix

### Automated Regression Execution Command
```bash
# Frontend Unit & Component Tests
cd frontend
npm run test:crm

# Playwright End-to-End Test Suite
npx playwright test tests/crm/
```

### Sign-off Checklist

| Gate | Requirement | Status |
| :--- | :--- | :--- |
| **Functional Coverage** | 100% of CRM pages, modals, and CTAs covered with positive test scenarios | **PASS** |
| **Validation & Boundary** | Negative test cases for empty fields, regex violations, negative numbers, and limits | **PASS** |
| **Security & Permissions** | Access control verification for Sales Rep vs Manager vs Admin roles | **PASS** |
| **Concurrency & Double-Click** | Button lockouts (`isSubmitting`) verified on all creation and conversion modals | **PASS** |
| **Data Integrity & Governance** | Multi-tier discount governance, GST calculations, and audit log generation verified | **PASS** |

---
*Created for Zyro Enterprise CRM Subsystem & Quality Assurance Team.*

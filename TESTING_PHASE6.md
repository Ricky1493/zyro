# Phase 6: Visit Management & Field Sales Testing Guide

## 1. Prerequisites
- Log in as a `CompanyAdmin` or `Sales Executive`.
- Ensure `fsVisitManagement` feature flag is enabled in Company Settings -> Module Configurations.

## 2. Testing Steps (End-to-End Flow)

### Step 1: Create a Beat Plan
1. Navigate to **Field Sales** -> **Beat Plans**.
2. Click **Create Beat Plan**.
3. Fill in the Beat Name, Route, Day of Week, and assign a Sales Executive.
4. Add items (targets) using the **Add Target** button (provide existing Dealer ID or Customer ID).
5. Click **Save Beat Plan**.
   - *Expected:* Beat plan appears in the list view.

### Step 2: Plan a Visit
1. Navigate to **Field Sales** -> **Visit Management**.
2. Click **Plan Visit**.
3. Fill in the Date, Time, Visit Type (e.g., Dealer Visit), Purpose, Priority.
4. Select the target Dealer ID (from the Beat Plan or otherwise).
5. Click **Save Visit Plan**.
   - *Expected:* Visit appears in the Visit List with status `Planned`.

### Step 3: Check-In to Visit
1. In the **Visit List**, click the Eye icon (`Visibility`) for the newly created visit.
2. In the **Visit Details** page, click the **Check In** button.
   - *Expected:* Status changes to `In Progress`. The 'Check-In/Out' tab now shows the Check-in Time.

### Step 4: Add Visit Notes
1. Navigate to the **Notes** tab.
2. Click **Add Note**.
3. Enter Discussion Summary and Next Action.
4. Click **Save Note**.
   - *Expected:* Note appears in the Notes tab.

### Step 5: Record Outcome & Complete
1. Navigate to the **Outcome & Orders** tab.
2. Click **Record Outcome & Complete**.
3. Enter Outcome (e.g., 'Order Collected') and Notes.
4. Click **Complete Visit**.
   - *Expected:* Status changes to `Completed`. The 'Check-In/Out' tab automatically shows the Checkout Time and Duration.

### Step 6: Verify Dashboard
1. Navigate to **Field Sales** -> **Visit Dashboard**.
2. *Expected:* 'Today's Visits' and 'Completed Visits' KPIs should have incremented. The recent visit should appear in the table.

## 3. SQL Verification Queries
Run these queries in the database to verify data integrity:

```sql
-- Verify Beat Plan Creation
SELECT * FROM beat_plans ORDER BY id DESC LIMIT 1;
SELECT * FROM beat_plan_items WHERE beat_plan_id = (SELECT MAX(id) FROM beat_plans);

-- Verify Visit Creation & Updates
SELECT id, visit_number, status, purpose FROM visits ORDER BY id DESC LIMIT 1;

-- Verify Check-in/Check-out times
SELECT * FROM visit_checkin_checkout WHERE visit_id = (SELECT MAX(id) FROM visits);

-- Verify Visit Notes
SELECT * FROM visit_notes WHERE visit_id = (SELECT MAX(id) FROM visits);

-- Verify Visit Outcome
SELECT * FROM visit_outcomes WHERE visit_id = (SELECT MAX(id) FROM visits);
```

## 4. Frontend Validation Checklist
- [x] 'Plan Visit' form correctly handles 'Visit Type' to clear irrelevant target fields (e.g., clears `dealerId` if type is `Lead Visit`).
- [x] 'Check In' button is only available when status is `Planned`.
- [x] 'Check Out' and 'Record Outcome' buttons are only available when status is `In Progress`.
- [x] Dashboard handles both camelCase and PascalCase properties gracefully.
- [x] Dealer Detail page links to the filtered Visit List.

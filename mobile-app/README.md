# 📱 Zyro Field Sales & Visit Management — Mobile App HTML Prototype

This folder contains the complete, interactive, standalone HTML mockup for the **Zyro Field Sales & Visit Management Mobile Application**.

> [!NOTE]
> This is a completely standalone folder. It does not modify or depend on any existing files in `frontend/`, `backend/`, or `commerce-website/`.

---

## 🚀 How to Run & Test

### Option 1: Direct File Open (Zero Setup)
- Double-click [index.html](file:///e:/W2WW/Projects/Zyro/mobile-app/index.html) or right-click -> **Open with Google Chrome / Edge / Safari**.

### Option 2: Local HTTP Server (Optional)
If you want to view it over local network or test on a physical smartphone:
```powershell
# From this folder:
npx serve -l 3000
```
Then open `http://<your-ip>:3000` on your smartphone browser.

---

## 📱 Features & Interactive Flows in this Mockup

1. **Dual Responsive Layout**:
   - **Desktop**: Displays inside an interactive iPhone 16 Pro frame with a quick screen switcher pill bar, active role pill, and dynamic island.
   - **Mobile Phone**: Expands seamlessly to edge-to-edge native full-screen layout with touch-friendly bottom navigation.

2. **Screen 0: Login with Email & Password**:
   - Brand logo and workspace indicator (`Gabriel India Workspace`).
   - Role switcher tabs: **Sales Executive** vs **Sales Manager**.
   - Email address input and Password input with interactive **show/hide password eye toggle**.
   - Pre-filled Company Code `GAB001` and "Remember on this device" checkbox.
   - 1-Tap fast login demo buttons (`👤 Amit Kumar - Exec` / `👔 Ritesh - Manager`).

3. **Screen 1: Sales Executive Dashboard**:
   - Personalized header: `Good morning, Amit 👋 (EMP-004)`.
   - Shift & GPS Attendance active status banner (`09:12 AM • Start Meter: 12,450 km`).
   - 4 KPI metric cards:
     - Today's Visits: `2 / 5 Completed` (40% progress bar)
     - Orders Booked: `₹24,500` (Target: ₹35,000 • 70%)
     - Distance Traveled: `18.4 km`
     - Strike Rate: `67%` (2 orders from 3 visited outlets)
   - 4-grid quick field actions: `Beat Plan`, `Check-In`, `Book Order`, `New Outlet`.
   - Spotlight active corridor (`RT-0001 • Delhi Central`) and next upcoming stop (`Sharma Auto Spares`).
   - Monthly incentive meter (`₹4,20,000 / ₹6,00,000 • Earned Bonus: ₹12,400`).

4. **Screen 2: Sales Manager Dashboard**:
   - Personalized header: `Welcome, Manager Ritesh • Delhi & NCR Territory`.
   - 4 manager telemetry cards:
     - Team Bookings Today: `₹1,48,200` (74% of target)
     - Team Visits Completed: `24 / 35` (68% velocity)
     - Reps on Ground: `6 / 7 Active` (Live GPS telemetry)
     - Route Compliance: `92%`
   - **Urgent Action: Pending Field Order Approvals**:
     - Displays pending orders booked by field reps (e.g. Amit Kumar's ₹11,479 order stamped `[FIELD SALES VISIT]`).
     - **1-Click "Approve & Release"** button that confirms the order and triggers warehouse inventory reservation in real-time.
   - Live Rep Telemetry Feed (status, battery %, checked-in outlet, booked volume).

5. **Screen 3: Morning Attendance & GPS Punch-in**:
   - Shift start lock with GPS accuracy.
   - Starting vehicle odometer entry (`12,450 km`) and photo capture simulator.

6. **Screen 4: Beat Route & Customer Stops**:
   - Route progress meter (`2 / 5 Visited • ₹24,500 Booked`).
   - 5 customer stops with status tags (`Completed`, `In Progress`, `Planned`).
   - 1-tap Google Maps directions and direct phone call triggers.

7. **Screen 5: In-Store Check-in & Geo-Fence Radar**:
   - Live geo-fence distance indicator (`42m away • Inside Geo-Fence`).
   - Real-time visit duration stopwatch.
   - Storefront camera snap with GPS watermark stamp.
   - In-store audit checklist (Stock audit, competitive pricing, payment collection).

8. **Screen 6: On-Field Spot Order Booking**:
   - Real-time SKU search (Brake pads, engine oil, filters).
   - Quantity adjustment steppers with automatic wholesale tier discounts (`-5%`) and GST 18% calculation.
   - **Confirm & Submit Order** action (WhatsApp invoice removed per instruction).
   - Order confirmation modal displaying auto-stamped remarks `[FIELD SALES VISIT]` with status `Pending Approval`.

9. **Screen 7: 60-Second New Customer Outlet Onboarding**:
   - Quick onboarding form for new retailers.
   - One-tap GPS latitude/longitude capture.
   - Shop storefront photo capture.
   - Route corridor assignment.

10. **Screen 8: Evening Punch-Out & Daily Scorecard**:
    - Closing vehicle odometer entry (`12,492 km`).
    - Automatic distance computation (`42.0 KM Logged`).
    - Summary scorecard: 5 Visits Completed, ₹35,979 Booked, ₹18,200 Payments Received.

11. **Interactive Offline Mode Toggle**:
    - Click "Mode: Online (5G)" at any time to simulate dropping connection into Offline SQLite mode.
    - Demonstrates local queuing and automatic re-sync when connectivity returns.

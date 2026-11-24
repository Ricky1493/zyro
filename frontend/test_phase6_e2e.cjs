const axios = require('axios');
const fs = require('fs');

async function test() {
  let log = '';
  const print = (msg) => {
    console.log(msg);
    log += msg + '\n';
  };

  try {
    print("=== 1. Logging in as Company Admin ===");
    const creds = [
      { email: 'companyadmin@zyro.com', password: 'Admin@123', companyCode: 'ZYRODEMO' },
      { email: 'ca@zyro.com', password: 'Admin@123', companyCode: 'ZYRODEMO' },
      { email: 'admin@zyro.com', password: 'Admin@123', companyCode: 'ZYRODEMO' },
      { email: 'ca1@zyro.com', password: 'Admin@123', companyCode: 'ZYRODEMO' }
    ];

    let token = null;
    let companyId = null;
    let userId = null;

    for (const cred of creds) {
      try {
        print(`Trying login with ${cred.email}...`);
        const loginRes = await axios.post('http://localhost:5000/api/ca/auth/login', cred);
        token = loginRes.data.data.accessToken;
        companyId = loginRes.data.data.companyId;
        userId = loginRes.data.data.id;
        print(`Success! Token received. Company ID: ${companyId}, User ID: ${userId}`);
        break;
      } catch (err) {
        print(`Failed for ${cred.email}: ${err.response?.data?.message || err.message}`);
      }
    }

    if (!token) {
      print("All login attempts failed. Exiting.");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    // Fetch related entities
    print("\n=== Fetching Entities (Leads, Customers, Dealers) ===");
    const leadsRes = await axios.get(`http://localhost:5000/api/crm/${companyId}/leads`, { headers });
    const leads = leadsRes.data.data?.items || [];
    let leadId = leads.length > 0 ? leads[0].id : null;

    const customersRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/customers`, { headers });
    const customers = customersRes.data.data?.items || [];
    let customerId = customers.length > 0 ? customers[0].id : null;

    const dealersRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/dealers`, { headers });
    const dealers = dealersRes.data.data?.items || [];
    let dealerId = dealers.length > 0 ? dealers[0].id : null;

    print(`Lead ID: ${leadId}, Customer ID: ${customerId}, Dealer ID: ${dealerId}`);

    // TEST CASE 1 & 2: Create Lead Visit
    print("\n=== TEST CASE 1 & 2: Create Lead Visit ===");
    let visitId = null;
    let visitNumber = null;
    if (leadId) {
      const visitData = {
        employeeId: userId,
        visitDate: new Date().toISOString().split('T')[0],
        visitTime: "10:00:00",
        visitType: 'Lead Visit',
        leadId: leadId,
        purpose: 'E2E Testing Lead Visit',
        priority: 'High',
        remarks: 'Test remarks'
      };
      const visitRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/visits`, visitData, { headers });
      visitId = visitRes.data.data.id;
      visitNumber = visitRes.data.data.visitNumber;
      print(`Visit Saved. ID: ${visitId}, Number: ${visitNumber}`);
    } else {
      print("No Lead found to create Lead Visit.");
    }

    // TEST CASE 3: Create Dealer Visit
    print("\n=== TEST CASE 3: Create Dealer Visit ===");
    let dealerVisitId = null;
    if (dealerId) {
      const visitData = {
        employeeId: userId,
        visitDate: new Date().toISOString().split('T')[0],
        visitTime: "11:00:00",
        visitType: 'Dealer Visit',
        dealerId: dealerId,
        purpose: 'E2E Testing Dealer Visit',
        priority: 'Medium'
      };
      const visitRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/visits`, visitData, { headers });
      dealerVisitId = visitRes.data.data.id;
      print(`Dealer Visit Saved. ID: ${dealerVisitId}`);
    }

    // TEST CASE 4: Create Customer Visit
    print("\n=== TEST CASE 4: Create Customer Visit ===");
    let customerVisitId = null;
    if (customerId) {
      const visitData = {
        employeeId: userId,
        visitDate: new Date().toISOString().split('T')[0],
        visitTime: "12:00:00",
        visitType: 'Customer Visit',
        customerId: customerId,
        purpose: 'E2E Testing Customer Visit',
        priority: 'Low'
      };
      const visitRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/visits`, visitData, { headers });
      customerVisitId = visitRes.data.data.id;
      print(`Customer Visit Saved. ID: ${customerVisitId}`);
    }

    const testVisitId = visitId || dealerVisitId || customerVisitId;
    if (!testVisitId) {
      print("Could not create any visit to proceed. Aborting further tests.");
      return;
    }

    // TEST CASE 5: GPS Check-In
    print("\n=== TEST CASE 5: GPS Check-In ===");
    const checkinData = {
      lat: 19.0760,
      lng: 72.8777,
      address: 'Test Checkin Address, Mumbai',
      deviceInfo: 'E2E Test Script'
    };
    const checkinRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/visits/${testVisitId}/checkin`, checkinData, { headers });
    print(`Checkin Status: ${checkinRes.data.message}`);

    // TEST CASE 6: GPS Check-Out
    print("\n=== TEST CASE 6: GPS Check-Out ===");
    const checkoutData = {
      lat: 19.0760,
      lng: 72.8777,
      address: 'Test Checkout Address, Mumbai'
    };
    const checkoutRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/visits/${testVisitId}/checkout`, checkoutData, { headers });
    print(`Checkout Status: ${checkoutRes.data.message}`);

    // TEST CASE 7: Add Visit Notes
    print("\n=== TEST CASE 7: Add Visit Notes ===");
    const notesData = {
      discussionSummary: 'Had a great meeting about new products.',
      requirements: 'Needs new catalog next week',
      competitorInfo: 'Using XYZ currently',
      nextAction: 'Follow up call',
      followUpDate: '2026-07-01',
      remarks: 'Notes from E2E test'
    };
    const notesRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/visits/${testVisitId}/notes`, notesData, { headers });
    print(`Notes Saved. Note ID: ${notesRes.data.data.noteId}`);

    // TEST CASE 9: Outcome (Order on behalf placeholder)
    print("\n=== TEST CASE 9: Outcome (Order On Behalf) ===");
    const outcomeData = {
      outcome: 'Order Collected',
      orderId: null, // Placeholder since we didn't create an order in this script
      notes: 'Order collected during visit'
    };
    const outcomeRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/visits/${testVisitId}/outcomes`, outcomeData, { headers });
    print(`Outcome Saved. Outcome ID: ${outcomeRes.data.data.outcomeId}`);

    // TEST CASE 10: Beat Plan Creation
    print("\n=== TEST CASE 10: Beat Plan Creation ===");
    const beatData = {
      beatName: 'E2E Test Beat Plan',
      salesExecutiveId: userId,
      area: 'Mumbai Central',
      route: 'Route A',
      dayOfWeek: 'Monday',
      status: 'Active',
      items: []
    };
    if (dealerId) beatData.items.push({ sequenceNumber: 1, dealerId: dealerId, visitFrequency: 'Weekly' });
    if (customerId) beatData.items.push({ sequenceNumber: 2, customerId: customerId, visitFrequency: 'Monthly' });

    const beatRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/beatplans`, beatData, { headers });
    print(`Beat Plan Saved. ID: ${beatRes.data.data.id}`);

    // Fetch Visits Grid
    print("\n=== Verify Visit Grid ===");
    const visitGrid = await axios.get(`http://localhost:5000/api/companies/${companyId}/visits`, { headers });
    print(`Total Visits in Grid: ${visitGrid.data.data.totalCount}`);

    print("\nAll E2E Phase 6 flows executed successfully!");
    fs.writeFileSync('../testresult_visits.txt', log);
    print("Log written to testresult_visits.txt in root folder");

  } catch (err) {
    print(`Error occurred: ${err.response?.status} ${JSON.stringify(err.response?.data || err.message)}`);
    fs.writeFileSync('../testresult_visits.txt', log);
  }
}

test();

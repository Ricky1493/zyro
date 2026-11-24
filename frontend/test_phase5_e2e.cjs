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
      { email: 'companyadmin@zyro.com', password: 'Admin@123' },
      { email: 'ca@zyro.com', password: 'Admin@123' },
      { email: 'admin@zyro.com', password: 'Admin@123' },
      { email: 'ca1@zyro.com', password: 'Admin@123' }
    ];

    let token = null;
    let companyId = null;

    for (const cred of creds) {
      try {
        print(`Trying login with ${cred.email}...`);
        const loginRes = await axios.post('http://localhost:5000/api/ca/auth/login', cred);
        token = loginRes.data.data.accessToken;
        companyId = loginRes.data.data.companyId;
        print(`Success! Token received. Company ID: ${companyId}`);
        break;
      } catch (err) {
        print(`Failed for ${cred.email}`);
      }
    }

    if (!token) {
      print("All login attempts failed. Exiting.");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    print("\n=== 2. Fetching Dealers & Products ===");
    const dealersRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/dealers`, { headers });
    const dealers = dealersRes.data.data?.items || [];
    if (dealers.length === 0) {
      print("No dealers found. Cannot proceed with E2E test.");
      return;
    }
    const targetDealer = dealers[0];
    print(`Using Dealer: ${targetDealer.dealerName} (ID: ${targetDealer.id})`);

    const productsRes = await axios.get(`http://localhost:5000/api/catalog/${companyId}/products`, { headers });
    const products = productsRes.data.data?.items || [];
    if (products.length === 0) {
      print("No products found.");
      return;
    }
    const targetProduct = products[0];
    print(`Using Product: ${targetProduct.productName} (ID: ${targetProduct.id}, Price: ₹${targetProduct.price})`);

    print("\n=== 3. Creating a Draft Dealer Order (Qty: 5) ===");
    const orderData = {
      orderSource: 'Company Admin',
      orderType: 'Dealer Order',
      dealerId: targetDealer.id,
      paymentMode: 'Dealer Credit',
      orderStatus: 'Draft',
      remarks: 'Automated E2E Test Order',
      totalQty: 5,
      totalAmount: targetProduct.price * 5,
      discountAmount: 0,
      taxAmount: 0,
      shippingCharge: 100,
      netAmount: (targetProduct.price * 5) + 100,
      items: [
        {
          productId: targetProduct.id,
          variantId: null,
          quantity: 5,
          rate: targetProduct.price,
          discount: 0,
          tax: 0,
          amount: targetProduct.price * 5,
          netAmount: targetProduct.price * 5
        }
      ],
      addresses: [
        {
          addressType: 'Shipping',
          contactPerson: targetDealer.dealerName,
          mobile: '9876543210',
          addressLine1: 'Dealer Shop 1',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001'
        }
      ]
    };

    const orderCreateRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/orders`, orderData, { headers });
    const createdOrderId = orderCreateRes.data.data.id;
    const orderNumber = orderCreateRes.data.data.orderNumber;
    print(`Success! Order created: ID: ${createdOrderId}, Number: ${orderNumber}`);

    print("\n=== 4. Approving the Order ===");
    const approveRes = await axios.put(`http://localhost:5000/api/companies/${companyId}/orders/${createdOrderId}/status`, 
      { status: 'Approved' }, 
      { headers: { ...headers, 'X-Status-Remarks': 'Approve automated E2E test order' } }
    );
    print(`Approve API response: ${approveRes.data.message}`);

    print("\n=== 5. Partial Dispatch (Qty: 2) ===");
    const dispatchData1 = {
      orderId: createdOrderId,
      courierName: 'DHL',
      trackingNumber: 'TRK-PART-123',
      remarks: 'Partial dispatch test',
      status: 'Dispatched',
      items: [
        {
          productId: targetProduct.id,
          variantId: null,
          quantityDispatched: 2
        }
      ]
    };
    const dispatchRes1 = await axios.post(`http://localhost:5000/api/companies/${companyId}/dispatch`, dispatchData1, { headers });
    print(`Partial dispatch created: Number: ${dispatchRes1.data.data.dispatchNumber}`);
    
    const orderAfterPart = await axios.get(`http://localhost:5000/api/companies/${companyId}/orders/${createdOrderId}`, { headers });
    print(`Order Status after Partial Dispatch: ${orderAfterPart.data.data.orderStatus}`);

    print("\n=== 6. Full Dispatch (Remaining Qty: 3) ===");
    const dispatchData2 = {
      orderId: createdOrderId,
      courierName: 'FedEx',
      trackingNumber: 'TRK-FULL-456',
      remarks: 'Final dispatch test',
      status: 'Dispatched',
      items: [
        {
          productId: targetProduct.id,
          variantId: null,
          quantityDispatched: 3
        }
      ]
    };
    const dispatchRes2 = await axios.post(`http://localhost:5000/api/companies/${companyId}/dispatch`, dispatchData2, { headers });
    print(`Full dispatch created: Number: ${dispatchRes2.data.data.dispatchNumber}`);

    const orderAfterFull = await axios.get(`http://localhost:5000/api/companies/${companyId}/orders/${createdOrderId}`, { headers });
    print(`Order Status after Full Dispatch: ${orderAfterFull.data.data.orderStatus}`);

    print("\n=== 7. Create Return Request (Qty: 1) ===");
    const returnData = {
      orderId: createdOrderId,
      reason: 'Item defective upon delivery',
      items: [
        {
          productId: targetProduct.id,
          variantId: null,
          quantityReturned: 1,
          condition: 'Defective'
        }
      ]
    };
    const returnCreateRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/returns`, returnData, { headers });
    const returnId = returnCreateRes.data.data.id;
    print(`Return request created: ID: ${returnId}, Number: ${returnCreateRes.data.data.returnNumber}`);

    print("\n=== 8. Approve Return ===");
    const approveRetRes = await axios.put(`http://localhost:5000/api/companies/${companyId}/returns/${returnId}/status`,
      { status: 'Approved', remarks: 'Test return approval' }, { headers }
    );
    print(`Return Approve API response: ${approveRetRes.data.message}`);

    print("\n=== 9. Verify Order Dashboard ===");
    const dashRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/reports/dashboard`, { headers });
    print(`Dashboard Total Orders: ${dashRes.data.data.totalOrders}`);
    print(`Dashboard Revenue: ₹${dashRes.data.data.totalRevenue}`);
    print(`Dashboard Pending Approvals: ${dashRes.data.data.pendingApprovals}`);

    print("\nAll E2E flows executed successfully!");
    fs.writeFileSync('../testresult_orders.txt', log);
    print("Log written to testresult_orders.txt in root folder");

  } catch (err) {
    print(`Error occurred: ${err.response?.status} ${JSON.stringify(err.response?.data || err.message)}`);
    fs.writeFileSync('../testresult_orders.txt', log);
  }
}

test();

const axios = require('axios');

async function test() {
  try {
    console.log("=== 1. Logging in as Company Admin ===");
    const loginRes = await axios.post('http://localhost:5000/api/ca/auth/login', {
      email: 'companyadmin@zyro.com',
      password: 'Admin@123',
      companyCode: 'ZYRODEMO'
    });
    const token = loginRes.data.data.accessToken;
    const companyId = loginRes.data.data.companyId;
    console.log("Success! Token received. Company ID:", companyId);

    const headers = { Authorization: `Bearer ${token}` };

    console.log("\n=== 2. Fetching Customers & Products to get active IDs ===");
    const customersRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/customers`, { headers });
    const customers = customersRes.data.data?.items || [];
    if (customers.length === 0) {
      console.log("No customers found. Cannot proceed with order creation test.");
      return;
    }
    const targetCustomer = customers[0];
    console.log(`Using Customer: ${targetCustomer.customerName} (ID: ${targetCustomer.id})`);

    const productsRes = await axios.get(`http://localhost:5000/api/catalog/${companyId}/products`, { headers });
    const products = productsRes.data.data?.items || [];
    if (products.length === 0) {
      console.log("No products found. Cannot proceed with order creation test.");
      return;
    }
    const targetProduct = products[0];
    const targetPrice = targetProduct.sellingPrice || targetProduct.mrp || 100.00;
    console.log(`Using Product: ${targetProduct.productName} (ID: ${targetProduct.id}, Price: ₹${targetPrice})`);

    console.log("\n=== 3. Creating a Draft Customer Order ===");
    const orderData = {
      orderSource: 'Company Admin',
      orderType: 'Customer Order',
      customerId: targetCustomer.id,
      paymentMode: 'Cash',
      orderStatus: 'Draft',
      remarks: 'Automated test order creation',
      totalQty: 2,
      totalAmount: targetPrice * 2,
      discountAmount: 0.00,
      taxAmount: 0.00,
      shippingCharge: 50.00,
      netAmount: (targetPrice * 2) + 50.00,
      items: [
        {
          productId: targetProduct.id,
          variantId: null,
          quantity: 2,
          rate: targetPrice,
          discount: 0,
          tax: 0,
          amount: targetPrice * 2,
          netAmount: targetPrice * 2
        }
      ],
      addresses: [
        {
          addressType: 'Billing',
          contactPerson: targetCustomer.customerName,
          mobile: '9876543210',
          addressLine1: 'Test Billing St 101',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001'
        },
        {
          addressType: 'Shipping',
          contactPerson: targetCustomer.customerName,
          mobile: '9876543210',
          addressLine1: 'Test Shipping St 202',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001'
        }
      ]
    };

    const orderCreateRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/orders`, orderData, { headers });
    const createdOrderId = orderCreateRes.data.data.id;
    const orderNumber = orderCreateRes.data.data.orderNumber;
    console.log(`Success! Order created: ID: ${createdOrderId}, Number: ${orderNumber}`);

    console.log("\n=== 4. Fetching Order Details by ID ===");
    const orderGetRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/orders/${createdOrderId}`, { headers });
    const order = orderGetRes.data.data;
    console.log("Order retrieved successfully!");
    console.log("Status:", order.orderStatus);
    console.log("Items count:", order.items?.length);
    console.log("Addresses count:", order.addresses?.length);
    console.log("Status History logs:", order.statusHistory?.map(h => `${h.newStatus}: ${h.remarks}`));

    console.log("\n=== 5. Approving the Order ===");
    const approveRes = await axios.put(`http://localhost:5000/api/companies/${companyId}/orders/${createdOrderId}/status`, 
      { status: 'Approved' }, 
      { headers: { ...headers, 'X-Status-Remarks': 'Approve automated test order' } }
    );
    console.log("Approve API status:", approveRes.status);
    
    // Check order status again
    const approvedOrderRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/orders/${createdOrderId}`, { headers });
    console.log("Updated Order Status:", approvedOrderRes.data.data.orderStatus);

    console.log("\n=== 6. Creating a Dispatch shipment for this Order ===");
    const dispatchData = {
      orderId: createdOrderId,
      courierName: 'Blue Dart',
      trackingNumber: 'BD123456789IN',
      remarks: 'Automated test dispatch',
      status: 'Dispatched',
      items: [
        {
          productId: targetProduct.id,
          variantId: null,
          quantityDispatched: 2
        }
      ]
    };

    const dispatchRes = await axios.post(`http://localhost:5000/api/companies/${companyId}/dispatch`, dispatchData, { headers });
    const dispatchId = dispatchRes.data.data.id;
    const dispatchNumber = dispatchRes.data.data.dispatchNumber;
    console.log(`Success! Dispatch created: ID: ${dispatchId}, Number: ${dispatchNumber}`);

    // Verify order status after dispatch
    const dispatchedOrderRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/orders/${createdOrderId}`, { headers });
    console.log("New Order Status after dispatch:", dispatchedOrderRes.data.data.orderStatus);

    console.log("\n=== 7. Fetching Dashboard & Reports ===");
    const dashboardRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/reports/dashboard`, { headers });
    console.log("Dashboard KPIs Summary:", dashboardRes.data.data.summary);
    console.log("Dashboard Recent Orders:", dashboardRes.data.data.recentOrders?.map(o => o.orderNumber));

    const orderReportRes = await axios.get(`http://localhost:5000/api/companies/${companyId}/reports/orders`, { headers });
    console.log("Order Report count:", orderReportRes.data?.data?.length);

    console.log("\nAll API tests executed successfully without issues!");

  } catch (err) {
    console.error("Error occurred:", err.response?.status, err.response?.data || err.message);
  }
}

test();

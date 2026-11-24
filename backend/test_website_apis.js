const axios = require('axios');

async function testWebsiteApis() {
    console.log("=== Testing Phase 7.1 Website APIs ===");
    const api = axios.create({ baseURL: 'http://localhost:5000/api' });

    try {
        // Login as CompanyAdmin to get token
        console.log("1. Login as CompanyAdmin...");
        const loginRes = await api.post('/ca/auth/login', {
            email: 'companyadmin@zyro.com',
            password: 'Admin@123'
        });
        const token = loginRes.data.data.accessToken;
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        console.log("Login successful.");

        const companyId = 1;

        // Test 1: Get Payment Gateways
        console.log("\n2. Get Payment Gateways...");
        let gatewaysRes = await api.get(`/companies/${companyId}/website/gateways`);
        console.log("Gateways:", gatewaysRes.data.data.length);

        // Test 2: Add Payment Gateway
        console.log("\n3. Add Payment Gateway...");
        const addGatewayRes = await api.post(`/companies/${companyId}/website/gateways`, {
            gatewayName: "Stripe",
            merchantId: "acct_123",
            apiKey: "pk_test_123",
            apiSecret: "sk_test_123",
            webhookUrl: "https://hook.stripe.com/123",
            environment: "Sandbox",
            priority: 1,
            isActive: true
        });
        console.log("Added Gateway:", addGatewayRes.data);
        const newGatewayId = addGatewayRes.data.id;

        // Test 3: Get Email Settings
        console.log("\n4. Get Email Settings...");
        const emailSettingsRes = await api.get(`/companies/${companyId}/website/email-settings`);
        console.log("Email Settings:", emailSettingsRes.data.data);

        // Test 4: Update Email Settings
        console.log("\n5. Update Email Settings...");
        const updateEmailRes = await api.put(`/companies/${companyId}/website/email-settings`, {
            apiUsername: "way2web_user",
            apiPassword: "way2web_password",
            baseUrl: "https://api.way2webworld.com/send",
            senderId: "ZYRO",
            displayName: "Zyro Notifications",
            replyToEmail: "no-reply@zyro.com",
            emailEnabled: true
        });
        console.log("Updated Email Settings:", updateEmailRes.data);

        // Test 5: Add Social Media
        console.log("\n6. Add Social Media Link...");
        const addSocialRes = await api.post(`/companies/${companyId}/website/social-media`, {
            platform: "Facebook",
            url: "https://facebook.com/zyro",
            isActive: true
        });
        console.log("Added Social Media Link:", addSocialRes.data);

        // Clean up
        if (newGatewayId) {
            console.log("\n7. Delete test gateway...");
            await api.delete(`/companies/${companyId}/website/gateways/${newGatewayId}`);
            console.log("Deleted gateway.");
        }
        if (addSocialRes.data.id) {
            console.log("\n8. Delete test social media...");
            await api.delete(`/companies/${companyId}/website/social-media/${addSocialRes.data.id}`);
            console.log("Deleted social media.");
        }

        console.log("\n✅ All Website API tests passed successfully!");

    } catch (error) {
        console.error("\n❌ API Test Failed:", error.response?.data || error.message);
    }
}

testWebsiteApis();

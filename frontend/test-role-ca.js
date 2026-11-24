import axios from 'axios';

async function test() {
  try {
    const loginRes = await axios.post('http://localhost:5000/api/ca/auth/login', {
      email: 'companyadmin@zyro.com',
      password: 'Admin@123'
    });
    const token = loginRes.data.data.accessToken;
    const companyId = loginRes.data.data.companyId;
    console.log("Token acquired for Company Admin of company:", companyId);
    
    const saveRoleRes = await axios.post(`http://localhost:5000/api/ca/${companyId}/roles`, {
      id: 0,
      roleName: 'Test Role CA',
      description: 'Testing by CA',
      isActive: true
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log("Saved:", saveRoleRes.data);
  } catch (err) {
    console.error(err.response?.status, err.response?.data || err.message);
  }
}
test();

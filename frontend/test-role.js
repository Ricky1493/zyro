import axios from 'axios';

async function test() {
  try {
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'superadmin@zyro.com',
      password: 'Admin@123'
    });
    const token = loginRes.data.data.accessToken;
    
    console.log("Token acquired.");
    
    const saveRoleRes = await axios.post('http://localhost:5000/api/ca/1/roles', {
      id: 0,
      roleName: 'Test Role',
      description: 'Testing',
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

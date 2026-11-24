const axios = require('axios');
async function test() {
  try {
    const res = await axios.post('http://localhost:5000/api/auth/login', { email: 'admin@zyro.com', password: 'Admin@123' });
    console.log(res.data);
  } catch(e) {
    console.log(e.response?.data || e.message);
  }
}
test();
const axios = require('axios');
async function run() {
  try {
    const res = await axios.post('http://localhost:5000/api/auth/ca/login', { username: 'ca@company1.com', password: 'password123' });
    const token = res.data.data.token;
    const returns = await axios.get('http://localhost:5000/api/companies/1/commerce/returns', { headers: { Authorization: 'Bearer ' + token } });
    console.log(JSON.stringify(returns.data, null, 2));
  } catch(e) {
    console.error(e.response ? e.response.data : e.message);
  }
}
run();

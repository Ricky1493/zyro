const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');

async function testUpload() {
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream('../frontend/public/samples/customers_sample.csv'));

    // Bypassing auth is hard if JWT is strictly enforced. Let's see if we get a 401.
    // If it's a 401, we'll need to grab a token from a login endpoint.
    const res = await axios.post('http://localhost:5000/api/companies/1/customers/bulk-upload', form, {
      headers: {
        ...form.getHeaders()
      }
    });

    console.log('Success:', res.data);
  } catch (e) {
    console.error('HTTP Status:', e.response?.status);
    console.error('Response Data:', e.response?.data || e.message);
  }
}

testUpload();

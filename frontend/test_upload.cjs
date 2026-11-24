const fs = require('fs');

async function testUpload() {
  try {
    const fileData = fs.readFileSync('public/samples/customers_sample.csv', 'utf8');
    
    // Create multipart form data manually for simplicity
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const body = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="customers_sample.csv"\r\nContent-Type: text/csv\r\n\r\n${fileData}\r\n--${boundary}--`;

    const res = await fetch('http://localhost:5000/api/companies/1/customers/bulk-upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        // Without auth token it might throw 401
      },
      body: body
    });

    console.log('HTTP Status:', res.status);
    const text = await res.text();
    console.log('Response Data:', text);
  } catch (e) {
    console.error('Error:', e);
  }
}

testUpload();

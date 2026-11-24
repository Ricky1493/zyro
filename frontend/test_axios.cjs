const axios = require('axios');
const FormData = require('form-data'); // NOTE: node's FormData behaves differently than browser's.

const api = axios.create({
  headers: { 'Content-Type': 'application/json' }
});

const form = new FormData();
form.append('file', 'test content');

// Request interceptor to log headers
api.interceptors.request.use((config) => {
  console.log('Headers before sending:', config.headers);
  return config;
});

async function test1() {
  try {
    await api.post('http://localhost:5000/test1', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  } catch (e) {}
}

async function test2() {
  try {
    await api.post('http://localhost:5000/test2', form, {
      headers: { 'Content-Type': undefined } // Remove explicitly?
    });
  } catch (e) {}
}

async function test3() {
  try {
    await api.post('http://localhost:5000/test3', form, {
      headers: { 'Content-Type': null } // Remove explicitly?
    });
  } catch (e) {}
}

test1().then(() => test2()).then(() => test3());

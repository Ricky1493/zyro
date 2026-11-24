import axios from 'axios';
import FormData from 'form-data';

const form = new FormData();
form.append('file', 'test content');

console.log('Testing with multipart/form-data explicitly set');
const req1 = axios.post('http://localhost:5000/test', form, {
  headers: {
    'Content-Type': 'multipart/form-data'
  }
});
console.log(req1.request?.headers);

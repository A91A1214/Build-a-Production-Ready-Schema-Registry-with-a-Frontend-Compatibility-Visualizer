import axios from 'axios';

const API_KEY = 'a-secure-test-api-key-12345'; // In a real app, this would be managed via login or config

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'X-API-KEY': API_KEY,
    'Content-Type': 'application/json',
  },
});

export default api;

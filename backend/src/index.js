require('dotenv').config();
const express = require('express');
const cors = require('cors');
const schemaRoutes = require('./routes/schemas');
const validatePayload = require('./middleware/validator');

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(cors());
app.use(express.json());

// Main schema routes
app.use('/api/schemas', schemaRoutes);

// Test validation endpoint
app.post('/api/validate/:subject', validatePayload, (req, res) => {
  res.json({ status: 'valid' });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Schema Registry API listening on port ${PORT}`);
});

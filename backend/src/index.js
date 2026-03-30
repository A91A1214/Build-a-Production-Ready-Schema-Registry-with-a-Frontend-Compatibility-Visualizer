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

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedDatabase() {
  const count = await prisma.subject.count();
  if (count > 0) return;

  console.log('Seeding initial data...');
  
  // User Profile
  const userProfile = await prisma.subject.create({
    data: { name: 'user-profile', compatibilityMode: 'BACKWARD' }
  });

  await prisma.schemaVersion.createMany({
    data: [
      {
        subjectId: userProfile.id,
        version: 1,
        schemaDefinition: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
      },
      {
        subjectId: userProfile.id,
        version: 2,
        schemaDefinition: { type: 'object', properties: { id: { type: 'string' }, email: { type: 'string' } }, required: ['id'] }
      }
    ]
  });

  // Order Event
  const orderEvent = await prisma.subject.create({
    data: { name: 'order-event', compatibilityMode: 'FORWARD' }
  });

  await prisma.schemaVersion.create({
    data: {
      subjectId: orderEvent.id,
      version: 1,
      schemaDefinition: { type: 'object', properties: { orderId: { type: 'string' }, amount: { type: 'number' } }, required: ['orderId'] }
    }
  });

  console.log('Seeding complete.');
}

app.listen(PORT, async () => {
  try {
    await seedDatabase();
  } catch (e) {
    console.error('Seeding failed:', e);
  }
  console.log(`Schema Registry API listening on port ${PORT}`);
});

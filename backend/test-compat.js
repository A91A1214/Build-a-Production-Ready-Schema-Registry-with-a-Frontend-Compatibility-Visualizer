const { checkCompatibility } = require('./src/utils/compatibility');

const oldSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' }
  },
  required: ['id']
};

const newSchemaCompatible = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    email: { type: 'string' }
  },
  required: ['id']
};

const newSchemaIncompatible = {
  type: 'object',
  properties: {
    name: { type: 'string' }
  },
  required: ['name']
};

console.log('--- BACKWARD ---');
console.log('Compatible:', checkCompatibility('BACKWARD', oldSchema, newSchemaCompatible));
console.log('Incompatible:', checkCompatibility('BACKWARD', oldSchema, newSchemaIncompatible));

const forwardNewSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    email: { type: 'string', default: 'none' }
  },
  required: ['id']
};

console.log('\n--- FORWARD ---');
console.log('Compatible (with default):', checkCompatibility('FORWARD', oldSchema, forwardNewSchema));
console.log('Incompatible (no default):', checkCompatibility('FORWARD', oldSchema, newSchemaCompatible));

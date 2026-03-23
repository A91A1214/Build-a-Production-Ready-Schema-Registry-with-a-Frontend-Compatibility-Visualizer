const Ajv = require('ajv');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const ajv = new Ajv({ allErrors: true, strict: false });

const validatePayload = async (req, res, next) => {
  const { subject } = req.params;
  
  try {
    const latestVersion = await prisma.schemaVersion.findFirst({
      where: {
        subject: { name: subject },
        isDeprecated: false
      },
      orderBy: { version: 'desc' }
    });
    
    if (!latestVersion) {
      return res.status(404).json({ error: 'Schema subject not found or has no active versions' });
    }
    
    const validate = ajv.compile(latestVersion.schemaDefinition);
    const valid = validate(req.body);
    
    if (!valid) {
      const errors = validate.errors.map(err => ({
        field: err.instancePath.replace(/\//g, '.').substring(1) || 'root',
        message: err.message
      }));
      return res.status(400).json({ status: 'invalid', errors });
    }
    
    next();
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: 'Internal server error during validation' });
  }
};

module.exports = validatePayload;

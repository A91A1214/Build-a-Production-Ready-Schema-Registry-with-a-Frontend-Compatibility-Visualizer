const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { checkCompatibility } = require('../utils/compatibility');
const authenticate = require('../middleware/auth');
const router = express.Router();
const prisma = new PrismaClient();

// GET all subjects (useful for visualizer)
router.get('/', async (req, res) => {
  try {
    const subjects = await prisma.subject.findMany({
      include: {
        _count: {
          select: { versions: true }
        }
      }
    });
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/schemas/{subject}
router.post('/:subject', authenticate, async (req, res) => {
  const { subject: subjectName } = req.params;
  const { schema } = req.body;

  if (!schema) {
    return res.status(400).json({ error: 'Schema is required' });
  }

  try {
    let subject = await prisma.subject.findUnique({
      where: { name: subjectName }
    });

    if (!subject) {
      subject = await prisma.subject.create({
        data: { name: subjectName, compatibilityMode: 'BACKWARD' }
      });
    }

    const latestVersion = await prisma.schemaVersion.findFirst({
      where: { subjectId: subject.id, isDeprecated: false },
      orderBy: { version: 'desc' }
    });

    if (latestVersion) {
      const compatibility = checkCompatibility(subject.compatibilityMode, latestVersion.schemaDefinition, schema);
      if (!compatibility.compatible) {
        return res.status(409).json({ error: 'Schema is not compatible', reason: compatibility.reason });
      }
    }

    const newVersion = await prisma.schemaVersion.create({
      data: {
        subjectId: subject.id,
        version: latestVersion ? latestVersion.version + 1 : 1,
        schemaDefinition: schema
      }
    });

    res.status(201).json({
      subject: subjectName,
      version: newVersion.version
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/schemas/{subject}/versions/{version}
router.get('/:subject/versions/:version', async (req, res) => {
  const { subject, version } = req.params;
  
  try {
    const schemaVersion = await prisma.schemaVersion.findFirst({
      where: {
        subject: { name: subject },
        version: parseInt(version)
      }
    });

    if (!schemaVersion) {
      return res.status(404).json({ error: 'Schema version not found' });
    }

    res.json({
      subject,
      version: schemaVersion.version,
      schema: schemaVersion.schemaDefinition,
      is_deprecated: schemaVersion.isDeprecated
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/schemas/{subject}/versions
router.get('/:subject/versions', async (req, res) => {
  const { subject } = req.params;

  try {
    const versions = await prisma.schemaVersion.findMany({
      where: {
        subject: { name: subject }
      },
      select: { version: true },
      orderBy: { version: 'asc' }
    });

    if (versions.length === 0) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    res.json({
      versions: versions.map(v => v.version)
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/schemas/{subject}/versions/{version}
router.delete('/:subject/versions/:version', authenticate, async (req, res) => {
  const { subject, version } = req.params;

  try {
    const schemaVersion = await prisma.schemaVersion.findFirst({
      where: {
        subject: { name: subject },
        version: parseInt(version)
      }
    });

    if (!schemaVersion) {
      return res.status(404).json({ error: 'Schema version not found' });
    }

    await prisma.schemaVersion.update({
      where: { id: schemaVersion.id },
      data: { isDeprecated: true }
    });

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/schemas/{subject}/compatibility
router.post('/:subject/compatibility', async (req, res) => {
  const { subject: subjectName } = req.params;
  const { schema } = req.body;
  const { against } = req.query; // Optional: specify version to check against

  try {
    const subject = await prisma.subject.findUnique({
      where: { name: subjectName }
    });

    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    let versionToCompare;
    if (against) {
      versionToCompare = await prisma.schemaVersion.findFirst({
        where: { subjectId: subject.id, version: parseInt(against) }
      });
    } else {
      versionToCompare = await prisma.schemaVersion.findFirst({
        where: { subjectId: subject.id, isDeprecated: false },
        orderBy: { version: 'desc' }
      });
    }

    if (!versionToCompare) {
      return res.json({ is_compatible: true }); 
    }

    const { compatible } = checkCompatibility(subject.compatibilityMode, versionToCompare.schemaDefinition, schema);
    res.json({ is_compatible: compatible });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

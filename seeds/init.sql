-- Seed subjects
INSERT INTO "Subject" ("name", "compatibilityMode", "createdAt") 
VALUES ('user-profile', 'BACKWARD', NOW()) ON CONFLICT ("name") DO NOTHING;

INSERT INTO "Subject" ("name", "compatibilityMode", "createdAt") 
VALUES ('order-event', 'FORWARD', NOW()) ON CONFLICT ("name") DO NOTHING;

-- Seed version 1 Generic schema
WITH sub AS (SELECT id FROM "Subject" WHERE name = 'user-profile')
INSERT INTO "SchemaVersion" ("subjectId", "version", "schemaDefinition", "createdAt")
SELECT sub.id, 1, '{"type": "object", "properties": {"id": {"type": "string"}}, "required": ["id"]}', NOW()
FROM sub;

-- Seed version 2 Generic schema (compatible backward: add an optional field)
WITH sub AS (SELECT id FROM "Subject" WHERE name = 'user-profile')
INSERT INTO "SchemaVersion" ("subjectId", "version", "schemaDefinition", "createdAt")
SELECT sub.id, 2, '{"type": "object", "properties": {"id": {"type": "string"}, "name": {"type": "string"}}, "required": ["id"]}', NOW()
FROM sub;

-- Seed order-event version 1
WITH sub AS (SELECT id FROM "Subject" WHERE name = 'order-event')
INSERT INTO "SchemaVersion" ("subjectId", "version", "schemaDefinition", "createdAt")
SELECT sub.id, 1, '{"type": "object", "properties": {"orderId": {"type": "string"}, "amount": {"type": "number"}}, "required": ["orderId"]}', NOW()
FROM sub;

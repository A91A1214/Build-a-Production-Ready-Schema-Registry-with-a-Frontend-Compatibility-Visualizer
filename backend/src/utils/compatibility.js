/**
 * Deeply flattens a JSON schema into a Map of JSON paths to properties.
 * Handles nested objects, recursive properties, and arrays.
 */
function flattenSchema(schema, path = '') {
  const flattened = new Map();

  function walk(node, currentPath, requiredList = []) {
    if (!node || typeof node !== 'object') return;

    // Handle root or explicit type
    const type = node.type;
    const isRequired = requiredList.includes(currentPath.split('.').pop());

    // Record the current node if it's a leaf or has specific constraints
    if (type && type !== 'object' && type !== 'array') {
      flattened.set(currentPath || 'root', {
        type,
        isRequired,
        defaultValue: node.default,
        enum: node.enum,
      });
      return;
    }

    // Handle Objects
    if (type === 'object' || node.properties) {
      const props = node.properties || {};
      const reqs = node.required || [];
      
      // If the object itself has a path, we might want to record it, 
      // but usually compatibility is about the leaf properties.
      
      for (const [key, subSchema] of Object.entries(props)) {
        const subPath = currentPath ? `${currentPath}.${key}` : key;
        walk(subSchema, subPath, reqs);
      }
    }

    // Handle Arrays
    if (type === 'array' || node.items) {
      const items = node.items;
      if (items) {
        walk(items, `${currentPath}[]`, []);
      }
    }
  }

  walk(schema, path, schema.required || []);
  return flattened;
}

/**
 * BACKWARD Compatibility: 
 * A new schema is backward compatible if it can process data produced with an older schema.
 * - Rules:
 *   1. No fields removed from old schema (that were required).
 *   2. Types must match for existing fields.
 *   3. New fields in new schema must be optional (not required AND have no default is risky, but standard says optional is enough).
 *      Actually, prompt says: "New fields must be optional. Any field present in schema_new but not in schema_old MUST have a default value or be explicitly marked as optional."
 */
function isBackwardCompatible(oldSchema, newSchema) {
  const oldFlat = flattenSchema(oldSchema);
  const newFlat = flattenSchema(newSchema);

  // Rule 1 & 2: Check all fields in old schema
  for (const [path, oldProp] of oldFlat.entries()) {
    const newProp = newFlat.get(path);
    
    if (!newProp) {
      // Field removed
      if (oldProp.isRequired) {
        return { compatible: false, reason: `Required field '${path}' was removed.` };
      }
      // Optional fields can be removed in some definitions of BACKWARD, 
      // but many registries forbid it to be safe. 
      // The prompt says: "It means you can add new optional fields or remove existing optional fields. You cannot remove required fields..."
      // So removal of OPTIONAL is okay.
    } else {
      // Type mismatch
      if (oldProp.type !== newProp.type) {
        return { compatible: false, reason: `Type for field '${path}' changed from ${oldProp.type} to ${newProp.type}.` };
      }
    }
  }

  // Rule 3: New fields in new schema
  for (const [path, newProp] of newFlat.entries()) {
    if (!oldFlat.has(path)) {
      if (newProp.isRequired && newProp.defaultValue === undefined) {
        return { compatible: false, reason: `New required field '${path}' added without a default value.` };
      }
    }
  }

  return { compatible: true };
}

/**
 * FORWARD Compatibility:
 * An old schema is forward compatible if it can process data produced with a newer schema.
 * - Rules:
 *   1. Fields can be removed.
 *   2. New fields in new schema must have defaults (so old code can fill them if it re-processes).
 *      Prompt says: "Any field added in schema_new must have a default value, so the old code can process it."
 */
function isForwardCompatible(oldSchema, newSchema) {
  const oldFlat = flattenSchema(oldSchema);
  const newFlat = flattenSchema(newSchema);

  // Rule 1: New fields must have defaults
  for (const [path, newProp] of newFlat.entries()) {
    if (!oldFlat.has(path)) {
      if (newProp.defaultValue === undefined) {
        return { compatible: false, reason: `New field '${path}' added without a default value (required for FORWARD).` };
      }
    }
  }

  // Rule 2: Types of existing fields must match
  for (const [path, oldProp] of oldFlat.entries()) {
    const newProp = newFlat.get(path);
    if (newProp && oldProp.type !== newProp.type) {
      return { compatible: false, reason: `Type for field '${path}' changed from ${oldProp.type} to ${newProp.type}.` };
    }
  }

  return { compatible: true };
}

function isFullCompatible(oldSchema, newSchema) {
  const bw = isBackwardCompatible(oldSchema, newSchema);
  if (!bw.compatible) return bw;
  
  const fw = isForwardCompatible(oldSchema, newSchema);
  if (!fw.compatible) return fw;
  
  return { compatible: true };
}

function checkCompatibility(mode, oldSchema, newSchema) {
  if (mode === 'NONE') return { compatible: true };
  if (mode === 'FORWARD') return isForwardCompatible(oldSchema, newSchema);
  if (mode === 'FULL') return isFullCompatible(oldSchema, newSchema);
  // Default to BACKWARD
  return isBackwardCompatible(oldSchema, newSchema);
}

module.exports = {
  flattenSchema,
  checkCompatibility
};

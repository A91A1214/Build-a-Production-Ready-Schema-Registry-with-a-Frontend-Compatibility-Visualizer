const _ = require('lodash');

/**
 * Flattens a JSON schema into a dictionary of paths.
 * Example: { properties: { user: { type: 'object', properties: { id: { type: 'string' } } } } }
 * becomes: { 'user.id': { type: 'string', required: false } }
 */
function flattenSchema(schema, path = '', requiredFields = []) {
  let flattened = {};
  
  if (schema.type === 'object' && schema.properties) {
    const currentRequired = schema.required || [];
    for (const [key, prop] of Object.entries(schema.properties)) {
      const fullPath = path ? `${path}.${key}` : key;
      const isRequired = currentRequired.includes(key);
      
      if (prop.type === 'object' && prop.properties) {
        Object.assign(flattened, flattenSchema(prop, fullPath, isRequired ? [key] : []));
      } else {
        flattened[fullPath] = {
          type: prop.type,
          required: isRequired,
          default: prop.default,
          enum: prop.enum,
        };
      }
    }
  } else if (schema.type === 'array' && schema.items) {
    const fullPath = path ? `${path}[]` : '[]';
    Object.assign(flattened, flattenSchema(schema.items, fullPath, []));
  } else {
    // Top-level non-object schema or unexpected structure
    flattened[path || 'root'] = {
      type: schema.type,
      required: true,
      default: schema.default,
      enum: schema.enum,
    };
  }
  
  return flattened;
}

function isBackwardCompatible(oldSchema, newSchema) {
  const oldFlat = flattenSchema(oldSchema);
  const newFlat = flattenSchema(newSchema);

  // Rule 1: Fields cannot be removed
  for (const path in oldFlat) {
    if (!newFlat[path]) {
      // If it was required, it's a breaking change if removed
      if (oldFlat[path].required) return { compatible: false, reason: `Required field ${path} removed` };
      // Even if optional, some systems forbid removal for backward compatibility. 
      // The prompt says: "You cannot remove required fields or change types in an incompatible way."
      // It also says: "It means you can add new optional fields or remove existing optional fields."
      // Wait, "remove existing optional fields" is okay for BACKWARD?
      // "BACKWARD Compatibility: ... It means you can add new optional fields or remove existing optional fields."
      // OK, so only required fields matter for removal.
    } else {
      // Check type compatibility
      if (oldFlat[path].type !== newFlat[path].type) {
        return { compatible: false, reason: `Type change for ${path}: ${oldFlat[path].type} -> ${newFlat[path].type}` };
      }
    }
  }

  // Rule 2: New fields must be optional
  for (const path in newFlat) {
    if (!oldFlat[path]) {
      if (newFlat[path].required && newFlat[path].default === undefined) {
        return { compatible: false, reason: `New required field ${path} added without default` };
      }
    }
  }

  return { compatible: true };
}

function isForwardCompatible(oldSchema, newSchema) {
  const oldFlat = flattenSchema(oldSchema);
  const newFlat = flattenSchema(newSchema);

  // Rule 1: Fields can be removed (implicitly handled by the fact we don't check for removals from oldFlat in newFlat)
  
  // Rule 2: New fields must have defaults OR be optional so old consumers can ignore them?
  // "FORWARD Compatibility: ... This means you can remove fields, but you can only add new fields if they have a default value."
  for (const path in newFlat) {
    if (!oldFlat[path]) {
      if (newFlat[path].default === undefined) {
        return { compatible: false, reason: `New field ${path} added without default (required for FORWARD)` };
      }
    }
  }

  // Rule 3: Type changes (usually forward means old can read new, so types should match or be widening)
  for (const path in oldFlat) {
    if (newFlat[path] && oldFlat[path].type !== newFlat[path].type) {
      return { compatible: false, reason: `Type change for ${path}: ${oldFlat[path].type} -> ${newFlat[path].type}` };
    }
  }

  return { compatible: true };
}

function isFullCompatible(oldSchema, newSchema) {
  const backward = isBackwardCompatible(oldSchema, newSchema);
  if (!backward.compatible) return backward;
  
  const forward = isForwardCompatible(oldSchema, newSchema);
  if (!forward.compatible) return forward;
  
  return { compatible: true };
}

function checkCompatibility(mode, oldSchema, newSchema) {
  switch (mode) {
    case 'BACKWARD':
      return isBackwardCompatible(oldSchema, newSchema);
    case 'FORWARD':
      return isForwardCompatible(oldSchema, newSchema);
    case 'FULL':
      return isFullCompatible(oldSchema, newSchema);
    case 'NONE':
      return { compatible: true };
    default:
      return isBackwardCompatible(oldSchema, newSchema);
  }
}

module.exports = {
  flattenSchema,
  isBackwardCompatible,
  isForwardCompatible,
  isFullCompatible,
  checkCompatibility
};

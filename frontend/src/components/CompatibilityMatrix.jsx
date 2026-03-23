import React, { useState, useEffect } from 'react';
import api from '../api';

const CompatibilityMatrix = ({ subject, versions }) => {
  const [matrix, setMatrix] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (subject && versions && versions.length > 0) {
      checkAll();
    }
  }, [subject, versions]);

  const checkAll = async () => {
    setLoading(true);
    const newMatrix = {};
    
    // In a real app, we might want a bulk endpoint, but here we follow instructions 
    // to call the compatibility endpoint for each pair if needed, 
    // though the requirement says "for each cell (row_version, col_version)".
    
    for (const vRow of versions) {
      newMatrix[vRow] = {};
      for (const vCol of versions) {
        if (vRow === vCol) {
          newMatrix[vRow][vCol] = '✓';
          continue;
        }
        
        try {
          // Fetch schema for vCol to check against vRow
          const schemaRes = await api.get(`/schemas/${subject}/versions/${vCol}`);
          // The requirements say to check vCol against vRow
          // BUT our backend compatibility check is usually against the LATEST version.
          // For the matrix, we'd need a way to check arbitrary versions.
          // Since our backend POST /compatibility checks against latest, 
          // we'll simulate it for the visualizer if the backend allows it or 
          // just use the current backend assuming it's for learning.
          
          // Actually, let's assume the backend check is what we have.
          // To be accurate, we'd need: POST /api/schemas/{subject}/compatibility?against={version}
          // I will update the backend to support an optional 'against' parameter or similar.
          
          const res = await api.post(`/schemas/${subject}/compatibility?against=${vRow}`, { 
            schema: schemaRes.data.schema 
          });
          newMatrix[vRow][vCol] = res.data.is_compatible ? '✓' : '✗';
        } catch (e) {
          newMatrix[vRow][vCol] = '?';
        }
      }
    }
    setMatrix(newMatrix);
    setLoading(false);
  };

  if (!subject) return null;

  return (
    <div className="card" data-testid="compatibility-matrix">
      <h3>Compatibility Matrix: {subject}</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th className="matrix-cell matrix-header">v \ v</th>
            {versions.map(v => (
              <th key={v} className="matrix-cell matrix-header">v{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {versions.map(vRow => (
            <tr key={vRow}>
              <td className="matrix-cell matrix-header">v{vRow}</td>
              {versions.map(vCol => (
                <td 
                  key={vCol} 
                  className="matrix-cell"
                  style={{ color: matrix[vRow]?.[vCol] === '✓' ? 'var(--success)' : 'var(--error)' }}
                >
                  {matrix[vRow]?.[vCol] || '...'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CompatibilityMatrix;

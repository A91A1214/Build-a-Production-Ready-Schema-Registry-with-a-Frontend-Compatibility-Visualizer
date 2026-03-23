import React, { useState, useEffect } from 'react';
import SchemaBrowser from './components/SchemaBrowser';
import VersionDiff from './components/VersionDiff';
import CompatibilityMatrix from './components/CompatibilityMatrix';
import PayloadValidator from './components/PayloadValidator';
import api from './api';
import './App.css';

function App() {
  const [selected, setSelected] = useState({ subject: null, version: null });
  const [compareWith, setCompareWith] = useState(null);
  const [versions, setVersions] = useState([]);

  useEffect(() => {
    if (selected.subject) {
      fetchVersions();
    }
  }, [selected.subject]);

  const fetchVersions = async () => {
    try {
      const response = await api.get(`/schemas/${selected.subject}/versions`);
      setVersions(response.data.versions);
    } catch (error) {
      console.error('Error fetching versions:', error);
    }
  };

  const handleSelectVersion = (subject, version) => {
    if (selected.subject === subject) {
      if (selected.version !== version) {
        setCompareWith(selected.version);
        setSelected({ subject, version });
      }
    } else {
      setSelected({ subject, version });
      setCompareWith(null);
    }
  };

  return (
    <div className="app-container">
      <SchemaBrowser onSelectVersion={handleSelectVersion} />
      
      <main className="main-content">
        <h1>Schema Compatibility Visualizer</h1>
        
        {!selected.subject ? (
          <div className="card">
            <p>Select a schema version from the sidebar to begin.</p>
          </div>
        ) : (
          <>
            <div className="card">
              <h2>{selected.subject} <span style={{ color: 'var(--text-muted)', fontSize: '0.8em' }}>Version {selected.version}</span></h2>
              {compareWith && (
                <p>Comparing with Version {compareWith}. Click another version to change comparison.</p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <PayloadValidator subject={selected.subject} version={selected.version} />
              <div className="card">
                <h3>Subject Stats</h3>
                <p><strong>Status:</strong> Active</p>
                <p><strong>Compatibility Mode:</strong> BACKWARD</p>
              </div>
            </div>

            {compareWith && (
              <VersionDiff 
                subject={selected.subject} 
                version1={compareWith} 
                version2={selected.version} 
              />
            )}

            <CompatibilityMatrix 
              subject={selected.subject} 
              versions={versions} 
            />
          </>
        )}
      </main>
    </div>
  );
}

export default App;

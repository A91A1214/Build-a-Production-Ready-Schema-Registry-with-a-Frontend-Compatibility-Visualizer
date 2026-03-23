import React, { useState, useEffect } from 'react';
import api from '../api';

const SchemaBrowser = ({ onSelectVersion }) => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await api.get('/schemas');
      setSubjects(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      setLoading(false);
    }
  };

  const toggleSubject = (name) => {
    setExpanded(prev => ({ ...prev, [name]: !prev[name] }));
  };

  const fetchVersions = async (subjectName) => {
    try {
      const response = await api.get(`/schemas/${subjectName}/versions`);
      const newSubjects = subjects.map(s => 
        s.name === subjectName ? { ...s, versions: response.data.versions } : s
      );
      setSubjects(newSubjects);
    } catch (error) {
      console.error('Error fetching versions:', error);
    }
  };

  if (loading) return <div>Loading subjects...</div>;

  return (
    <div className="sidebar" data-testid="subject-list">
      <h3>Schema Registry</h3>
      {subjects.map(subject => (
        <div key={subject.id} className="subject-group">
          <div 
            className={`subject-item ${expanded[subject.name] ? 'active' : ''}`}
            onClick={() => {
              toggleSubject(subject.name);
              if (!subject.versions) fetchVersions(subject.name);
            }}
          >
            {subject.name} ({subject._count?.versions || 0})
          </div>
          {expanded[subject.name] && subject.versions && (
            <ul className="version-list">
              {subject.versions.map(v => (
                <li 
                  key={v} 
                  className="version-item"
                  onClick={() => onSelectVersion(subject.name, v)}
                >
                  Version {v}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {subjects.length === 0 && <p>No subjects found.</p>}
    </div>
  );
};

export default SchemaBrowser;

import React, { useState, useEffect } from 'react';
import ReactDiffViewer from 'react-diff-viewer-continued';
import api from '../api';

const VersionDiff = ({ subject, version1, version2 }) => {
  const [v1Data, setV1Data] = useState(null);
  const [v2Data, setV2Data] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (subject && version1 && version2) {
      fetchData();
    }
  }, [subject, version1, version2]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        api.get(`/schemas/${subject}/versions/${version1}`),
        api.get(`/schemas/${subject}/versions/${version2}`)
      ]);
      setV1Data(JSON.stringify(r1.data.schema, null, 2));
      setV2Data(JSON.stringify(r2.data.schema, null, 2));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching versions for diff:', error);
      setLoading(false);
    }
  };

  if (!subject || !version1 || !version2) return <div className="card">Select two versions to compare</div>;
  if (loading) return <div className="card">Loading diff...</div>;

  return (
    <div className="card" data-testid="version-diff-view">
      <h3>Visual Diff: {subject} (v{version1} vs v{version2})</h3>
      <div style={{ maxHeight: '500px', overflow: 'auto' }}>
        <ReactDiffViewer 
          oldValue={v1Data} 
          newValue={v2Data} 
          splitView={true}
          useDarkTheme={false}
          leftTitle={`Version ${version1}`}
          rightTitle={`Version ${version2}`}
        />
      </div>
    </div>
  );
};

export default VersionDiff;

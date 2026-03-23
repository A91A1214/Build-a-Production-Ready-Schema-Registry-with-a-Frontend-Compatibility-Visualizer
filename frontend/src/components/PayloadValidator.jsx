import React, { useState } from 'react';
import api from '../api';

const PayloadValidator = ({ subject, version }) => {
  const [payload, setPayload] = useState('{\n  "id": "123",\n  "name": "Jane Doe"\n}');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleValidate = async () => {
    setLoading(true);
    setResult(null);
    try {
      let parsedPayload;
      try {
        parsedPayload = JSON.parse(payload);
      } catch (e) {
        setResult({ status: 'error', message: 'Invalid JSON format in payload' });
        setLoading(false);
        return;
      }

      const response = await api.post(`/validate/${subject}`, parsedPayload);
      setResult({ status: 'valid', message: 'Payload is valid!' });
    } catch (error) {
      if (error.response && error.response.status === 400) {
        setResult({ status: 'invalid', errors: error.response.data.errors });
      } else {
        setResult({ status: 'error', message: error.response?.data?.error || 'Validation failed' });
      }
    }
    setLoading(false);
  };

  if (!subject) return null;

  return (
    <div className="card">
      <h3>Payload Validator: {subject} (v{version})</h3>
      <textarea
        className="input-area"
        data-testid="payload-validator-input"
        value={payload}
        onChange={(e) => setPayload(e.target.value)}
        placeholder="Paste JSON payload here..."
      />
      <button 
        className="btn btn-primary" 
        onClick={handleValidate}
        disabled={loading}
      >
        {loading ? 'Validating...' : 'Validate Payload'}
      </button>

      <div className="output-area" data-testid="payload-validator-output" style={{ marginTop: '20px' }}>
        {result && (
          <div className={`status-badge ${result.status === 'valid' ? 'status-valid' : 'status-invalid'}`}>
            {result.message || (result.status === 'invalid' ? 'Payload is invalid' : 'Error')}
          </div>
        )}
        {result?.errors && (
          <ul style={{ marginTop: '10px', color: 'var(--error)', fontSize: '0.9em' }}>
            {result.errors.map((err, i) => (
              <li key={i}><strong>{err.field}</strong>: {err.message}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default PayloadValidator;

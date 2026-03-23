const API_KEY = process.env.API_KEY || 'a-secure-test-api-key-12345';

const authenticate = (req, res, next) => {
  const apiKey = req.header('X-API-KEY');
  
  if (!apiKey || apiKey !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or missing API key' });
  }
  
  next();
};

module.exports = authenticate;

// Common utility functions for all API endpoints
export function corsHeaders(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

export function handleError(err, res) {
  console.error('❌ API Error:', err);
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({ 
      error: "Invalid data provided",
      details: Object.values(err.errors).map(e => e.message)
    });
  }
  
  if (err.code === 11000) {
    return res.status(409).json({ 
      error: "Duplicate entry - this data already exists"
    });
  }
  
  if (err.name === 'MongooseError' && err.message.includes('timed out')) {
    return res.status(503).json({ 
      error: "Database timeout. Please try again.",
      details: "The operation took too long to complete"
    });
  }
  
  if (err.name === 'CastError') {
    return res.status(400).json({ 
      error: "Invalid data format",
      details: err.message
    });
  }
  
  return res.status(500).json({ 
    error: "Internal server error",
    details: err.message 
  });
}

export function validateRequired(fields, body) {
  const missing = [];
  for (const field of fields) {
    if (!body[field] || (typeof body[field] === 'string' && !body[field].trim())) {
      missing.push(field);
    }
  }
  return missing;
}
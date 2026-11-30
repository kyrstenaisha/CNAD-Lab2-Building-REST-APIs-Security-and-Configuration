// Load environment variables from .env into process.env (12-Factor App: Config)
const express = require('express');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Use PORT from .env (3001 in Lab 2 to avoid colliding with user-service on 3000)
const port = process.env.PORT || 3001;

// Middleware to parse incoming JSON payloads into req.body
app.use(express.json());

// In-memory mock database of products (resets when process restarts)
let products = [
  { id: 1, name: 'Laptop', price: 999.99, category: 'Electronics' },
  { id: 2, name: 'Coffee Maker', price: 49.99, category: 'Home' }
];

// API Key middleware to protect write/internal endpoints (simulates API Gateway auth)
const checkApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];

  // Reject unauthorized requests with 403 Forbidden before reaching the route handler
  if (apiKey !== process.env.API_SECRET) {
    return res.status(403).json({ message: 'Forbidden: Invalid API Key' });
  }

  // Key is valid; pass control to the next middleware or route handler
  next();
};

// Health Check endpoint for orchestrators/load balancers to verify service liveness
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    service: process.env.SERVICE_NAME
  });
});

// GET /api/products — Public endpoint returning the full product catalog
app.get('/api/products', (req, res) => {
  res.json(products);
});

// GET /api/products/:id — Retrieve a single product by numeric ID
app.get('/api/products/:id', (req, res) => {
  const productId = parseInt(req.params.id, 10);
  const product = products.find((p) => p.id === productId);

  // Return 404 Not Found when no matching product exists
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  res.json(product);
});

// POST /api/products — Protected by checkApiKey; validates input and creates a product
app.post('/api/products', checkApiKey, (req, res) => {
  const { name, price, category } = req.body;

  // Reject missing required fields immediately with 400 Bad Request
  if (!name || !price) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Name and Price are required fields.'
    });
  }

  // Ensure price is a positive number so invalid types/values don't enter state
  if (typeof price !== 'number' || price <= 0) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Price must be a positive number.'
    });
  }

  const newProduct = {
    id: products.length + 1,
    name,
    price,
    category: category || 'Uncategorized'
  };

  products.push(newProduct);

  // Return 201 Created for newly created resources
  res.status(201).json(newProduct);
});

// Start the HTTP server on the configured port
app.listen(port, () => {
  console.log(`${process.env.SERVICE_NAME} running on http://localhost:${port}`);
});
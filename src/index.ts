import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import { config } from './config/environment';
import logger, { httpLogger } from './lib/logger';
import pool from './config/database';
import { validateAndSanitize, securityHeaders, rateLimit } from './middleware/validation';
import productRoutes from './api/products';
import orderRoutes from './api/orders';
import paymentRoutes from './api/payments-simple';
import deliveryRoutes from './api/deliveries';
import notificationRoutes from './api/notifications';
import adminRoutes from './api/admin';
import whatsappSimRoutes from './api/whatsapp-simulate';

const app = express();

// CORS middleware
app.use(cors({
  origin: ['http://localhost:3002', 'http://127.0.0.1:3002', 'http://localhost:80', 'http://127.0.0.1:80'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

// Middleware
app.use(securityHeaders);
app.use(validateAndSanitize);
app.use(bodyParser.json());
app.use(httpLogger);

// Serve web interface - must come before API routes - FIXED
app.get('/', (req: Request, res: Response) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🛒 Street Mart WhatsApp MVP</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; color: white; margin-bottom: 30px; }
        .header h1 { font-size: 2.5em; margin-bottom: 10px; }
        .header p { font-size: 1.2em; opacity: 0.9; }
        .status { background: rgba(255,255,255,0.1); padding: 15px; border-radius: 10px; margin-bottom: 30px; text-align: center; color: white; }
        .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .card { background: white; padding: 25px; border-radius: 15px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); transition: transform 0.3s; }
        .card:hover { transform: translateY(-5px); }
        .card h3 { color: #333; margin-bottom: 15px; font-size: 1.3em; }
        .card p { color: #666; line-height: 1.6; margin-bottom: 15px; }
        .btn { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 24px; border: none; border-radius: 8px; cursor: pointer; text-decoration: none; display: inline-block; margin: 5px; transition: all 0.3s; }
        .btn:hover { transform: translateY(-2px); box-shadow: 0 5px 15px rgba(0,0,0,0.2); }
        .btn-secondary { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
        .btn-success { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
        .whatsapp-demo { background: white; padding: 30px; border-radius: 15px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); margin-bottom: 30px; }
        .whatsapp-header { background: #25D366; color: white; padding: 15px; border-radius: 10px 10px 0 0; margin: -30px -30px 20px -30px; }
        .input-group { margin-bottom: 15px; }
        .input-group input, .input-group select { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px; }
        .input-group label { display: block; margin-bottom: 5px; color: #333; font-weight: 500; }
        .products { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0; }
        .product { background: #f8f9fa; padding: 15px; border-radius: 10px; text-align: center; cursor: pointer; transition: all 0.3s; }
        .product:hover { background: #e9ecef; transform: translateY(-2px); }
        .product.selected { background: #25D366; color: white; }
        .result { background: #f8f9fa; padding: 15px; border-radius: 8px; margin-top: 15px; }
        .footer { text-align: center; color: white; margin-top: 40px; opacity: 0.8; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🛒 Street Mart WhatsApp MVP</h1>
            <p>Complete Grocery Ordering System for Lagos, Nigeria</p>
        </div>

        <div class="status">
            <strong>🟢 Server Status:</strong> Running on port 3002 | API Ready | Mock Data Active
        </div>

        <div class="cards">
            <div class="card">
                <h3>🛍️ Product Catalog</h3>
                <p>Browse 5+ grocery items including rice, oil, tomatoes, bread, and eggs. All prices in Nigerian Naira.</p>
                <button class="btn" onclick="loadProducts()">Load Products</button>
                <button class="btn btn-secondary" onclick="searchProducts()">Search Items</button>
            </div>

            <div class="card">
                <h3>📋 Order Management</h3>
                <p>Complete order lifecycle from creation to delivery. Automatic pricing calculations and customer management.</p>
                <button class="btn btn-success" onclick="createOrder()">Create Order</button>
                <button class="btn btn-secondary" onclick="viewOrders()">View Orders</button>
            </div>

            <div class="card">
                <h3>💳 Payment System</h3>
                <p>Bank transfer integration with unique reference codes. Secure payment verification and processing.</p>
                <button class="btn" onclick="createPayment()">Create Payment</button>
                <button class="btn btn-secondary" onclick="verifyPayment()">Verify Payment</button>
            </div>

            <div class="card">
                <h3>🚚 Delivery Tracking</h3>
                <p>Real-time delivery tracking with ETA calculations. Professional delivery staff management.</p>
                <button class="btn btn-success" onclick="assignDelivery()">Assign Delivery</button>
                <button class="btn btn-secondary" onclick="trackDelivery()">Track Order</button>
            </div>

            <div class="card">
                <h3>📊 Admin Dashboard</h3>
                <p>Business analytics, financial reports, staff performance, and system settings.</p>
                <button class="btn" onclick="viewDashboard()">View Dashboard</button>
                <button class="btn btn-secondary" onclick="viewReports">Financial Reports</button>
            </div>

            <div class="card">
                <h3>🔧 API Testing</h3>
                <p>Test all backend endpoints directly. View JSON responses and API functionality.</p>
                <button class="btn btn-success" onclick="testAPIs()">Test All APIs</button>
                <button class="btn btn-secondary" onclick="testConnection()">Test Connection</button>
                <button class="btn btn-secondary" onclick="viewLogs()">View Logs</button>
            </div>
        </div>

        <div class="whatsapp-demo">
            <div class="whatsapp-header">
                <h3>📱 WhatsApp Order Simulator</h3>
                <p>Experience the complete WhatsApp ordering flow</p>
            </div>

            <div class="input-group">
                <label>Your WhatsApp Number:</label>
                <input type="tel" id="phoneNumber" placeholder="+2348012345678" value="+2348012345678">
            </div>

            <div class="input-group">
                <label>Select Products:</label>
                <div class="products" id="productSelection">
                    <div class="product" data-product='{"id": "1", "name": "Royal Stallion Rice", "price": 25000}'>
                        <strong>Royal Stallion Rice</strong><br>50kg - ₦250.00
                    </div>
                    <div class="product" data-product='{"id": "2", "name": "Gino Olive Oil", "price": 4500}'>
                        <strong>Gino Olive Oil</strong><br>1L - ₦45.00
                    </div>
                    <div class="product" data-product='{"id": "3", "name": "Fresh Tomatoes", "price": 1200}'>
                        <strong>Fresh Tomatoes</strong><br>1kg - ₦12.00
                    </div>
                    <div class="product" data-product='{"id": "4", "name": "Sliced Bread", "price": 800}'>
                        <strong>Sliced Bread</strong><br>1 loaf - ₦8.00
                    </div>
                    <div class="product" data-product='{"id": "5", "name": "Fresh Eggs", "price": 1500}'>
                        <strong>Fresh Eggs</strong><br>12 pieces - ₦15.00
                    </div>
                </div>
            </div>

            <div class="input-group">
                <label>Delivery Address:</label>
                <input type="text" id="deliveryAddress" placeholder="123 Estate Road, Phase 1, Lagos" value="123 Estate Road, Phase 1, Lagos">
            </div>

            <button class="btn btn-success" onclick="simulateWhatsAppOrder()">📱 Place WhatsApp Order</button>
            <button class="btn btn-secondary" onclick="simulateWhatsAppMenu()">📋 View Menu</button>

            <div id="whatsappResult" class="result" style="display: none;"></div>
        </div>

        <div class="footer">
            <p>🚀 Street Mart WhatsApp MVP - Complete Grocery Ordering System</p>
            <p>💻 Powered by Node.js, Express, TypeScript | 🗄️ PostgreSQL Ready | 📱 WhatsApp Business API Integration</p>
        </div>
    </div>

    <script>
        const API_BASE = 'http://localhost:3002';
        let selectedProducts = [];
        let currentOrder = null;

        // Product selection
        document.querySelectorAll('.product').forEach(product => {
            product.addEventListener('click', function() {
                this.classList.toggle('selected');
                const productData = JSON.parse(this.dataset.product);

                if (this.classList.contains('selected')) {
                    selectedProducts.push({...productData, quantity: 1});
                } else {
                    selectedProducts = selectedProducts.filter(p => p.id !== productData.id);
                }
                updateOrderSummary();
            });
        });

        function updateOrderSummary() {
            const total = selectedProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0);
            console.log('Selected products:', selectedProducts, 'Total:', total/100, 'NGN');
        }

        async function simulateWhatsAppOrder() {
            const phoneNumber = document.getElementById('phoneNumber').value;
            const deliveryAddress = document.getElementById('deliveryAddress').value;

            if (!phoneNumber || selectedProducts.length === 0 || !deliveryAddress) {
                alert('Please fill in all fields and select at least one product');
                return;
            }

            const resultDiv = document.getElementById('whatsappResult');
            resultDiv.style.display = 'block';
            resultDiv.innerHTML = '<strong>📱 Placing your order...</strong>';

            try {
                // Create order
                const orderResponse = await fetch(\`\${API_BASE}/orders\`, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                        customer_phone: phoneNumber,
                        items: selectedProducts,
                        delivery_address: {raw_address: deliveryAddress, zone_id: 'Z1'}
                    })
                });

                const order = await orderResponse.json();

                if (order.success) {
                    currentOrder = order.data;
                    resultDiv.innerHTML = \`
                        <strong>✅ Order Created Successfully!</strong><br>
                        Order Number: \${order.data.order_number}<br>
                        Total Amount: ₦\${order.data.total_cents / 100}<br>
                        Status: \${order.data.status}<br><br>
                        <strong>💳 Creating payment...</strong>
                    \`;

                    // Create payment
                    const paymentResponse = await fetch(\`\${API_BASE}/payments\`, {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({
                            order_id: order.data.id,
                            amount_cents: order.data.total_cents
                        })
                    });

                    const payment = await paymentResponse.json();

                    if (payment.success) {
                        resultDiv.innerHTML = \`
                            <strong>✅ Order Created Successfully!</strong><br>
                            Order Number: \${order.data.order_number}<br>
                            Total Amount: ₦\${order.data.total_cents / 100}<br>
                            Status: \${order.data.status}<br><br>
                            <strong>💳 Payment Reference Generated</strong><br>
                            Reference Code: <strong>\${payment.data.reference_code}</strong><br>
                            Amount: ₦\${payment.data.amount_cents / 100}<br>
                            Bank: Street Mart Ltd<br>
                            Account: 1234567890<br><br>
                            <em>Please make a bank transfer and use the reference code above. Your order will be confirmed automatically.</em>
                        \`;
                    }
                } else {
                    resultDiv.innerHTML = \`<strong>❌ Error:</strong> \${order.error}\`;
                }
            } catch (error) {
                resultDiv.innerHTML = \`<strong>❌ Error:</strong> \${error.message}\`;
            }
        }

        async function simulateWhatsAppMenu() {
            const resultDiv = document.getElementById('whatsappResult');
            resultDiv.style.display = 'block';
            resultDiv.innerHTML = \`
                <strong>📋 Street Mart Menu</strong><br><br>
                🛒 <strong>Available Products:</strong><br>
                1. Royal Stallion Rice (50kg) - ₦250.00<br>
                2. Gino Olive Oil (1L) - ₦45.00<br>
                3. Fresh Tomatoes (1kg) - ₦12.00<br>
                4. Sliced Bread (1 loaf) - ₦8.00<br>
                5. Fresh Eggs (12 pieces) - ₦15.00<br><br>
                📝 <strong>How to Order:</strong><br>
                Simply select products above and click "Place WhatsApp Order"<br><br>
                💳 <strong>Payment:</strong> Bank transfer with reference code<br>
                🚚 <strong>Delivery:</strong> 30-minute delivery within estate<br><br>
                <em>Select products above to place your order!</em>
            \`;
        }

        async function loadProducts() {
            console.log('🛒 Loading products from:', \`\${API_BASE}/products\`);
            try {
                const response = await fetch(\`\${API_BASE}/products\`);
                console.log('✅ Response status:', response.status);
                console.log('✅ Response headers:', response.headers);

                if (!response.ok) {
                    throw new Error(\`HTTP error! status: \${response.status}\`);
                }

                const data = await response.json();
                console.log('✅ Response data:', data);

                if (data.success) {
                    alert(\`✅ Loaded \${data.data.products.length} products successfully!\\n\\nFirst product: \${data.data.products[0].name} - ₦\${data.data.products[0].price_cents / 100}\`);
                } else {
                    console.error('❌ API Error:', data.error);
                    alert(\`❌ Error: \${data.error || 'Unknown error'}\`);
                }
            } catch (error) {
                console.error('❌ Fetch Error:', error);
                alert(\`❌ Error: \${error.message}\\n\\nCheck browser console (F12) for details\`);
            }
        }

        async function createOrder() {
            try {
                const response = await fetch(\`\${API_BASE}/orders\`, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                        customer_phone: '+2348012345678',
                        items: [{product_id: '1', quantity: 1}],
                        delivery_address: {raw_address: 'Test Address', zone_id: 'Z1'}
                    })
                });
                const data = await response.json();
                if (data.success) {
                    alert(\`✅ Order Created!\\n\\nOrder: \${data.data.order_number}\\nTotal: ₦\${data.data.total_cents / 100}\\nStatus: \${data.data.status}\`);
                } else {
                    alert(\`❌ Error: \${data.error || 'Failed to create order'}\`);
                }
            } catch (error) {
                alert(\`❌ Error: \${error.message}\`);
            }
        }

        async function viewOrders() {
            try {
                const response = await fetch(\`\${API_BASE}/orders/customer/%2B2348012345678\`);
                const data = await response.json();
                if (data.success) {
                    alert(\`📋 Customer Orders\\n\\nTotal Orders: \${data.data.total}\\nRecent Order: \${data.data.orders[0]?.order_number || 'None'}\`);
                } else {
                    alert(\`❌ Error: \${data.error || 'Failed to fetch orders'}\`);
                }
            } catch (error) {
                alert(\`❌ Error: \${error.message}\`);
            }
        }

        async function testAPIs() {
            const results = [];
            const endpoints = [
                {name: 'Products', url: '/products'},
                {name: 'Categories', url: '/products/categories'},
                {name: 'Customer Orders', url: '/orders/customer/%2B2348012345678'}
            ];

            for (const endpoint of endpoints) {
                try {
                    const response = await fetch(\`\${API_BASE}\${endpoint.url}\`);
                    const data = await response.json();
                    results.push(\`✅ \${endpoint.name}: \${response.status}\`);
                } catch (error) {
                    results.push(\`❌ \${endpoint.name}: Error\`);
                }
            }

            alert(\`🧪 API Test Results:\\n\\n\${results.join('\\n')}\`);
        }

        // Add more functions as needed...
        async function searchProducts() {
            const searchTerm = prompt('🔍 Enter search term (e.g., "tomato", "rice", "oil"):');
            if (!searchTerm || searchTerm.trim().length < 2) {
                alert('❌ Please enter at least 2 characters to search');
                return;
            }

            const searchUrl = \`\${API_BASE}/products/search?q=\${encodeURIComponent(searchTerm.trim())}\`;
            console.log('🔍 Searching products from:', searchUrl);

            try {
                const response = await fetch(searchUrl);
                console.log('✅ Search response status:', response.status);

                if (!response.ok) {
                    throw new Error(\`HTTP error! status: \${response.status}\`);
                }

                const data = await response.json();
                console.log('✅ Search response data:', data);

                if (data.success) {
                    if (data.data.products.length === 0) {
                        alert(\`🔍 No products found for "\${searchTerm}"\`);
                    } else {
                        let results = \`🔍 Found \${data.data.products.length} products for "\${searchTerm}":\\n\\n\`;
                        data.data.products.forEach(product => {
                            results += \`• \${product.name}\\n  \${product.description}\\n  Price: ₦\${product.price_cents / 100}\\n\\n\`;
                        });
                        alert(results);
                    }
                } else {
                    console.error('❌ Search API Error:', data.error);
                    alert(\`❌ Search Error: \${data.error || 'Search failed'}\`);
                }
            } catch (error) {
                console.error('❌ Search Fetch Error:', error);
                alert(\`❌ Error: \${error.message}\\n\\nCheck browser console (F12) for details\`);
            }
        }

        async function testConnection() {
            console.log('🔧 Testing API connection...');
            try {
                const response = await fetch(\`\${API_BASE}/health\`);
                console.log('✅ Health check response:', response);

                if (response.ok) {
                    const data = await response.json();
                    console.log('✅ Health check data:', data);
                    alert(\`✅ API Connection Successful!\\n\\nServer Status: \${data.status}\\nPort: \${data.port}\\nEnvironment: \${data.environment}\\n\\nTry Load Products now.\`);
                } else {
                    alert(\`❌ Health check failed: \${response.status}\`);
                }
            } catch (error) {
                console.error('❌ Connection test failed:', error);
                alert(\`❌ Connection Failed: \${error.message}\\n\\nCheck browser console (F12) for details\`);
            }
        }

        function createPayment() { alert('💳 Payment creation is included in the WhatsApp order flow above'); }
        function verifyPayment() { alert('✅ Payment verification happens automatically with reference codes'); }
        function assignDelivery() { alert('🚚 Delivery assignment: Available when order is paid'); }
        function trackDelivery() { alert('📍 Delivery tracking: Available for orders in transit'); }
        function viewDashboard() { alert('📊 Admin Dashboard: Available at /admin/dashboard endpoint'); }
        function viewReports() { alert('📈 Financial Reports: Available at /admin/reports/financial endpoint'); }
        function viewLogs() { alert('📋 Logs: Check the server console for detailed logs'); }
    </script>
</body>
</html>
  `);
});

// Rate limiting
app.use('/api/', rateLimit(100, 60 * 1000)); // 100 requests per minute per IP
app.use('/whatsapp/', rateLimit(20, 60 * 1000)); // 20 WhatsApp messages per minute per IP

// API Routes
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);
app.use('/payments', paymentRoutes);
app.use('/deliveries', deliveryRoutes);
app.use('/notifications', notificationRoutes);
app.use('/admin', adminRoutes);
app.use('/whatsapp', whatsappSimRoutes);

// Health endpoint
app.get('/health', async (_req, res) => {
  try {
    // Test database connection
    const dbTest = await pool.query('SELECT NOW()');

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '0.1.0',
      environment: config.NODE_ENV,
      database: dbTest.rows[0].now,
      port: config.PORT
    });
  } catch (error: any) {
    logger.error('Health check failed:', error);
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message || 'Unknown error'
    });
  }
});

// WhatsApp webhook (stub)
app.post('/whatsapp/webhook', (req, res) => {
  const payload = req.body;

  logger.info('WhatsApp webhook received', {
    messageId: payload.message_id,
    from: payload.from,
    to: payload.to,
    type: payload.message_type
  });

  // Basic validation for required fields per spec
  const required = ['message_id', 'from', 'to', 'timestamp', 'message_type'];
  for (const f of required) {
    if (!payload[f]) {
      logger.warn(`Missing required field: ${f}`);
      return res.status(400).json({ error: `missing ${f}` });
    }
  }

  // Enqueue handling (placeholder)
  logger.info('Message enqueued for processing', { messageId: payload.message_id });
  return res.status(200).json({ received: true });
});


// API documentation endpoint
app.get('/api-docs', (_req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Street Mart API Documentation</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .endpoint { background: #f5f5f5; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .method { background: #007bff; color: white; padding: 3px 8px; border-radius: 3px; font-size: 12px; }
        .get { background: #28a745; }
        .post { background: #007bff; }
        .patch { background: #ffc107; color: black; }
        code { background: #e9ecef; padding: 2px 5px; border-radius: 3px; }
    </style>
</head>
<body>
    <h1>🛒 Street Mart API Documentation</h1>
    <p>Complete API endpoints for the Street Mart WhatsApp MVP</p>

    <h2>📦 Products</h2>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/products</code> - Get all products
    </div>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/products/search?q=tomato</code> - Search products
    </div>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/products/categories</code> - Get categories
    </div>

    <h2>📋 Orders</h2>
    <div class="endpoint">
        <span class="method post">POST</span> <code>/orders</code> - Create order
    </div>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/orders/:id</code> - Get order details
    </div>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/orders/customer/:phone</code> - Get customer orders
    </div>
    <div class="endpoint">
        <span class="method patch">PATCH</span> <code>/orders/:id/status</code> - Update order status
    </div>

    <h2>💳 Payments</h2>
    <div class="endpoint">
        <span class="method post">POST</span> <code>/payments</code> - Create payment
    </div>
    <div class="endpoint">
        <span class="method post">POST</span> <code>/payments/verify</code> - Verify payment
    </div>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/payments/:id</code> - Get payment details
    </div>

    <h2>📱 WhatsApp</h2>
    <div class="endpoint">
        <span class="method post">POST</span> <code>/whatsapp/simulate</code> - Simulate WhatsApp message
    </div>

    <h2>🚚 Deliveries</h2>
    <div class="endpoint">
        <span class="method post">POST</span> <code>/deliveries/assign</code> - Assign delivery
    </div>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/deliveries/:id</code> - Track delivery
    </div>

    <h2>📊 Admin</h2>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/admin/dashboard</code> - Admin dashboard
    </div>
    <div class="endpoint">
        <span class="method get">GET</span> <code>/admin/reports/financial</code> - Financial reports
    </div>

    <p><a href="/">← Back to Main Interface</a></p>
</body>
</html>
  `);
});

// 404 handler
app.use('*', (req, res) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/admin/') || req.path.startsWith('/whatsapp/') || req.path.startsWith('/deliveries/') || req.path.startsWith('/notifications/') || req.path.startsWith('/orders/') || req.path.startsWith('/payments/') || req.path.startsWith('/products/')) {
    res.status(404).json({
      error: 'API Endpoint Not Found',
      path: req.originalUrl,
      method: req.method,
      message: 'This API endpoint does not exist. Check /api-docs for available endpoints.'
    });
  } else {
    res.status(404).send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Page Not Found - Street Mart</title>
    <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; min-height: 100vh; }
        .container { max-width: 500px; margin: 0 auto; }
        h1 { font-size: 3em; margin-bottom: 20px; }
        p { font-size: 1.2em; margin-bottom: 30px; }
        .btn { background: white; color: #667eea; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <h1>404</h1>
        <p>Page not found! The Street Mart WhatsApp MVP is running.</p>
        <a href="/" class="btn">Go to Main Interface</a>
        <br><br>
        <a href="/api-docs" class="btn">View API Documentation</a>
    </div>
</body>
</html>
    `);
  }
});

// Error handling middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    timestamp: new Date().toISOString()
  });
});

const PORT = config.PORT;
app.listen(PORT, () => {
  logger.info(`Street Mart WhatsApp MVP server started on port ${PORT}`, {
    environment: config.NODE_ENV,
    port: PORT,
    database: config.DB_NAME,
    host: config.HOST
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

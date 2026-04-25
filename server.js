/**
 * ============================================================================
 * 📄 FILE: server.js
 * ============================================================================
 * @description Minimal Express.js HTTP server with CRUD API endpoints + HTML views.
 *              Demonstrates routing, middleware, HTTP verbs, status codes, and 
 *              basic state management using in-memory data.
 * 
 * @architecture Express.js (CommonJS) on Node.js
 * @endpoints    GET /, GET /dashboard, GET|POST|DELETE /api/data
 * @data_store   In-memory array (⚠️ resets on server restart - NOT production-safe)
 * 
 * @usage        node server.js
 * @test_curl    curl http://localhost:8383/api/data
 *               curl -X POST -H "Content-Type: application/json" -d '{"name":"alice"}' http://localhost:8383/api/data
 *               curl -X DELETE http://localhost:8383/api/data
 * ============================================================================
 */

// ────────────────────────────────────────────────────────────────────────────
// 📦 MODULE IMPORTS & DEPENDENCIES
// ────────────────────────────────────────────────────────────────────────────

/**
 * 📥 Load Express framework via CommonJS require().
 * 
 * • Express is a minimal, flexible Node.js web framework that provides:
 *   - Robust routing (HTTP method + path → handler)
 *   - Middleware pipeline architecture (req, res, next)
 *   - Enhanced request/response objects (res.json(), req.params, etc.)
 *   - View engine integration, static file serving, error handling utilities
 * 
 * • Under the hood: Express wraps Node's native `http` module. The `app` 
 *   instance IS a request handler function compatible with `http.createServer()`.
 * 
 * • 💡 Modern Alternative: ES Modules syntax → `import express from 'express';`
 *   Requires `"type": "module"` in package.json. CommonJS remains default for 
 *   broader compatibility and slightly faster cold starts in some runtimes.
 */
const express = require('express');

// ────────────────────────────────────────────────────────────────────────────
// 🏗️ APPLICATION INITIALIZATION
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🏭 Create Express application instance.
 * 
 * • `express()` is a factory function that returns a new app object.
 * • The returned `app` is a function with signature (req, res, next) => {}, 
 *   making it directly usable as a Node.js HTTP request listener.
 * 
 * • Internal app state includes:
 *   - Middleware stack: array of functions executed in registration order
 *   - Route registry: Map<HTTP_METHOD+PATH, handler[]>
 *   - Settings: view engine, trust proxy, JSON parsing limits, etc.
 *   - Mounted sub-apps: via app.use('/path', otherExpressApp)
 * 
 * • ⚠️ Each call to express() creates an isolated instance. Useful for:
 *   - Testing (mock apps without port binding)
 *   - Microservices (compose multiple apps)
 *   - Feature isolation (mount routers at specific paths)
 */
const app = express();

// ────────────────────────────────────────────────────────────────────────────
// 🔌 NETWORK CONFIGURATION
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🔢 Define server listening port.
 * 
 * • Port ranges:
 *   0–1023   : Privileged/system ports (require sudo/admin on Unix)
 *   1024–49151: Registered/user ports (safe for apps) ← 8383 lives here
 *   49152–65535: Dynamic/ephemeral ports (OS-assigned for clients)
 * 
 * • ⚠️ Hardcoding limits deployment flexibility. Cloud platforms 
 *   (Heroku, Render, AWS, Docker, K8s) inject PORT via environment variables.
 * 
 * • 💡 Production Pattern:
 *   const PORT = Number(process.env.PORT) || 8383;
 *   → Always parse env vars to avoid string/number coercion bugs.
 *   → Fallback ensures local development still works without .env setup.
 */
const PORT = 8383;

// ────────────────────────────────────────────────────────────────────────────
// ⚙️ MIDDLEWARE CONFIGURATION
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🧩 Register JSON body-parsing middleware.
 * 
 * • `express.json()` returns a middleware function that:
 *   1. Checks if incoming request has Content-Type: application/json
 *   2. Reads the request body stream asynchronously
 *   3. Parses JSON string → JavaScript object
 *   4. Attaches result to req.body for downstream handlers
 * 
 * • 🔄 Execution Order Matters: Middleware runs in registration order.
 *   This MUST be declared BEFORE any route that accesses req.body.
 * 
 * • ⚙️ Configuration Options (common production tweaks):
 *   express.json({
 *     limit: '10mb',           // Prevent huge payload attacks
 *     strict: true,            // Reject non-object/non-array JSON
 *     type: ['application/json', 'application/vnd.api+json'] // Custom MIME types
 *   })
 * 
 * • ❗ Without this middleware: req.body will be undefined for POST/PUT requests,
 *   even if the client sends JSON. Common beginner pitfall.
 * 
 * • 💡 Complementary Middleware:
 *   - express.urlencoded({ extended: true }) → Parse HTML form submissions
 *   - express.text() / express.raw() → Handle other content types
 *   - Third-party: multer (file uploads), cookie-parser, compression, etc.
 */
app.use(express.json());

// ────────────────────────────────────────────────────────────────────────────
// 💾 IN-MEMORY DATA STORE (⚠️ DEVELOPMENT ONLY)
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🗃️ Simple array to hold application state.
 * 
 * • Purpose: Demonstrate CRUD operations without database complexity.
 * • ⚠️ CRITICAL LIMITATIONS:
 *   - Data resets to initial state on every server restart
 *   - NOT thread-safe: Concurrent requests can cause race conditions
 *   - NOT scalable: Data exists only in this single process's memory
 *   - NOT persistent: No durability guarantees (power loss = data loss)
 * 
 * • 💡 Production Alternatives:
 *   - Relational: PostgreSQL, MySQL, SQLite (via Prisma, Sequelize, Drizzle)
 *   - NoSQL: MongoDB, Redis, Firebase (via Mongoose, native drivers)
 *   - ORM/Query Builders: Add validation, migrations, connection pooling
 * 
 * • 🔒 Security Note: Never expose raw internal data structures directly.
 *   Always validate/sanitize inputs and filter outputs (avoid leaking sensitive fields).
 */
let data = ['james'];

// ────────────────────────────────────────────────────────────────────────────
// 🛣️ ROUTE DEFINITIONS: ENDPOINTS & HANDLERS
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🌐 HTTP Verbs & Routing Fundamentals
 * 
 * • HTTP Method (Verb): Defines the ACTION to perform on a resource
 *   GET    : Retrieve data (safe, idempotent, cacheable)
 *   POST   : Create new resource (not idempotent, may have side effects)
 *   PUT    : Replace entire resource (idempotent)
 *   PATCH  : Partially update resource (not always idempotent)
 *   DELETE : Remove resource (idempotent)
 * 
 * • Route Path: URL pattern that triggers this handler
 *   - Static: '/api/data' (exact match)
 *   - Dynamic: '/users/:id' (params extracted to req.params)
 *   - Regex/Complex: app.get('/file/*', ...) (advanced use)
 * 
 * • Endpoint = HTTP Method + Route Path (e.g., "GET /api/data")
 * 
 * • Handler Signature: (req, res, next) => { ... }
 *   req  : IncomingMessage enhanced by Express (query, params, body, headers, etc.)
 *   res  : ServerResponse enhanced by Express (send, json, status, redirect, etc.)
 *   next : Function to pass control to next middleware/handler (or skip to error handler)
 * 
 * • 🔄 Route Matching Order: Express evaluates routes TOP-DOWN. First match wins.
 *   Place specific routes BEFORE generic ones (e.g., '/api/data/new' before '/api/:id').
 */

// ────────────────────────────────────────────────────────────────────────────
// 🏠 VIEW ROUTES (HTML RESPONSES - Browser-Facing)
// ────────────────────────────────────────────────────────────────────────────

/**
 * 📄 GET / → Homepage endpoint (serves HTML view)
 * 
 * • Purpose: Render a simple HTML page for browser users.
 * • Request Flow:
 *   1. User navigates to http://localhost:8383/ in browser
 *   2. Browser sends GET request with Accept: text/html header
 *   3. Express matches route, executes handler
 *   4. Handler logs request details, sends HTML string as response
 *   5. Browser parses HTML, renders page, executes inline <script>
 * 
 * • 🔍 Request Object Properties Used:
 *   req.method → 'GET' (HTTP verb)
 *   req.url    → '/' (requested path)
 *   req.headers, req.ip, req.query also available for advanced use
 * 
 * • 📤 Response Methods Compared:
 *   res.send()      : Auto-detects content-type; handles strings, objects, buffers
 *   res.json()      : Forces application/json; stringifies JS object
 *   res.sendStatus(): Sends only HTTP status code (no body)
 *   res.render()    : Uses view engine (EJS, Pug) to generate HTML from template
 * 
 * • ⚠️ Security Note: Template literals with user input risk XSS attacks.
 *   Always escape dynamic content: use a templating engine or sanitize output.
 * 
 * • 💡 Production Enhancement: Move HTML to separate view files/templates,
 *   add CSS/JS via static file serving (express.static('public')), implement CSP headers.
 */
app.get('/', (req, res) => {
    // 🪵 Logging: Track user navigation for debugging/analytics
    // ⚠️ console.log is synchronous and can block event loop under high load.
    // 💡 Production: Replace with async structured logger (Pino, Winston, Bunyan)
    console.log('🏠 User requested homepage');
    console.log(`📥 Received ${req.method} request at ${req.url} from ${req.ip}`);

    // 🎨 Send HTML response with inline styles and embedded JavaScript
    // • Template literals (`...`) allow multi-line strings and ${} interpolation
    // • JSON.stringify(data) converts JS array → JSON string for safe HTML embedding
    // • Inline <script> executes in browser context (be cautious of XSS with dynamic data)
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Home</title>
            <style>
                body { background: pink; color: blue; font-family: sans-serif; padding: 2rem; }
                a { color: darkblue; margin: 0.5rem; display: inline-block; }
            </style>
        </head>
        <body>
            <h1>👋 Welcome</h1>
            <p>📦 Current Data Store:</p>
            <pre>${JSON.stringify(data, null, 2)}</pre>
            <nav>
                <a href="/dashboard">📊 Dashboard</a>
                <a href="/api/data" target="_blank">🔌 View API Data (JSON)</a>
            </nav>
            <script>
                // 🖥️ Client-side JavaScript executes in browser
                console.log('✅ Page loaded. Data:', ${JSON.stringify(data)});
            </script>
        </body>
        </html>
    `);
    // 🔄 Implicit: Express sets Content-Type: text/html; charset=utf-8
    // 🔄 Implicit: Express sets Content-Length and ends the response
});

/**
 * 📊 GET /dashboard → Dashboard view endpoint
 * 
 * • Purpose: Simple navigation page demonstrating route separation.
 * • Pattern: Keep view routes (HTML) separate from API routes (JSON) for clarity.
 * • 💡 Enhancement: Add authentication middleware to protect dashboard:
 *   app.get('/dashboard', isAuthenticated, (req, res) => { ... });
 */
app.get('/dashboard', (req, res) => {
    console.log('📊 User accessed dashboard view');
    
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Dashboard</title>
            <style>
                body { font-family: monospace; padding: 2rem; background: #f0f0f0; }
                h1 { color: #333; }
                a { color: #0066cc; text-decoration: none; }
                a:hover { text-decoration: underline; }
            </style>
        </head>
        <body>
            <h1>📊 Dashboard</h1>
            <p>🔗 Navigation:</p>
            <ul>
                <li><a href="/">← Back to Home</a></li>
                <li><a href="/api/data" target="_blank">🔌 Fetch API Data (GET)</a></li>
                <li><button onclick="fetch('/api/data', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:'new-item'})})">➕ Add Item (POST)</button></li>
                <li><button onclick="fetch('/api/data', {method:'DELETE'})">🗑️ Remove Item (DELETE)</button></li>
            </ul>
            <script>
                console.log('📊 Dashboard loaded at', new Date().toISOString());
            </script>
        </body>
        </html>
    `);
});

// ────────────────────────────────────────────────────────────────────────────
// 🔌 API ROUTES (JSON RESPONSES - Programmatic/Client-Facing)
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🗂️ API Design Principles Demonstrated:
 * 
 * • RESTful Convention: Use /api/* prefix to separate programmatic endpoints from views
 * • Resource-Oriented: /api/data represents a collection resource
 * • HTTP Verbs Map to CRUD:
 *   GET    → READ (fetch all items)
 *   POST   → CREATE (add new item)
 *   PUT    → UPDATE (replace item - not implemented here)
 *   DELETE → DELETE (remove item)
 * 
 * • Status Code Semantics (RFC 7231):
 *   200 OK           : Request succeeded, response body contains requested data
 *   201 Created      : Resource successfully created (include Location header ideally)
 *   204 No Content   : Success but no body to return (common for DELETE)
 *   400 Bad Request  : Client sent invalid/malformed data
 *   404 Not Found    : Requested resource doesn't exist
 *   500 Server Error : Unhandled exception on server
 * 
 * • 💡 Production Enhancements:
 *   - Add input validation (express-validator, zod) before processing req.body
 *   - Implement pagination for GET: ?page=1&limit=20
 *   - Add authentication/authorization middleware
 *   - Return consistent JSON envelope: { success: true, data: ..., error: null }
 *   - Log API requests separately from view requests for analytics
 */

/**
 * 🔍 GET /api/data → READ endpoint (fetch all items as JSON)
 * 
 * • Purpose: Provide machine-readable data for frontend apps, mobile clients, or third-party integrations.
 * • Response Format: JSON array (Content-Type: application/json)
 * • Idempotent & Safe: Multiple identical requests have no side effects.
 * 
 * • 💡 Optimization: For large datasets, add:
 *   - Filtering: ?status=active
 *   - Sorting: ?sort=name&order=asc  
 *   - Field selection: ?fields=name,id (projection)
 *   - Caching headers: res.set('Cache-Control', 'public, max-age=300')
 */
app.get('/api/data', (req, res) => {
    console.log('🔍 API: Fetching all data items');
    
    // 📤 Send JSON response
    // • res.status(200) is implicit (200 is default), but explicit is clearer for learners
    // • res.send(data) auto-sets Content-Type: application/json and stringifies the array
    // • 💡 Alternative: res.json(data) is more explicit and conventional for API responses
    res.status(200).json(data);
    
    // 🔄 Response ends automatically after send/json. No further code executes for this request.
});

/**
 * ➕ POST /api/data → CREATE endpoint (add new item)
 * 
 * • Purpose: Accept client-submitted data to create a new resource in the collection.
 * • Request Requirements:
 *   - Method: POST
 *   - Headers: Content-Type: application/json
 *   - Body: JSON object with expected fields (e.g., { "name": "alice" })
 * 
 * • ⚠️ Critical Flow Notes:
 *   1. express.json() middleware MUST run first to populate req.body
 *   2. Always validate req.body before use (prevent injection, type errors)
 *   3. Send response AFTER completing async operations (DB writes, etc.)
 * 
 * • 🔄 Current Implementation Quirk:
 *   - res.sendStatus(201) is called BEFORE data.push(), but order doesn't matter
 *     because both are synchronous. For async DB operations, ALWAYS send response
 *     in the callback/promise resolution to avoid "headers already sent" errors.
 * 
 * • 💡 Production Improvements:
 *   - Validate input: if (!newData.name) return res.status(400).json({ error: 'name required' });
 *   - Sanitize input: escape HTML, trim strings, enforce type constraints
 *   - Generate unique ID: newData.id = crypto.randomUUID()
 *   - Return created resource: res.status(201).location('/api/data/' + id).json(newItem)
 *   - Add rate limiting to prevent abuse
 */
app.post('/api/data', (req, res) => {
    console.log('➕ API: Creating new data item');
    console.log('📥 Request body:', req.body);
    
    // 🧾 Extract data from parsed JSON body
    // ⚠️ Destructuring without validation risks undefined values if client omits fields
    const { name } = req.body;
    
    // 🛡️ Basic validation (expand in production)
    if (!name || typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({ 
            error: 'Invalid input', 
            message: 'Field "name" is required and must be a non-empty string' 
        });
    }
    
    // 💾 Mutate in-memory store (⚠️ not thread-safe or persistent)
    const sanitizedName = name.trim();
    data.push(sanitizedName);
    
    console.log('✅ Added item:', sanitizedName, '| Total items:', data.length);
    
    // 📤 Respond with 201 Created + optional location header
    // • 201 indicates resource was successfully created
    // • Location header helps clients find the new resource (REST best practice)
    res.status(201)
       .set('Location', `/api/data/${data.length - 1}`) // hypothetical resource URL
       .json({ 
           success: true, 
           message: 'Item created successfully',
           data: { name: sanitizedName, index: data.length - 1 }
       });
});

/**
 * 🗑️ DELETE /api/data → DELETE endpoint (remove last item)
 * 
 * • Purpose: Demonstrate resource deletion. Current implementation removes 
 *   the last array element (LIFO stack behavior) for simplicity.
 * 
 * • ⚠️ Production Reality:
 *   - Real apps delete by unique ID: DELETE /api/data/:id
 *   - Require authentication/authorization: "Can this user delete this resource?"
 *   - Implement soft deletes (is_deleted flag) for auditability
 *   - Return 204 No Content when deletion succeeds with nothing to return
 * 
 * • 🔄 Idempotency: DELETE should be idempotent. Deleting an already-deleted 
 *   resource should still return success (204 or 404 depending on design choice).
 */
app.delete('/api/data', (req, res) => {
    console.log('🗑️ API: Deleting data item');
    
    // 🛡️ Check if data exists before mutating
    if (data.length === 0) {
        return res.status(404).json({ 
            error: 'Not Found', 
            message: 'No items remaining to delete' 
        });
    }
    
    // 💾 Remove last element (LIFO) and capture value for logging
    const removedItem = data.pop();
    console.log('✅ Removed item:', removedItem, '| Remaining:', data.length);
    
    // 📤 Respond with 200 OK + confirmation (alternative: 204 No Content)
    // • 203 Non-Authoritative Information (original code) is semantically incorrect here
    // • 200 OK is appropriate when returning a response body confirming deletion
    res.status(200).json({
        success: true,
        message: 'Item deleted successfully',
        deleted: removedItem,
        remainingCount: data.length
    });
});

// ────────────────────────────────────────────────────────────────────────────
// 🚦 SERVER STARTUP & LIFECYCLE
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🚀 Bind server to network port and start accepting connections.
 * 
 * • app.listen() internally:
 *   1. Creates Node.js http.Server instance: http.createServer(app)
 *   2. Calls server.listen(PORT, callback)
 *   3. OS allocates port; callback fires on 'listening' event
 * 
 * • ⏱️ Non-Blocking: Port binding is async. Event loop continues processing 
 *   other tasks while waiting for OS confirmation.
 * 
 * • 📦 Return Value: app.listen() returns the underlying http.Server instance.
 *   CAPTURE THIS for production needs:
 *   const server = app.listen(PORT, callback);
 *   → Required for graceful shutdown, health checks, testing, clustering
 * 
 * • ❗ Missing Catch-All Handler: Requests to undefined routes (e.g., /contact) 
 *   will hang indefinitely. Express does NOT auto-send 404. Add this AFTER all routes:
 *   app.use((req, res) => res.status(404).json({ error: 'Not Found' }));
 */
const server = app.listen(PORT, () => {
    // ✅ Startup logging (enhanced for clarity)
    console.log(`✅ Server initialized and listening`);
    console.log(`🔗 Local:   http://localhost:${PORT}`);
    console.log(`🌐 Network: http://${getLocalIP()}:${PORT} (if accessible)`);
    console.log(`📦 Routes registered:`);
    console.log(`   GET    /           → HTML homepage`);
    console.log(`   GET    /dashboard  → HTML dashboard`);
    console.log(`   GET    /api/data   → JSON: fetch all items`);
    console.log(`   POST   /api/data   → JSON: create new item`);
    console.log(`   DELETE /api/data   → JSON: delete last item`);
    console.log(`\n💡 Test with: curl http://localhost:${PORT}/api/data`);
});

// ────────────────────────────────────────────────────────────────────────────
// 🛡️ PRODUCTION SAFEGUARDS (Recommended Additions)
// ────────────────────────────────────────────────────────────────────────────

/**
 * 🔄 Graceful Shutdown Handler
 * 
 * • Why: Cloud platforms send SIGTERM before stopping containers. 
 *   Without handling it, in-flight requests get abruptly terminated.
 * 
 * • What it does:
 *   1. Stop accepting new connections (server.close())
 *   2. Finish processing existing requests (Express handles this automatically)
 *   3. Close DB connections, flush logs, cleanup resources
 *   4. Exit process cleanly after timeout fallback
 * 
 * • 💡 Add this for Docker/K8s/PM2 deployments:
 */
/*
process.on('SIGTERM', () => {
  console.log('📡 SIGTERM received. Starting graceful shutdown...');
  server.close(() => {
    console.log('💤 HTTP server closed. Cleaning up resources...');
    // Close database: await db.$disconnect();
    // Flush logs: await logger.flush();
    process.exit(0);
  });
  // Force exit after 10s if connections linger (prevents hung deployments)
  setTimeout(() => {
    console.error('⚠️ Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
});
*/

/**
 * 🛑 Global Error Handler Middleware (MUST be last route)
 * 
 * • Catches unhandled errors from async routes or middleware
 * • Signature requires 4 parameters: (err, req, res, next)
 * • Prevents server crashes from unhandled promise rejections
 * 
 * • 💡 Add this AFTER all routes:
 */
/*
app.use((err, req, res, next) => {
  console.error('💥 Unhandled Error:', err.message, err.stack);
  
  // Avoid leaking stack traces in production
  const isProd = process.env.NODE_ENV === 'production';
  res.status(err.status || 500).json({
    error: isProd ? 'Internal Server Error' : err.message,
    ...(isProd ? {} : { stack: err.stack }) // Dev-only detail
  });
});
*/

/**
 * 🌐 Helper: Get local machine IP for network access info
 * (Convenience function for startup logging)
 */
function getLocalIP() {
  try {
    const os = require('os');
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  } catch (e) { /* ignore */ }
  return 'localhost';
}

// ────────────────────────────────────────────────────────────────────────────
// 📚 HTTP STATUS CODES REFERENCE (Used in this file)
// ────────────────────────────────────────────────────────────────────────────
/**
 * ✅ Success (2xx):
 *   200 OK                : Request succeeded, response body contains result
 *   201 Created           : Resource successfully created (include Location header)
 *   204 No Content        : Success, but no body to return (ideal for DELETE)
 * 
 * ⚠️ Client Errors (4xx):
 *   400 Bad Request       : Invalid syntax, missing required fields, validation failed
 *   401 Unauthorized      : Authentication required or failed
 *   403 Forbidden         : Authenticated but lacks permission for this action
 *   404 Not Found         : Resource or route does not exist
 *   409 Conflict          : Request conflicts with current state (e.g., duplicate)
 * 
 * 💥 Server Errors (5xx):
 *   500 Internal Error    : Unhandled exception, bug, or unexpected condition
 *   503 Service Unavailable : Server overloaded or down for maintenance
 * 
 * 💡 Pro Tip: Always match status code semantics to the outcome. 
 *   Misusing codes (e.g., 200 for errors) breaks client libraries, monitoring, and caching.
 */

// ────────────────────────────────────────────────────────────────────────────
// 🧪 TESTING & MODULE EXPORT (For integration tests)
// ────────────────────────────────────────────────────────────────────────────
/**
 * 💡 Export app for testing without port binding.
 * 
 * • Testing libraries like Supertest can import `app` and send requests 
 *   directly without starting a real HTTP server.
 * 
 * • Pattern:
 *   // server.js
 *   module.exports = app;
 *   
 *   // test.js  
 *   const request = require('supertest');
 *   const app = require('./server');
 *   test('GET /api/data returns array', async () => {
 *     const res = await request(app).get('/api/data');
 *     expect(res.status).toBe(200);
 *     expect(Array.isArray(res.body)).toBe(true);
 *   });
 */
module.exports = app;

// 🎯 END OF FILE
// ============================================================================
// ✅ This server now demonstrates:
//    • Express setup & middleware pipeline
//    • HTML view routes vs JSON API routes  
//    • CRUD operations with proper HTTP verbs
//    • Request logging & response handling
//    • Production readiness considerations (inline comments)
//    • Testing/export patterns
//
// 🚀 Next Steps for Production:
//    1. Replace in-memory `data` with persistent database
//    2. Add input validation & sanitization middleware
//    3. Implement authentication (JWT, sessions, OAuth)
//    4. Add rate limiting, CORS, helmet security headers
//    5. Use structured logging (Pino/Winston) instead of console.log
//    6. Add health check endpoint (/health) for load balancers
//    7. Run behind reverse proxy (Nginx) with TLS termination
// ============================================================================
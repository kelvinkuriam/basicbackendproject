/**
 * @file server.js
 * @description Minimal Express.js HTTP server bootstrap.
 *              Initializes the Express application, binds to a network port,
 *              and starts listening for incoming HTTP requests.
 * @requires express (npm install express)
 * @runtime Node.js (CommonJS module system)
 */

// 📦 Import the Express framework using Node.js CommonJS module resolution.
// Express is a lightweight, unopinionated web framework that sits on top of 
// Node.js's native `http` and `https` modules. It provides routing, middleware 
// pipelines, request/response object enhancements, and utility helpers.
const express = require('express');

// 🏗️ Instantiate the Express application.
// `app` is a function that acts as the central request handler.
// Under the hood, it creates a dispatcher that routes incoming requests 
// through a middleware pipeline before matching them to defined route handlers.
const app = express();

// 🔌 Define the network port the server will bind to.
// 8383 is an arbitrary ephemeral port. In production, this should be 
// dynamically sourced via environment variables to support PaaS, Docker, 
// or multi-instance deployments.
const PORT = 8383;

/**
 * 🚀 Bind and start the HTTP server.
 * 
 * `app.listen()` is a convenience wrapper around Node's native 
 * `http.createServer(app).listen(PORT, callback)`.
 * 
 * It is asynchronous and non-blocking. The callback executes once the 
 * underlying OS has successfully allocated the port and the server 
 * is ready to accept TCP connections.
 * 
 * @param {number} PORT - The TCP port to listen on.
 * @param {Function} callback - Runs on the 'listening' event.
 */

//http verbsand routes
//the method informs the nature of request and the route is a further subdiectory (we direct the request to th body of the code to respond appropriately and these locations or routes are called endpoints)
app.get('/',(req,res)=>{
    //endpoint 1 -/
    console.log('Received GET request at /',req.method,req.url);
    //res.send('Hello World') 
    res.sendStatus(200) //status code 200 means the request was successful and the server is sending back the requested data in the response body
})

app.get('/dashboard',(req,res)=>{
    console.log(`i hit the dash endpoint`)
    res.send('hi')
})


app.listen(PORT, () => {
  console.log(`✅ Server is running on port ${PORT}`);
  console.log(`🌐 Local URL: http://localhost:${PORT}`);
  console.log(`🔍 Access logs: None configured (add Morgan/Winston for production)`);
});

//status codes
// 200 - OK
// 201 - Created
// 400 - Bad Request
// 404 - Not Found
// 500 - Internal Server Error
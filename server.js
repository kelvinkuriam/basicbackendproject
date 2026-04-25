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

app.use(express.json()) //middleware to parse incoming JSON request bodies and make them available under req.body

let data =['james']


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
    console.log('User requested homepage website')
    console.log('Received GET request at /',req.method,req.url);
    //res.send('Hello World') 
    //res.sendStatus(200) //status code 200 means the request was successful and the server is sending back the requested data in the response body
    res.send(`
        <body style = "background:pink; color:blue;">
        <p>
        ${JSON.stringify(data)}
        </p>
        <a href = "/dashboard">DashBoard</a>
        
        </body>
        <script>console.log("This is my script")</script>
        
        `
        )
})

app.get('/dashboard',(req,res)=>{
    console.log(`i hit the dash endpoint`)
    res.send(`
        <body>
        <h1>DashBoard</h1>
        <a href="/">Home</a>
        </body>
        
        
        
        `)
})

//type 1-website endpoints these endpoints send back html and come when a user enters url in a browser

//API endpoints (non visual) - 
//CRUD create - post read-get update-put and delete-delete
app.get('/api/data',(req,res)=>{
    console.log(`i hit the api endpoint`)
    //res.json(data);
    res.status(200).send(data);
})

app.post('/api/data',(req,res)=>{
    //someone wants to create a user for example when they click a sign up button
    //the user clicks the sign up button and the frontend sends a post request to the backend with the user data in the body of the request and then the backend creates a new user in the database and sends back a response to the frontend with the status of the request and the newly created user data
    const newData = req.body;
    res.sendStatus(201) //status code 201 means the request was successful and the server has created a new resource as a result of the request and the new resource is sent back in the response body
    data.push(newData.name)
    console.log(newData)
})


app.delete('/api/data',(req,res)=>{
    data.pop()
    console.log('Deleted element at end of array')
    res.sendStatus(203)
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
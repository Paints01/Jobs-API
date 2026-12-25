require('dotenv').config();
//require('express-async-errors'); appearntly express 5 doesn't need this package

// //extra security package
// // const helmet = require('helmet');
// // const cors = require('cors');
// const {rateLimit} = require('express-rate-limit');

const express = require('express');
const app = express();

//connectDB
const connectDB = require('./db/connect');
const authenticateUser = require('./middleware/authentication');


//routers
const authRouter = require('./routes/auth');
const jobsRouter = require('./routes/jobs');


// error handler
const notFoundMiddleware = require('./middleware/not-found');
const errorHandlerMiddleware = require('./middleware/error-handler');

app.use(express.json());
// extra packages

//security packages invoking
// app.set('trust proxy', 1);
// app.use(
//   rateLimit({
//     windowMs: 15*60*1000, //15 minutes
//     max:100, // limit each IP to 100 requests per windowMs
//   }));
// app.use(helmet());
// app.use(cors());


// routes
app.get('/', (req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Jobs API</title>
  <style>
    body { max-width: 900px; margin: 3rem auto; padding: 0 1rem; font: 16px/1.5 system-ui, sans-serif; color: #202124; }
    h1 { margin-bottom: 0.25rem; }
    p { color: #555; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0 2rem; }
    th, td { padding: 0.75rem; border-bottom: 1px solid #ddd; text-align: left; }
    th { background: #f5f5f5; }
    code { background: #f1f1f1; padding: 0.15rem 0.35rem; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>Jobs API</h1>
  <p>API reference. Send requests to this server using the HTTP methods shown below.</p>

  <h2>Authentication</h2>
  <table>
    <thead><tr><th>Method</th><th>Endpoint</th><th>JSON body</th><th>Description</th></tr></thead>
    <tbody>
      <tr><td>POST</td><td><code>/api/v1/auth/register</code></td><td><code>name</code>, <code>email</code>, <code>password</code></td><td>Create an account and receive a token.</td></tr>
      <tr><td>POST</td><td><code>/api/v1/auth/login</code></td><td><code>email</code>, <code>password</code></td><td>Log in and receive a token.</td></tr>
    </tbody>
  </table>

  <h2>Jobs</h2>
  <p>These endpoints require an <code>Authorization: Bearer &lt;token&gt;</code> header.</p>
  <table>
    <thead><tr><th>Method</th><th>Endpoint</th><th>Description</th></tr></thead>
    <tbody>
      <tr><td>GET</td><td><code>/api/v1/jobs</code></td><td>List the authenticated user's jobs.</td></tr>
      <tr><td>POST</td><td><code>/api/v1/jobs</code></td><td>Create a job. JSON body: <code>company</code>, <code>position</code>, optional <code>status</code>.</td></tr>
      <tr><td>GET</td><td><code>/api/v1/jobs/:id</code></td><td>Get one of the authenticated user's jobs by id.</td></tr>
      <tr><td>PATCH</td><td><code>/api/v1/jobs/:id</code></td><td>Update one of the authenticated user's jobs. JSON body: fields to update, such as <code>company</code>, <code>position</code>, or <code>status</code>.</td></tr>
      <tr><td>DELETE</td><td><code>/api/v1/jobs/:id</code></td><td>Delete one of the authenticated user's jobs by id.</td></tr>
    </tbody>
  </table>

  <p>API requests and responses use JSON. Use an API client such as Postman or Thunder Client to send POST, PATCH, and DELETE requests.</p>
</body>
</html>`);
});

app.get('/api/v1/auth/login', (req, res) => {
  res
    .status(405)
    .set('Allow', 'POST')
    .json({ msg: 'Login requires a POST request with email and password in a JSON body.' });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/jobs', authenticateUser ,jobsRouter);

app.use(notFoundMiddleware);
app.use(errorHandlerMiddleware);

const port = process.env.PORT || 3000;

const start = async () => {
  try {
    await connectDB(process.env.MONGO_URI)
    app.listen(port, () =>
      console.log(`Server is listening on port ${port}...`)
    );
  } catch (error) {
    console.log(error);
  }
};

start();

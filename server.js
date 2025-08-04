
const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(cookieParser());
app.use(express.static('public'));
const dataPath = path.join(__dirname, 'data');

if (!fs.existsSync(dataPath)) fs.mkdirSync(dataPath);

// --- Login Endpoint ---
app.post('/api/login', (req, res) => {
  const { userId, password } = req.body;
  const users = JSON.parse(fs.readFileSync(path.join(dataPath, 'users.json')));
  const user = users.find(u => u.userId === userId && u.password === password);
  if (user) {
    res.cookie('userId', user.userId, { httpOnly: true });
    res.json({ status: 'success' });
  } else {
    res.status(401).json({ status: 'fail', message: 'Invalid credentials' });
  }
});

// --- Auth Middleware ---
function authMiddleware(req, res, next) {
  if (req.cookies.userId) {
    next();
  } else {
    res.redirect('/login.html');
  }
}

// --- Protected Dashboard ---
app.get('/dashboard.html', authMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// --- Save GPS ---
app.post('/api/save-location', (req, res) => {
  const logFile = path.join(dataPath, 'locations.json');
  const { userId, latitude, longitude, timestamp } = req.body;
  const newEntry = { userId, latitude, longitude, timestamp };
  let existingData = [];
  if (fs.existsSync(logFile)) {
    existingData = JSON.parse(fs.readFileSync(logFile));
  }
  existingData.push(newEntry);
  fs.writeFileSync(logFile, JSON.stringify(existingData, null, 2));
  res.json({ status: 'success' });
});

app.get('/api/locations', (req, res) => {
  const logFile = path.join(dataPath, 'locations.json');
  if (fs.existsSync(logFile)) {
    res.setHeader('Content-Type', 'application/json');
    res.send(fs.readFileSync(logFile));
  } else {
    res.json([]);
  }
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));

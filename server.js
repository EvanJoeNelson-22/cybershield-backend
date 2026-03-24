const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
// Use process.env.PORT for deployment (like Render/Heroku)
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// Middleware
app.use(cors());
app.use(express.json());

// Initialize data file safely
function initDataFile() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [], reports: [], files: [] }));
    }
  } catch (err) {
    console.error('⚠️ Could not initialize data file:', err);
  }
}
initDataFile();

function readData() {
  const fileData = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(fileData);
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function generateShareCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const genKey = (len) => Array.from({length:len}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return 'CS-' + genKey(6) + '-' + genKey(6) + '-' + genKey(4);
}

// ═══════════════════════════════════════════
// API ENDPOINTS
// ═══════════════════════════════════════════

app.post('/api/register', (req, res, next) => {
  try {
    const { name, email, pass } = req.body;
    if (!name || !email || !pass) return res.status(400).json({ error: 'Missing required fields' });

    const data = readData();
    if (data.users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const newUser = { id: Date.now(), name, email, pass };
    data.users.push(newUser);
    writeData(data);

    res.status(201).json({ message: 'User created successfully', user: { id: newUser.id, name, email } });
  } catch (err) { next(err); }
});

app.post('/api/login', (req, res, next) => {
  try {
    const { email, pass } = req.body;
    const data = readData();
    
    const user = data.users.find(u => u.email === email && u.pass === pass);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    
    res.json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) { next(err); }
});

app.get('/api/reports', (req, res, next) => {
  try {
    const data = readData();
    res.json(data.reports);
  } catch (err) { next(err); }
});

app.post('/api/reports', (req, res, next) => {
  try {
    const report = req.body;
    const data = readData();
    
    report.id = report.id || Date.now();
    report.time = report.time || new Date().toLocaleString();
    report.refId = report.refId || 'INC-' + Date.now().toString(36).toUpperCase();

    data.reports.unshift(report);
    writeData(data);
    res.status(201).json({ message: 'Report added successfully', report });
  } catch (err) { next(err); }
});

app.delete('/api/reports/:id', (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const data = readData();
    const initialLength = data.reports.length;
    
    data.reports = data.reports.filter(r => r.id !== id);
    if (data.reports.length === initialLength) return res.status(404).json({ error: 'Report not found' });
    
    writeData(data);
    res.json({ message: 'Report deleted successfully', id });
  } catch (err) { next(err); }
});

app.get('/api/files', (req, res, next) => {
  try {
    const data = readData();
    res.json(data.files);
  } catch (err) { next(err); }
});

app.post('/api/files', (req, res, next) => {
  try {
    const fileData = req.body;
    const data = readData();
    
    fileData.id = fileData.id || Date.now();
    fileData.createdAt = fileData.createdAt || new Date().toISOString();
    fileData.shareCode = generateShareCode();

    data.files.unshift(fileData);
    writeData(data);
    
    res.status(201).json({ message: 'File metadata added successfully', file: fileData, shareCode: fileData.shareCode });
  } catch (err) { next(err); }
});

app.delete('/api/files/:id', (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const data = readData();
    const initialLength = data.files.length;
    
    data.files = data.files.filter(f => f.id !== id);
    if (data.files.length === initialLength) return res.status(404).json({ error: 'File not found' });

    writeData(data);
    res.json({ message: 'File deleted successfully', id });
  } catch (err) { next(err); }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('🔥 Server Error:', err.message);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`✅ CyberShield API running on port ${PORT}`);
});

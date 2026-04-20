const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const USERNAME = 'admin';
const PASSWORD = 'temp2024';

function authMiddleware(req, res, next) {
  const token = req.headers.authorization;
  if (!token || token !== 'Bearer valid-token') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === USERNAME && password === PASSWORD) {
    res.json({ token: 'valid-token', username });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

const dataFile = path.join(__dirname, 'data.json');
const queueFile = path.join(__dirname, 'queue.json');

function loadData() {
  try {
    if (fs.existsSync(dataFile)) {
      return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    }
  } catch (e) {}
  return [];
}

function saveData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function loadQueue() {
  try {
    if (fs.existsSync(queueFile)) {
      return JSON.parse(fs.readFileSync(queueFile, 'utf8'));
    }
  } catch (e) {}
  return [];
}

function saveQueue(queue) {
  fs.writeFileSync(queueFile, JSON.stringify(queue, null, 2));
}

app.get('/api/temps', authMiddleware, (req, res) => {
  const { start, end } = req.query;
  let temps = loadData();
  if (start && end) {
    temps = temps.filter(t => t.timestamp >= start && t.timestamp <= end);
  }
  temps.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  res.json(temps);
});

app.post('/api/upload', authMiddleware, (req, res) => {
  const { temps } = req.body;
  if (!Array.isArray(temps)) {
    return res.status(400).json({ error: 'Invalid data format' });
  }

  const queue = loadQueue();
  queue.push(...temps);
  saveQueue(queue);

  res.json({ success: true, count: temps.length });
});

app.get('/api/queue/status', authMiddleware, (req, res) => {
  const queue = loadQueue();
  res.json({ pending: queue.length });
});

app.post('/api/queue/process', authMiddleware, (req, res) => {
  const queue = loadQueue();
  if (queue.length === 0) {
    return res.json({ processed: 0 });
  }

  const batch = queue.splice(0, 100);
  const data = loadData();
  data.push(...batch);
  saveData(data);
  saveQueue(queue);

  io.emit('queue-update', { processed: batch.length });

  res.json({ processed: batch.length });
});

io.on('connection', (socket) => {
  const data = loadData();
  if (data.length > 0) {
    const last = data[data.length - 1];
    socket.emit('init', { temp: last.temp });
  }
});

setInterval(() => {
  const queue = loadQueue();
  if (queue.length > 0) {
    const batch = queue.splice(0, 100);
    const data = loadData();
    data.push(...batch);
    saveData(data);
    saveQueue(queue);
    for (const item of batch) {
      io.emit('temperature', { temp: item.temp, time: new Date(item.timestamp).toLocaleTimeString() });
    }
  }
}, 5000);

const PORT = 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Collector server running at http://0.0.0.0:${PORT}`);
});
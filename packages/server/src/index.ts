import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { handleConnection } from './ws/handler.js';
import { createSession, listSessions, getSession, deleteSession } from './services/session.js';

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Session routes
app.post('/api/sessions', async (req, res) => {
  const { title } = req.body;
  const result = await createSession(title || 'New Session');
  if (result.success) {
    res.status(201).json(result.data);
  } else {
    res.status(500).json({ error: result.error });
  }
});

app.get('/api/sessions', async (_req, res) => {
  const result = await listSessions();
  if (result.success) {
    res.json(result.data);
  } else {
    res.status(500).json({ error: result.error });
  }
});

app.get('/api/sessions/:id', async (req, res) => {
  const result = await getSession(req.params.id);
  if (result.success) {
    res.json(result.data);
  } else {
    res.status(404).json({ error: result.error });
  }
});

app.delete('/api/sessions/:id', async (req, res) => {
  const result = await deleteSession(req.params.id);
  if (result.success) {
    res.status(204).send();
  } else {
    res.status(500).json({ error: result.error });
  }
});

// WebSocket handling
wss.on('connection', handleConnection);

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
});

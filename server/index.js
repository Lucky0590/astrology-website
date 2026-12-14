import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import app from './app.js';
import { mode } from './store.js';

// Production-style local server: API plus the built React app from dist/.
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API on http://localhost:${port} (data: ${mode()})`));

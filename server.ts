import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const SESSION_TTL_MS = 4 * 60 * 60 * 1000;

interface ClaimedCredential {
  salt: string;
  hash: string;
}

let claimedCredential: ClaimedCredential | null = null;
const activeSessions = new Map<string, number>();

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PANEL_PASSWORD || '').trim();
}

function issueSessionToken(): string {
  const now = Date.now();
  for (const [tok, exp] of activeSessions.entries()) {
    if (exp <= now) activeSessions.delete(tok);
  }
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, now + SESSION_TTL_MS);
  return token;
}

function isValidBearerToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;
  const exp = activeSessions.get(token);
  if (!exp) return false;
  if (exp <= Date.now()) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use('/api', express.json({ limit: '16kb' }));

  app.get('/api/admin/status', (_req, res) => {
    const envPass = getEnvPasscode();
    const configured = envPass.length > 0 || claimedCredential !== null;
    res.json({
      configured,
      mode: configured ? 'verify' : 'claim',
      source: envPass.length > 0 ? 'env' : claimedCredential ? 'claimed' : 'none',
    });
  });

  app.get('/api/admin/session', (req, res) => {
    const valid = isValidBearerToken(req.headers.authorization);
    if (!valid) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const envPass = getEnvPasscode();
    if (envPass.length > 0 || claimedCredential !== null) {
      res.status(409).json({ error: 'A senha do painel administrativo já foi configurada.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'A senha deve ter entre 6 e 128 caracteres.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedCredential = { salt, hash };

    const token = issueSessionToken();
    res.json({ ok: true, token });
  });

  app.post('/api/admin/verify', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password || password.length > 128) {
      res.status(400).json({ error: 'Informe a senha do painel administrativo.' });
      return;
    }

    const envPass = getEnvPasscode();
    if (envPass.length > 0) {
      const a = sha256Buffer(password);
      const b = sha256Buffer(envPass);
      if (!crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Senha administrativa incorreta.' });
        return;
      }
      const token = issueSessionToken();
      res.json({ ok: true, token });
      return;
    }

    if (claimedCredential) {
      const candidate = crypto.scryptSync(password, claimedCredential.salt, 64);
      const stored = Buffer.from(claimedCredential.hash, 'hex');
      if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored)) {
        res.status(401).json({ error: 'Senha administrativa incorreta.' });
        return;
      }
      const token = issueSessionToken();
      res.json({ ok: true, token });
      return;
    }

    res.status(409).json({ error: 'Nenhuma senha configurada ainda. Defina a senha inicial.' });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(import.meta.dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

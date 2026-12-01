import fs from 'node:fs';
import path from 'node:path';
import express, {type NextFunction, type Request, type Response} from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import {config} from './config.ts';
import {saveTripRequest} from './store.ts';
import {parseTripRequest} from './tripRequest.ts';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // La landing usa scripts y estilos en línea y librerías desde jsDelivr.
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://images.higgs.ai', 'https://d8j0ntlcm91z4.cloudfront.net'],
        mediaSrc: ["'self'", 'blob:', 'https://images.higgs.ai', 'https://d8j0ntlcm91z4.cloudfront.net'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);

app.use(express.json({limit: '16kb'}));

// Solo se aceptan envíos desde el propio sitio (evita que otra web los dispare).
function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.get('origin');
  if (origin && !config.allowedOrigins.includes(origin)) {
    res.status(403).json({error: 'forbidden_origin'});
    return;
  }
  next();
}

const formLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  limit: config.rateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {error: 'too_many_requests'},
});

app.get('/api/health', (_req, res) => {
  res.json({status: 'ok'});
});

app.post('/api/solicitudes', requireSameOrigin, formLimiter, async (req, res, next) => {
  try {
    const parsed = parseTripRequest(req.body);
    if (!parsed.ok) {
      res.status(422).json({error: 'validation_error', fields: parsed.errors});
      return;
    }
    const saved = await saveTripRequest(parsed.data);
    // Al cliente solo se le devuelve la referencia, nunca el registro completo.
    res.status(201).json({ref: saved.ref});
  } catch (err) {
    next(err);
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({error: 'not_found'});
});

if (config.serveFrontend) {
  if (!fs.existsSync(config.frontendDist)) {
    throw new Error(`SERVE_FRONTEND=true pero no existe ${config.frontendDist}. Ejecuta "npm run build" primero.`);
  }
  app.use(express.static(config.frontendDist, {index: 'index.html', dotfiles: 'deny'}));
  app.get('*', (_req, res) => res.sendFile(path.join(config.frontendDist, 'index.html')));
}

// Manejador de errores: registra el detalle en el servidor y no lo filtra al cliente.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const status = (err as {status?: number}).status;
  if (status === 400 || status === 413) {
    res.status(status).json({error: status === 413 ? 'payload_too_large' : 'bad_request'});
    return;
  }
  console.error('[api] error no controlado:', err);
  res.status(500).json({error: 'internal_error'});
});

app.listen(config.port, config.host, () => {
  console.log(`[api] escuchando en http://${config.host}:${config.port} (${config.isProduction ? 'producción' : 'desarrollo'})`);
  if (!config.geminiApiKey) console.log('[api] aviso: GEMINI_API_KEY no está definida.');
});

import cluster from 'node:cluster';
import { fileURLToPath } from 'node:url';
import { loadRootEnv } from './load-root-env.mjs';

const env = { ...loadRootEnv(), ...process.env };
if (env.NODE_ENV === 'production') throw new Error('This launcher is for local development only.');
const workers = Number(env.STAY_API_WORKERS ?? 2);
if (!Number.isInteger(workers) || workers < 1 || workers > 8) {
  throw new Error('Set STAY_API_WORKERS to an integer from 1 to 8.');
}

// Windows defaults to OS scheduling. Explicit round robin distributes new
// TCP connections while preserving keep-alive, streaming and raw webhook bodies.
cluster.schedulingPolicy = cluster.SCHED_RR;
cluster.setupPrimary({
  exec: fileURLToPath(new URL('../stayid-backend/dist/main.js', import.meta.url)),
  cwd: fileURLToPath(new URL('../stayid-backend/', import.meta.url)),
});

let stopping = false;
function shutdown(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const worker of Object.values(cluster.workers)) worker?.kill();
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

function launch(slot, failures = 0) {
  if (stopping) return;
  const worker = cluster.fork({ STAY_LOCAL_SLOT: String(slot) });
  const started = Date.now();
  const startup = setTimeout(() => worker.kill(), 60_000);
  worker.once('listening', ({ port }) => {
    clearTimeout(startup);
    console.log(`[balance] slot=${slot} pid=${worker.process.pid} port=${port} cron=${slot === 1}`);
  });
  worker.once('exit', (code, signal) => {
    clearTimeout(startup);
    if (stopping) return;
    const attempts = Date.now() - started > 60_000 ? 1 : failures + 1;
    console.error(`[balance] slot=${slot} exited (${signal ?? code})`);
    if (attempts >= 5) {
      console.error(`[balance] slot=${slot} repeatedly failed. Check the API logs.`);
      if (!Object.keys(cluster.workers).length) shutdown(1);
      return;
    }
    setTimeout(() => launch(slot, attempts), 500 * 2 ** (attempts - 1));
  });
}
for (let slot = 1; slot <= workers; slot++) launch(slot);

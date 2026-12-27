/** Runs the board on your own computer: the same worker, with a file in place of the online database. */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const MIGRATIONS = 'server/migrations';

/** Answers like the online database does. `:memory:` forgets everything at the end. */
export function localDb(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path), files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort();
  for (let i = db.prepare('PRAGMA user_version').get().user_version; i < files.length; i++) db.exec(`BEGIN; ${readFileSync(`${MIGRATIONS}/${files[i]}`, 'utf8')} PRAGMA user_version = ${i + 1}; COMMIT;`);
  const query = (sql, v = []) => ({
    bind: (...more) => query(sql, more),
    first: async () => db.prepare(sql).get(...v) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...v) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...v).changes) } }),
  });
  return { prepare: (sql) => query(sql) };
}

/** Puts `/api/` into `npm run dev` and `npm run preview`. */
export function localBoard(worker, path = '.local/board.sqlite') {
  let env;
  const use = (server) => { server.middlewares.use(async (req, res, next) => {
    if (!req.url.startsWith('/api/')) return next();
    env ??= { DB: localDb(path) }; const parts = []; for await (const p of req) parts.push(p);
    const r = await worker.fetch(new Request(`http://localhost${req.url}`, { method: req.method, headers: req.headers, ...(req.method === 'POST' ? { body: Buffer.concat(parts) } : {}) }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
  }); };
  return { name: 'local-board', configureServer: use, configurePreviewServer: use };
}

/** The door Cloudflare knocks on. Export nothing else here: it refuses to start if this file also exports numbers or text. */
import { answer, type Env } from './board.ts';

export default { fetch: (req: Request, env: Env) => answer(req, env) };

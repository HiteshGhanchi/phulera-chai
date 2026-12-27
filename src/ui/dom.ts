type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown> & { class?: string };
/** Makes an element. Text always goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') e.setAttribute('style', String(v));
    else if (k in e && k !== 'role') (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(...kids.filter((c): c is Node | string => !!c || c === ''));
  return e;
}
export const rupees = (n: number) => `${n < 0 ? '−' : ''}₹${Math.abs(n).toLocaleString('en-IN')}`;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Arrow keys move to the nearest button in that direction, on every screen. */
export function moveFocus(root: HTMLElement, dx: number, dy: number) {
  const all = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), input, select')].filter((b) => b.offsetParent !== null);
  if (!all.length) return;
  const now = document.activeElement as HTMLElement;
  if (!all.includes(now)) return all[0].focus();
  const a = now.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best: HTMLElement | null = null, score = Infinity;
  for (const b of all) {
    if (b === now) continue;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay, along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx);
    if (along < 6) continue;
    if (along + off * 2.2 < score) { score = along + off * 2.2; best = b; }
  }
  best?.focus();
}

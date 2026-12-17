/**
 * Strict Dev Map access gate.
 *
 * Dev Map may ONLY open via the URL fragment `#/dev` (or `#/dev/...`).
 * All other routes and shortcuts (`/dev`, `#/admin`, `?dev=map`, HUD buttons,
 * and keyboard `M`) are intentionally disabled in public builds.
 */
export function shouldOpenDevMapFromHash(hash: string): boolean {
  const normalized = hash.trim().toLowerCase();
  return normalized === '#/dev' || normalized.startsWith('#/dev/');
}

export function shouldOpenDevMapFromLocation(
  loc?: Pick<Location, 'hash'> & Partial<Pick<Location, 'pathname' | 'search'>>,
): boolean {
  if (!loc || typeof loc.hash !== 'string') return false;
  return shouldOpenDevMapFromHash(loc.hash);
}

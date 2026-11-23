/** Tiny pub/sub so UI hooks refresh whenever any record changes. */
type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeToChanges(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitChange(): void {
  listeners.forEach((l) => l());
}

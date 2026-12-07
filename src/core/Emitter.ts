export type Listener = () => void;

/**
 * Minimal observable state container. Subclasses call `setState`; React reads
 * it through `useStore` (useSyncExternalStore), so snapshots are immutable.
 */
export abstract class Store<T> {
  protected state: T;
  private readonly listeners = new Set<Listener>();

  protected constructor(initial: T) {
    this.state = initial;
  }

  readonly getState = (): T => this.state;

  readonly subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  protected setState(patch: Partial<T>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of [...this.listeners]) listener();
  }
}

import type { EntrySource } from "../types.ts";

type StorageListener = [StorageEventListener, EventOptions | undefined];

export type StorageEventType = "write" | "delete" | "rename";

/**
 * Class to manage the event listeners
 * and dispatch events
 */
export default class StorageEvents {
  listeners = new Map<string, Set<StorageListener>>();

  /** Assign a listener to an event */
  addEventListener(type: string, listenerFn: StorageEventListener, options?: EventOptions) {
    const listeners = this.listeners.get(type) || new Set();
    const listener: StorageListener = [listenerFn, options];

    listeners.add(listener);
    this.listeners.set(type, listeners);

    // Remove on abort
    if (options?.signal) {
      options.signal.addEventListener("abort", () => {
        listeners.delete(listener);
      });
    }

    return this;
  }

  /** Dispatch an event */
  async dispatchEvent(event: StorageEvent): Promise<boolean> {
    const { type } = event;
    const listeners = this.listeners.get(type);

    if (listeners) {
      for (const listener of listeners) {
        const [listenerFn, listenerOptions] = listener;

        // Remove the listener if it's a once listener
        if (listenerOptions?.once) {
          listeners.delete(listener);
        }

        if ((await listenerFn(event)) === false) {
          return false;
        }
      }
    }

    return true;
  }
}

/** An event object */
export interface StorageEvent {
  type: StorageEventType;
  source: EntrySource;
}

/** Event listener */
export type StorageEventListener = (event: StorageEvent) => unknown;

/** The available options for events */
export interface EventOptions {
  /**
   * To indicate that the listener should be invoked at most once
   * after being added
   */
  once?: boolean;

  /**
   * The listener will be removed
   * when the given AbortSignal object's abort() method is called
   */
  signal?: AbortSignal;
}

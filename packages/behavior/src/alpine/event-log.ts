/**
 * The `apuiEventLog` Alpine component (#180, D-079): attaches EventLog's
 * controller to its server-rendered shell. The list is `wire:ignore`: the
 * controller owns its rows, so a morph never moves them under the reader.
 *
 *   <div class="apui-event-log" id="live-events" data-scope="event-log" data-part="root"
 *     x-data="apuiEventLog({ entries: @js($events), locale: 'en-US' })" x-modelable="paused" wire:model="paused">
 *     …toolbar, newTrigger, <ol data-part="list" wire:ignore></ol>, empty…
 *   </div>
 *
 * Feed it from Livewire with `$this->dispatch('event-log-push', entries: $events, id: 'live-events')`,
 * or call `push()` on its data. `paused` mirrors the user's pause (the Pause
 * button), so `x-modelable` can bind it; `paused-change` bubbles too.
 */
import {
  attachEventLog,
  type EventLogController,
  type EventLogControllerOptions,
} from '../widgets/event-log';
import type { EventLogEntry } from '../data/event-log';

/** The Alpine data for an EventLog root. */
export function eventLogComponent(options: EventLogControllerOptions = {}) {
  let controller: EventLogController | null = null;
  let unsubscribe: (() => void) | null = null;
  return {
    /** The user's pause (the Pause button), for `x-modelable`. */
    paused: options.paused ?? false,
    init(this: {
      $el: HTMLElement;
      paused: boolean;
      $watch: (name: string, callback: (value: unknown) => void) => void;
    }) {
      controller = attachEventLog(this.$el, { ...options, paused: this.paused });
      unsubscribe = controller.store.subscribe((state) => {
        const byUser = state.pausedBy.includes('user');
        if (this.paused !== byUser) this.paused = byUser;
      });
      this.$watch('paused', (value) => controller?.setPaused(Boolean(value)));
    },
    destroy() {
      unsubscribe?.();
      controller?.destroy();
      controller = unsubscribe = null;
    },
    /** Queues events; ids already taken in are skipped. */
    push(entries: EventLogEntry | EventLogEntry[]) {
      controller?.push(entries);
    },
    /** Lets every waiting row in now. */
    showNew() {
      controller?.showNew();
    },
  };
}

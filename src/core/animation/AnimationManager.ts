import type { RootState } from '@react-three/fiber';

export type AnimationCallback = (state: RootState, delta: number) => void;

type Entry = {
  id: string;
  cb: AnimationCallback;
};

class AnimationManager {
  private entries = new Map<string, Entry>();
  private counter = 0;

  register(cb: AnimationCallback, id?: string) {
    const effectiveId = id ?? `anim#${this.counter++}`;

    this.entries.set(effectiveId, { id: effectiveId, cb });

    return () => {
      this.entries.delete(effectiveId);
    };
  }

  run(state: RootState, delta: number) {
    for (const { cb } of this.entries.values()) {
      cb(state, delta);
    }
  }

  clear() {
    this.entries.clear();
  }
}

export const animationManager = new AnimationManager();

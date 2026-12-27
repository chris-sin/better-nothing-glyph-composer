export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  /** Counts down from 1; gone at 0. */
  life: number;
  /** Fixed position in the pool, to tell particles apart. */
  slot: number;
  /** Number that gives each particle its own random values. */
  seed: number;
}

interface Movement {
  /** Life lost per frame. */
  ageing: number;
  gravity?: number;
  /** Share of the speed that is kept per frame. */
  drag?: number;
}

/** Sparks, stars and bubbles: up to `capacity` moving points, where new ones replace the oldest. */
export class Particles {
  private slots: (Particle | undefined)[];
  private next = 0;

  constructor(readonly capacity: number) {
    this.slots = Array(capacity).fill(undefined);
  }

  get alive(): Particle[] {
    return this.slots.filter(
      (particle) => particle !== undefined && particle.life > 0
    ) as Particle[];
  }

  add(particle: Partial<Omit<Particle, 'slot' | 'life'>> & { x: number; y: number }): void {
    const order = this.slots.map((_, i) => (this.next + i) % this.capacity);
    const slot = order.find((i) => !((this.slots[i]?.life ?? 0) > 0)) ?? this.next;
    this.slots[slot] = { vx: 0, vy: 0, size: 1, seed: 0, ...particle, life: 1, slot };
    this.next = (slot + 1) % this.capacity;
  }

  /** Moves every particle by one frame. */
  step({ ageing, gravity = 0, drag = 1 }: Movement): void {
    for (const particle of this.alive) {
      particle.vx *= drag;
      particle.vy = (particle.vy + gravity) * drag;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life -= ageing;
    }
  }
}

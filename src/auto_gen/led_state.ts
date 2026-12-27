import { kMaxBrightness } from '@/lib/consts';

export const toBrightness = (value: number) =>
  Math.min(Math.max(Math.floor(value), 0), kMaxBrightness);

/** LEDs that hold their brightness for a while after being lit, then fade out. */
export class LedState {
  private brightness: number[];
  private holdFrames: number[];
  private holdDuration: number;
  private decay: number;

  constructor(ledCount: number, holdDuration: number, decay: number) {
    this.brightness = new Array(ledCount).fill(0);
    this.holdFrames = new Array(ledCount).fill(0);
    this.holdDuration = holdDuration;
    this.decay = decay;
  }

  isHeld(led: number) {
    return this.holdFrames[led] > 0;
  }

  light(led: number, brightness: number) {
    this.brightness[led] = brightness;
    this.holdFrames[led] = this.holdDuration;
  }

  /** Moves on by one frame and returns the brightness of every LED in it. */
  nextFrame(): number[] {
    return this.brightness.map((value, led) => {
      if (this.isHeld(led)) this.holdFrames[led]--;
      else this.brightness[led] = value * this.decay;
      return toBrightness(this.brightness[led]);
    });
  }
}

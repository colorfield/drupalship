/** A value that reaches its target without a jolt, even when the target moves. */
export class Spring {
  private speed = 0

  constructor(
    public value: number,
    /** Seconds to get most of the way. */
    private time: number,
    public target = value,
  ) {}

  snap(value = this.target) {
    this.value = this.target = value
    this.speed = 0
  }

  update(dt: number, time = this.time): number {
    if (dt > 0.5) {
      this.snap()
      return this.value
    }
    const omega = 2 / time
    const x = omega * dt
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
    const change = this.value - this.target
    const push = (this.speed + omega * change) * dt
    this.speed = (this.speed - omega * push) * decay
    this.value = this.target + (change + push) * decay
    return this.value
  }
}

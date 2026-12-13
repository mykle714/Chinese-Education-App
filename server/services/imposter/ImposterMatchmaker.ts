import type { IImposterQueueUsageDAL } from '../../dal/interfaces/IImposterQueueUsageDAL.js';
import { foldArrivals, formRooms, hourOfWeek, type FormedRoom, type QueueUnit } from './matchmaking.js';

/**
 * ImposterMatchmaker — the queue for ONE language, plus its time-of-week usage history
 * (docs/IMPOSTER_GAME.md § 3, § 3a).
 *
 * LAYER: service internals. Holds the queued units in memory and calls the pure `formRooms`
 * on every tick. Usage history: joins are counted in memory per UTC hour; when the hour changes
 * the finished hour is folded (EWMA) into its slot and written through the DAL. The slots are
 * read once, lazily. A DAL failure is logged and never blocks matchmaking (the rate then reads 0,
 * which only makes the gap widen early).
 *
 * Referenced by: server/services/imposter/ImposterService.ts. Docs: docs/IMPOSTER_GAME.md § 3.
 */
export class ImposterMatchmaker {
  private readonly units = new Map<string, QueueUnit>();
  /** hourOfWeek → smoothed arrivals per minute; null until loaded. */
  private rates: Map<number, number> | null = null;
  private loading: Promise<void> | null = null;
  /** The hour slot being counted, as an epoch-hour (so a week wrap still counts as a change). */
  private countingEpochHour: number | null = null;
  private joinsThisHour = 0;

  constructor(
    readonly language: string,
    private readonly usageDAL: IImposterQueueUsageDAL,
    private readonly botFillMs: number,
  ) {}

  /** Load the slots once. Safe to call repeatedly. */
  load(): Promise<void> {
    if (this.rates) return Promise.resolve();
    if (!this.loading) {
      this.loading = this.usageDAL
        .listForLanguage(this.language)
        .then((rows) => {
          this.rates = new Map(rows.map((r) => [r.hourOfWeek, Number(r.arrivalsPerMinute) || 0]));
        })
        .catch((err) => {
          console.error('[imposter] usage history load failed:', err instanceof Error ? err.message : err);
          this.rates = new Map();
        });
    }
    return this.loading;
  }

  /** Add a unit. `arrival` = a player joined the queue (counted); false for a Play-again group. */
  add(unit: QueueUnit, arrival: boolean, now: number): void {
    this.units.set(unit.unitId, unit);
    if (arrival) {
      this.rollHour(now);
      this.joinsThisHour += unit.playerIds.length;
    }
  }

  remove(unitId: string): void {
    this.units.delete(unitId);
  }

  /** Take one player out of whatever unit holds them; an emptied unit goes. */
  removePlayer(playerId: string): void {
    for (const unit of this.units.values()) {
      const i = unit.playerIds.indexOf(playerId);
      if (i < 0) continue;
      unit.playerIds.splice(i, 1);
      unit.levels.splice(i, 1);
      if (unit.playerIds.length === 0) this.units.delete(unit.unitId);
      return;
    }
  }

  unitOf(playerId: string): QueueUnit | undefined {
    for (const unit of this.units.values()) if (unit.playerIds.includes(playerId)) return unit;
    return undefined;
  }

  /** Players waiting right now. */
  waitingCount(): number {
    let n = 0;
    for (const unit of this.units.values()) n += unit.playerIds.length;
    return n;
  }

  botFillAt(unit: QueueUnit): number {
    return unit.joinedAt + this.botFillMs;
  }

  /** Form every room that can form now; their units leave the queue. */
  tick(now: number): FormedRoom[] {
    this.rollHour(now);
    if (this.units.size === 0) return [];
    const rate = this.rates?.get(hourOfWeek(now)) ?? 0;
    const formed = formRooms([...this.units.values()], now, rate, this.botFillMs);
    for (const room of formed) for (const u of room.units) this.units.delete(u.unitId);
    return formed;
  }

  /** When the UTC hour changes, fold the finished hour's joins into its slot and persist it. */
  private rollHour(now: number): void {
    const epochHour = Math.floor(now / 3_600_000);
    if (this.countingEpochHour === null) {
      this.countingEpochHour = epochHour;
      return;
    }
    if (epochHour === this.countingEpochHour || !this.rates) return;
    const slot = hourOfWeek(this.countingEpochHour * 3_600_000);
    const next = foldArrivals(this.rates.get(slot), this.joinsThisHour);
    this.rates.set(slot, next);
    this.countingEpochHour = epochHour;
    this.joinsThisHour = 0;
    void this.usageDAL
      .upsert({ language: this.language, hourOfWeek: slot, arrivalsPerMinute: next })
      .catch((err) => console.error('[imposter] usage history write failed:', err instanceof Error ? err.message : err));
  }
}

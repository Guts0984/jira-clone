import { AggregateRoot } from '../../../platform/domain/aggregate-root.js';

export type SessionEndReason = 'LOGGED_OUT' | 'ROTATED' | 'REUSE_DETECTED';

type RefreshSessionProps = {
  id: string;
  userId: string;
  refreshHash: string;
  expiresAt: Date;
  endedAt: Date | null;
  endReason: SessionEndReason | null;
  replacedById: string | null;
};

export class RefreshSession extends AggregateRoot {
  readonly userId: string;
  readonly refreshHash: string;
  readonly expiresAt: Date;
  private props: Pick<RefreshSessionProps, 'endedAt' | 'endReason' | 'replacedById'>;

  private constructor(props: RefreshSessionProps, version: number) {
    super(props.id, version);
    this.userId = props.userId;
    this.refreshHash = props.refreshHash;
    this.expiresAt = props.expiresAt;
    this.props = {
      endedAt: props.endedAt,
      endReason: props.endReason,
      replacedById: props.replacedById,
    };
  }

  static start(props: {
    id: string;
    userId: string;
    refreshHash: string;
    expiresAt: Date;
  }): RefreshSession {
    return new RefreshSession({ ...props, endedAt: null, endReason: null, replacedById: null }, 1);
  }

  static restore(props: RefreshSessionProps, version: number): RefreshSession {
    return new RefreshSession(props, version);
  }

  get endedAt(): Date | null {
    return this.props.endedAt;
  }

  get endReason(): SessionEndReason | null {
    return this.props.endReason;
  }

  get replacedById(): string | null {
    return this.props.replacedById;
  }

  isActive(now: Date): boolean {
    return this.props.endedAt === null && now < this.expiresAt;
  }

  /** An already rotated session presented again means its refresh secret was stolen or replayed (#47). */
  isReused(): boolean {
    return this.props.endReason === 'ROTATED';
  }

  rotate(replacedById: string, now: Date): void {
    this.end('ROTATED', now);
    this.props.replacedById = replacedById;
  }

  end(reason: SessionEndReason, now: Date): void {
    if (this.props.endedAt !== null) {
      return;
    }
    this.props.endedAt = now;
    this.props.endReason = reason;
  }
}

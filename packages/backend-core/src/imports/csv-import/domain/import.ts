import { AggregateRoot } from '../../../platform/domain/aggregate-root.js';
import { ImportBatchProcessed, ImportCompleted, ImportFailed, ImportRequested } from './events.js';

export const IMPORT_STATUSES = [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'COMPLETED_WITH_ERRORS',
  'FAILED',
] as const;
export type ImportStatus = (typeof IMPORT_STATUSES)[number];

export const FINAL_IMPORT_STATUSES: readonly ImportStatus[] = [
  'COMPLETED',
  'COMPLETED_WITH_ERRORS',
  'FAILED',
];

type ImportState = {
  id: string;
  projectId: string;
  requesterId: string;
  status: ImportStatus;
  fileName: string;
  storageKey: string;
  totalRows: number;
  succeeded: number;
  failed: number;
  nextRowNumber: number;
  failureReason: string | null;
  startedAt: Date | null;
  finishedAt: Date | null;
};

export class Import extends AggregateRoot {
  private constructor(
    private readonly state: ImportState,
    version: number,
  ) {
    super(state.id, version);
  }

  static request(props: {
    id: string;
    projectId: string;
    requesterId: string;
    fileName: string;
    storageKey: string;
    totalRows: number;
    now: Date;
  }): Import {
    const created = new Import(
      {
        id: props.id,
        projectId: props.projectId,
        requesterId: props.requesterId,
        status: 'PENDING',
        fileName: props.fileName,
        storageKey: props.storageKey,
        totalRows: props.totalRows,
        succeeded: 0,
        failed: 0,
        nextRowNumber: 1,
        failureReason: null,
        startedAt: null,
        finishedAt: null,
      },
      1,
    );
    created.recordEvent(
      new ImportRequested(created.ids, props.requesterId, props.now, {
        totalRows: props.totalRows,
      }),
    );
    return created;
  }

  static restore(state: ImportState, version: number): Import {
    return new Import(state, version);
  }

  get projectId(): string {
    return this.state.projectId;
  }
  get requesterId(): string {
    return this.state.requesterId;
  }
  get status(): ImportStatus {
    return this.state.status;
  }
  get fileName(): string {
    return this.state.fileName;
  }
  get storageKey(): string {
    return this.state.storageKey;
  }
  get totalRows(): number {
    return this.state.totalRows;
  }
  get processed(): number {
    return this.state.succeeded + this.state.failed;
  }
  get succeeded(): number {
    return this.state.succeeded;
  }
  get failed(): number {
    return this.state.failed;
  }
  get nextRowNumber(): number {
    return this.state.nextRowNumber;
  }
  get failureReason(): string | null {
    return this.state.failureReason;
  }
  get startedAt(): Date | null {
    return this.state.startedAt;
  }
  get finishedAt(): Date | null {
    return this.state.finishedAt;
  }
  get isFinished(): boolean {
    return FINAL_IMPORT_STATUSES.includes(this.state.status);
  }

  start(now: Date): void {
    if (this.state.status !== 'PENDING') {
      return;
    }
    this.state.status = 'PROCESSING';
    this.state.startedAt = now;
  }

  recordBatch(
    batch: { succeeded: number; failed: number; nextRowNumber: number },
    now: Date,
  ): void {
    this.state.succeeded += batch.succeeded;
    this.state.failed += batch.failed;
    this.state.nextRowNumber = batch.nextRowNumber;
    this.recordEvent(
      new ImportBatchProcessed(this.ids, this.state.requesterId, now, {
        succeeded: batch.succeeded,
        failed: batch.failed,
      }),
    );
  }

  complete(now: Date): void {
    this.state.status = this.state.failed === 0 ? 'COMPLETED' : 'COMPLETED_WITH_ERRORS';
    this.state.finishedAt = now;
    this.recordEvent(
      new ImportCompleted(this.ids, this.state.requesterId, now, {
        succeeded: this.state.succeeded,
        failed: this.state.failed,
      }),
    );
  }

  fail(reason: string, now: Date): void {
    this.state.status = 'FAILED';
    this.state.failureReason = reason;
    this.state.finishedAt = now;
    this.recordEvent(new ImportFailed(this.ids, this.state.requesterId, now, { reason }));
  }

  private get ids(): { importId: string; projectId: string } {
    return { importId: this.id, projectId: this.state.projectId };
  }
}

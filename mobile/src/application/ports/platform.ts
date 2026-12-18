export interface Clock {
  now(): Date;
  timeZone(): string;
}

export interface IdGenerator {
  create(): string;
}

export type PilotEventExport = {
  eventCount: number;
  schemaVersion: number;
  uri: string;
};

export interface EventExporter {
  exportQueuedEvents(): Promise<PilotEventExport>;
}

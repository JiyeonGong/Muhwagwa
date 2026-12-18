// 테스트에서만 쓰는 Node 내장 SQLite의 최소 타입 (@types/node 없이)
declare module 'node:sqlite' {
  type Value = string | number | null;
  class StatementSync {
    run(...params: Value[]): { lastInsertRowid: number | bigint; changes: number | bigint };
    get(...params: Value[]): unknown;
    all(...params: Value[]): unknown[];
  }
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
  }
}

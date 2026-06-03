import Dexie, { type Table } from 'dexie';
import { type User, type Task } from './types';

class BhavinDatabase extends Dexie {
  users!: Table<User, string>;
  tasks!: Table<Task, number>;

  constructor() {
    super('BhavinFinalDB_v3');
    this.version(1).stores({
      users: 'id',
      tasks: '++autoId, staff_id, status, timestamp'
    });
  }
}

export const db = new BhavinDatabase();

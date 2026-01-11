import Dexie from 'dexie';

export const db = new Dexie('InvoiceAppDB');

db.version(1).stores({
  drafts: 'id, timestamp',
  images: '++id, filename, timestamp'
});

export default db;

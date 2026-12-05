import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { todayISO } from './format';
import { getActiveScope } from './auth';

export type Customer = { id: string; server_id: string | null; name: string; alias: string | null; phone: string | null; area: string | null; balance_minor: number; sync_status: string };
export type LedgerEntry = { id: string; server_id: string | null; operation_id: string; customer_id: string; customer_name?: string; entry_type: 'DUE'|'PAYMENT'|'ADJUST'; amount_minor: number; effect_minor: number; business_date: string; note: string | null; source: string; sync_status: string; created_at: string };
export type Dashboard = { total_due_minor: number; customer_count: number; today_due_minor: number; today_payment_minor: number; pending_count: number };
export type NotificationType = 'CUSTOMER_ADDED' | 'DUE_ADDED' | 'PAYMENT_RECEIVED';
export type AppNotification = {
  id: string;
  type: NotificationType;
  customer_id: string | null;
  customer_name: string;
  amount_minor: number | null;
  created_at: string;
  is_read: number;
};
const dbPromises = new Map<string, Promise<SQLite.SQLiteDatabase>>();
const uid = () => Crypto.randomUUID();

async function insertNotification(
  db: SQLite.SQLiteDatabase,
  input: {
    type: NotificationType;
    customer_id: string | null;
    customer_name: string;
    amount_minor?: number | null;
    created_at?: string;
  }
) {
  await db.runAsync(
    'INSERT INTO notifications (id,type,customer_id,customer_name,amount_minor,created_at,is_read) VALUES (?,?,?,?,?,?,0)',
    uid(),
    input.type,
    input.customer_id,
    input.customer_name,
    input.amount_minor ?? null,
    input.created_at ?? new Date().toISOString()
  );
}

async function seed(db: SQLite.SQLiteDatabase) {
  const count = await db.getFirstAsync<{n:number}>('SELECT COUNT(*) as n FROM customers');

  // Existing demo databases from earlier versions receive a small notification
  // history once, without reseeding or changing their customer/ledger records.
  if ((count?.n ?? 0) > 0) {
    const notificationCount = await db.getFirstAsync<{n:number}>(
      'SELECT COUNT(*) as n FROM notifications'
    );
    if ((notificationCount?.n ?? 0) === 0) {
      const recentEntries = await db.getAllAsync<{
        entry_type: string;
        customer_id: string;
        customer_name: string;
        amount_minor: number;
        created_at: string;
        effect_minor: number;
      }>(
        `SELECT l.entry_type,l.customer_id,c.name AS customer_name,l.amount_minor,l.created_at,l.effect_minor
         FROM ledger_entries l JOIN customers c ON c.id=l.customer_id
         ORDER BY l.created_at DESC LIMIT 3`
      );
      for (const entry of recentEntries) {
        const type: NotificationType =
          entry.entry_type === 'PAYMENT' || (entry.entry_type === 'ADJUST' && entry.effect_minor < 0)
            ? 'PAYMENT_RECEIVED'
            : 'DUE_ADDED';
        await insertNotification(db, {
          type,
          customer_id: entry.customer_id,
          customer_name: entry.customer_name,
          amount_minor: entry.amount_minor,
          created_at: entry.created_at,
        });
      }
      const latestCustomer = await db.getFirstAsync<{
        id: string;
        name: string;
        created_at: string;
      }>('SELECT id,name,created_at FROM customers ORDER BY created_at DESC LIMIT 1');
      if (latestCustomer) {
        await insertNotification(db, {
          type: 'CUSTOMER_ADDED',
          customer_id: latestCustomer.id,
          customer_name: latestCustomer.name,
          created_at: latestCustomer.created_at,
        });
      }
    }
    return;
  }

  const demo = [
    {id:uid(),name:'সামি',alias:'বাজার',phone:'01712000001',area:'বাজার রোড'},
    {id:uid(),name:'রহিম',alias:'মোড়ের দোকান',phone:'01712000002',area:'মোড়'},
    {id:uid(),name:'রিমা',alias:'স্কুল',phone:'01712000003',area:'স্কুলের পাশে'},
    {id:uid(),name:'কাশেম ভাই',alias:'মসজিদ গলি',phone:'01712000004',area:'উত্তরপাড়া'},
  ];
  for (const c of demo) await db.runAsync('INSERT INTO customers (id, name, alias, phone, area, sync_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', c.id,c.name,c.alias,c.phone,c.area,'LOCAL',new Date().toISOString());
  const now = todayISO();
  const entries = [
    {customer_id:demo[0].id,type:'DUE',amount:500000,effect:500000,note:'আগের বাকি'},
    {customer_id:demo[0].id,type:'PAYMENT',amount:100000,effect:-100000,note:'নগদ জমা'},
    {customer_id:demo[1].id,type:'DUE',amount:125000,effect:125000,note:'দোকানের বাকি'},
    {customer_id:demo[2].id,type:'DUE',amount:85000,effect:85000,note:'খাতা বাকি'},
    {customer_id:demo[3].id,type:'DUE',amount:300000,effect:300000,note:'আগের হিসাব'},
  ];
  for (const e of entries) await db.runAsync('INSERT INTO ledger_entries (id, operation_id, customer_id, entry_type, amount_minor, effect_minor, business_date, note, source, sync_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', uid(),uid(),e.customer_id,e.type,e.amount,e.effect,now,e.note,'MANUAL','LOCAL',new Date().toISOString());

  const createdAt = new Date().toISOString();
  await insertNotification(db, {
    type: 'CUSTOMER_ADDED',
    customer_id: demo[3].id,
    customer_name: demo[3].name,
    created_at: createdAt,
  });
  await insertNotification(db, {
    type: 'DUE_ADDED',
    customer_id: demo[1].id,
    customer_name: demo[1].name,
    amount_minor: 125000,
    created_at: createdAt,
  });
  await insertNotification(db, {
    type: 'PAYMENT_RECEIVED',
    customer_id: demo[0].id,
    customer_name: demo[0].name,
    amount_minor: 100000,
    created_at: createdAt,
  });
}

async function openScopedDatabase(scope: string) {
  const safeScope = scope.replace(/[^a-zA-Z0-9_-]/g, '_');
  const databaseName =
    scope === 'legacy'
      ? 'bakikhata_local.db'
      : `bakikhata_${safeScope}.db`;

  const db = await SQLite.openDatabaseAsync(databaseName);
  await db.execAsync(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY, server_id TEXT, name TEXT NOT NULL, alias TEXT, phone TEXT, area TEXT, notes TEXT,
      is_archived INTEGER NOT NULL DEFAULT 0, sync_status TEXT NOT NULL DEFAULT 'LOCAL', created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ledger_entries (
      id TEXT PRIMARY KEY, server_id TEXT, operation_id TEXT NOT NULL UNIQUE, customer_id TEXT NOT NULL,
      entry_type TEXT NOT NULL, amount_minor INTEGER NOT NULL, effect_minor INTEGER NOT NULL,
      business_date TEXT NOT NULL, note TEXT, source TEXT NOT NULL DEFAULT 'MANUAL',
      sync_status TEXT NOT NULL DEFAULT 'LOCAL', sync_error TEXT, created_at TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
    CREATE TABLE IF NOT EXISTS sync_outbox (
      operation_id TEXT PRIMARY KEY, operation_type TEXT NOT NULL, payload_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING', attempts INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      amount_minor INTEGER,
      created_at TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS ix_ledger_customer_date ON ledger_entries(customer_id, business_date);
    CREATE INDEX IF NOT EXISTS ix_outbox_status ON sync_outbox(status, created_at);
    CREATE INDEX IF NOT EXISTS ix_notifications_created ON notifications(created_at DESC);
    CREATE INDEX IF NOT EXISTS ix_notifications_unread ON notifications(is_read, created_at DESC);`);
  return db;
}

export async function getDb() {
  const scope = await getActiveScope();
  let promise = dbPromises.get(scope);

  if (!promise) {
    promise = openScopedDatabase(scope);
    dbPromises.set(scope, promise);
    promise.catch(() => {
      if (dbPromises.get(scope) === promise) {
        dbPromises.delete(scope);
      }
    });
  }

  return promise;
}

export async function seedDemoData() {
  if ((await getActiveScope()) !== 'demo') {
    throw new Error('Demo sample data can only be written to the demo database.');
  }
  const db = await getDb();
  await seed(db);
}

export async function listCustomers(search = ''): Promise<Customer[]> {
  const db = await getDb(); const term = `%${search.trim()}%`;
  return db.getAllAsync<Customer>(`SELECT c.id,c.server_id,c.name,c.alias,c.phone,c.area,c.sync_status,COALESCE(SUM(l.effect_minor),0) AS balance_minor
    FROM customers c LEFT JOIN ledger_entries l ON l.customer_id=c.id
    WHERE c.is_archived=0 AND (c.name LIKE ? OR COALESCE(c.alias,'') LIKE ? OR COALESCE(c.phone,'') LIKE ? OR COALESCE(c.area,'') LIKE ?)
    GROUP BY c.id ORDER BY c.name COLLATE NOCASE`, term,term,term,term);
}
export async function getCustomer(id: string): Promise<Customer | null> {
  const db = await getDb();
  return (await db.getFirstAsync<Customer>(`SELECT c.id,c.server_id,c.name,c.alias,c.phone,c.area,c.sync_status,COALESCE(SUM(l.effect_minor),0) AS balance_minor FROM customers c LEFT JOIN ledger_entries l ON l.customer_id=c.id WHERE c.id=? GROUP BY c.id`, id)) ?? null;
}
export async function addCustomerLocal(input: {name:string; alias?:string; phone?:string; area?:string}) {
  const name = input.name.trim();
  if (!name) throw new Error('গ্রাহকের নাম লিখুন');
  const db = await getDb(); const id = uid(); const created_at = new Date().toISOString(); const demo = (await getActiveScope()) === 'demo';
  const payload = {client_id:id, name, alias:input.alias?.trim() || null, phone:input.phone?.trim() || null, area:input.area?.trim() || null};
  await db.withTransactionAsync(async () => {
    await db.runAsync('INSERT INTO customers (id,name,alias,phone,area,sync_status,created_at) VALUES (?,?,?,?,?,?,?)', id,payload.name,payload.alias,payload.phone,payload.area,demo?'LOCAL':'PENDING',created_at);
    await insertNotification(db, {
      type: 'CUSTOMER_ADDED',
      customer_id: id,
      customer_name: payload.name,
      created_at,
    });
    if (!demo) await db.runAsync('INSERT INTO sync_outbox (operation_id,operation_type,payload_json,status,created_at) VALUES (?,?,?,?,?)', uid(),'CUSTOMER_CREATE',JSON.stringify(payload),'PENDING',created_at);
  });
  return id;
}
export async function addLedgerLocal(input: {customer_id:string; entry_type:'DUE'|'PAYMENT'; amount_minor:number; note?:string; source?:string}) {
  if (!Number.isSafeInteger(input.amount_minor) || input.amount_minor <= 0) {
    throw new Error('সঠিক টাকার পরিমাণ লিখুন');
  }
  const db = await getDb(); const id = uid(); const operation_id = uid(); const created_at = new Date().toISOString(); const demo = (await getActiveScope()) === 'demo';
  const customer = await getCustomer(input.customer_id);
  if (!customer) throw new Error('গ্রাহক পাওয়া যায়নি');
  const effect_minor = input.entry_type === 'DUE' ? input.amount_minor : -input.amount_minor;
  const business_date = todayISO();
  const payload = {customer_client_id:input.customer_id, entry_type:input.entry_type, amount_minor:input.amount_minor, business_date, note:input.note || null, source:input.source || 'MANUAL'};
  await db.withTransactionAsync(async () => {
    await db.runAsync('INSERT INTO ledger_entries (id,operation_id,customer_id,entry_type,amount_minor,effect_minor,business_date,note,source,sync_status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)', id,operation_id,input.customer_id,input.entry_type,input.amount_minor,effect_minor,business_date,input.note || null,input.source || 'MANUAL',demo?'LOCAL':'PENDING',created_at);
    await insertNotification(db, {
      type: input.entry_type === 'DUE' ? 'DUE_ADDED' : 'PAYMENT_RECEIVED',
      customer_id: customer.id,
      customer_name: customer.name,
      amount_minor: input.amount_minor,
      created_at,
    });
    if (!demo) await db.runAsync('INSERT INTO sync_outbox (operation_id,operation_type,payload_json,status,created_at) VALUES (?,?,?,?,?)', operation_id,'LEDGER_CREATE',JSON.stringify(payload),'PENDING',created_at);
  });
  return id;
}
export async function listEntries(limit = 100): Promise<LedgerEntry[]> {
  const db = await getDb();
  return db.getAllAsync<LedgerEntry>(`SELECT l.*, c.name AS customer_name FROM ledger_entries l JOIN customers c ON c.id=l.customer_id ORDER BY l.business_date DESC,l.created_at DESC LIMIT ?`, limit);
}
export async function customerEntries(customerId: string): Promise<LedgerEntry[]> {
  const db = await getDb();
  return db.getAllAsync<LedgerEntry>('SELECT * FROM ledger_entries WHERE customer_id=? ORDER BY business_date DESC,created_at DESC', customerId);
}
export async function dashboardSummary(): Promise<Dashboard> {
  const db = await getDb();
  const row = await db.getFirstAsync<{total_due_minor:number; customer_count:number; today_due_minor:number; today_payment_minor:number}>(`SELECT COALESCE((SELECT SUM(effect_minor) FROM ledger_entries),0) AS total_due_minor,
    (SELECT COUNT(*) FROM customers WHERE is_archived=0) AS customer_count,
    COALESCE((SELECT SUM(amount_minor) FROM ledger_entries WHERE entry_type='DUE' AND business_date=?),0) AS today_due_minor,
    COALESCE((SELECT SUM(amount_minor) FROM ledger_entries WHERE entry_type='PAYMENT' AND business_date=?),0) AS today_payment_minor`, todayISO(),todayISO());
  const pending = await getPendingCount();
  return {...(row || {total_due_minor:0,customer_count:0,today_due_minor:0,today_payment_minor:0}), pending_count:pending};
}
export async function listNotifications(limit = 100): Promise<AppNotification[]> {
  const db = await getDb();
  return db.getAllAsync<AppNotification>(
    `SELECT id,type,customer_id,customer_name,amount_minor,created_at,is_read
     FROM notifications ORDER BY created_at DESC, rowid DESC LIMIT ?`,
    limit
  );
}

export async function getUnreadNotificationCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{count:number}>(
    'SELECT COUNT(*) AS count FROM notifications WHERE is_read=0'
  );
  return row?.count ?? 0;
}

export async function markNotificationRead(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE notifications SET is_read=1 WHERE id=?', id);
}

export async function markAllNotificationsRead(): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE notifications SET is_read=1 WHERE is_read=0');
}

export async function getPendingOperations() {
  const db = await getDb();
  return db.getAllAsync<{operation_id:string;operation_type:string;payload_json:string}>(`SELECT operation_id,operation_type,payload_json FROM sync_outbox WHERE status='PENDING' ORDER BY created_at ASC, rowid ASC LIMIT 200`);
}
export async function getPendingCount() {
  const db = await getDb(); const row = await db.getFirstAsync<{n:number}>(`SELECT COUNT(*) as n FROM sync_outbox WHERE status='PENDING'`); return row?.n ?? 0;
}
export async function markOperationSynced(operationId: string, result: {entity_type?:string;entity_id?:string;client_id?:string}) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(`UPDATE sync_outbox SET status='APPLIED', attempts=attempts+1 WHERE operation_id=?`, operationId);
    if (result.entity_type === 'CUSTOMER' && result.client_id && result.entity_id) await db.runAsync(`UPDATE customers SET server_id=?,sync_status='SYNCED' WHERE id=?`, result.entity_id,result.client_id);
    if (result.entity_type === 'LEDGER_ENTRY' && result.entity_id) await db.runAsync(`UPDATE ledger_entries SET server_id=?,sync_status='SYNCED',sync_error=NULL WHERE operation_id=?`, result.entity_id,operationId);
  });
}
export async function markOperationRetry(operationId: string, message: string) {
  const db = await getDb();
  await db.runAsync('UPDATE sync_outbox SET attempts=attempts+1 WHERE operation_id=?', operationId);
  await db.runAsync('UPDATE ledger_entries SET sync_error=? WHERE operation_id=?', message, operationId);
}

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AppSettings,
  ArchivedCycle,
  FixedEnvelope,
  QuarantineItem,
  SavingsJar,
  Transaction,
  WalletomyDataset,
} from '../types/walletomy';

interface WalletomyDBSchema extends DBSchema {
  settings: {
    key: string;
    value: AppSettings;
  };
  transactions: {
    key: string;
    value: Transaction;
    indexes: {
      'by-date': string;
      'by-cycle': string;
    };
  };
  envelopes: {
    key: string;
    value: FixedEnvelope;
  };
  jars: {
    key: string;
    value: SavingsJar;
  };
  quarantine: {
    key: string;
    value: QuarantineItem;
  };
  cycles: {
    key: string;
    value: ArchivedCycle;
  };
}

const DB_NAME = 'walletomy-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<WalletomyDBSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<WalletomyDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<WalletomyDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('transactions')) {
          const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
          txStore.createIndex('by-date', 'dateKey');
          txStore.createIndex('by-cycle', 'cycleId');
        }
        if (!db.objectStoreNames.contains('envelopes')) {
          db.createObjectStore('envelopes', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('jars')) {
          db.createObjectStore('jars', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('quarantine')) {
          db.createObjectStore('quarantine', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('cycles')) {
          db.createObjectStore('cycles', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAllData(): Promise<WalletomyDataset | null> {
  const db = await getDb();
  const settings = await db.get('settings', 'main');
  if (!settings) {
    return null;
  }
  const [transactions, envelopes, jars, quarantine, cycles] = await Promise.all([
    db.getAll('transactions'),
    db.getAll('envelopes'),
    db.getAll('jars'),
    db.getAll('quarantine'),
    db.getAll('cycles'),
  ]);
  return {
    settings,
    transactions: transactions.sort((a, b) => b.timestamp - a.timestamp),
    envelopes: envelopes.sort((a, b) => a.createdAt - b.createdAt),
    jars: jars.sort((a, b) => a.createdAt - b.createdAt),
    quarantine: quarantine.sort((a, b) => b.createdAt - a.createdAt),
    cycles: cycles.sort((a, b) => b.archivedAt - a.archivedAt),
  };
}

export async function replaceAllData(dataset: WalletomyDataset): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(
    ['settings', 'transactions', 'envelopes', 'jars', 'quarantine', 'cycles'],
    'readwrite'
  );
  await Promise.all([
    tx.objectStore('settings').clear(),
    tx.objectStore('transactions').clear(),
    tx.objectStore('envelopes').clear(),
    tx.objectStore('jars').clear(),
    tx.objectStore('quarantine').clear(),
    tx.objectStore('cycles').clear(),
  ]);

  await tx.objectStore('settings').put(dataset.settings);
  for (const item of dataset.transactions) {
    await tx.objectStore('transactions').put(item);
  }
  for (const env of dataset.envelopes) {
    await tx.objectStore('envelopes').put(env);
  }
  for (const jar of dataset.jars) {
    await tx.objectStore('jars').put(jar);
  }
  for (const q of dataset.quarantine) {
    await tx.objectStore('quarantine').put(q);
  }
  for (const c of dataset.cycles) {
    await tx.objectStore('cycles').put(c);
  }
  await tx.done;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('settings', settings);
}

export async function putTransaction(txItem: Transaction): Promise<void> {
  const db = await getDb();
  await db.put('transactions', txItem);
}

export async function deleteTransactionById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('transactions', id);
}

export async function putEnvelope(env: FixedEnvelope): Promise<void> {
  const db = await getDb();
  await db.put('envelopes', env);
}

export async function deleteEnvelopeById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('envelopes', id);
}

export async function putJar(jar: SavingsJar): Promise<void> {
  const db = await getDb();
  await db.put('jars', jar);
}

export async function deleteJarById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('jars', id);
}

export async function putQuarantineItem(item: QuarantineItem): Promise<void> {
  const db = await getDb();
  await db.put('quarantine', item);
}

export async function deleteQuarantineById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('quarantine', id);
}

export async function putArchivedCycle(cycle: ArchivedCycle): Promise<void> {
  const db = await getDb();
  await db.put('cycles', cycle);
}

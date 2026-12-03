import { z } from 'zod';
import catalogData from '../data/catalog.json';
import { guestSelectionAllowed } from './guest-policy';
import { calculate, defaultCompany } from './pricing';
import type { Catalog, Company, Quote, ReviewOverride } from './types';
import { catalogSchema, companySchema, clientSchema, selectionSchema } from './validation';

type Workspace = { catalog: Catalog; company: Company; reviews: Record<string, ReviewOverride> };
type Archive = {
  company?: Company;
  catalog?: Catalog;
  reviews: Workspace['reviews'];
  quotes: Array<{ requestKey: string; quote: Quote }>;
  lastId: number;
};
type EncryptedArchive = { iv: Uint8Array<ArrayBuffer>; ciphertext: ArrayBuffer };
const storageName = 'nuccia-tende-demo';
const storageError = 'Archivio del browser non disponibile.';
const quoteInput = z.object({
  selection: selectionSchema,
  client: clientSchema,
  requestKey: z.string().uuid(),
  issue: z.boolean().default(false),
});
const settingsInput = z.object({
  company: companySchema.optional(),
  catalog: catalogSchema.optional(),
  review: z.object({ productId: z.string().max(150), status: z.enum(['checked', 'pending']), note: z.string().min(10).max(500) }).optional(),
});

function workspace(archive?: Archive): Workspace {
  return {
    catalog: archive?.catalog ?? catalogData as Catalog,
    company: archive?.company ?? { ...defaultCompany, name: 'Nuccia Tende' },
    reviews: archive?.reviews ?? {},
  };
}

function archiveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(storageName, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('archives');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(new Error(storageError));
    open.onblocked = () => reject(new Error(storageError));
  });
}

async function transaction<T>(
  mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await archiveDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('archives', mode);
      const request = operation(tx.objectStore('archives'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(new Error(storageError));
    });
  } finally { db.close(); }
}

async function withArchive<T>(key: CryptoKey | null, change: (archive: Archive) => T, write: boolean): Promise<T> {
  const scope = key ? 'admin' : 'visitor';
  if (!navigator.locks) throw new Error(storageError);
  return navigator.locks.request(`${storageName}:${scope}`, async () => {
    const stored = await transaction<Archive | EncryptedArchive | undefined>('readonly', store => store.get(scope));
    let archive: Archive = { reviews: {}, quotes: [], lastId: 0 };
    if (stored) {
      if (key && 'ciphertext' in stored) {
        const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: stored.iv }, key, stored.ciphertext);
        archive = JSON.parse(new TextDecoder().decode(clear)) as Archive;
      } else if (!key && 'quotes' in stored) {
        archive = stored;
      } else {
        throw new Error(storageError);
      }
    }
    const result = change(archive);
    if (write) {
      const iv = key ? crypto.getRandomValues(new Uint8Array(12)) : null;
      const next = key && iv ? {
        iv,
        ciphertext: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(archive))),
      } : archive;
      await transaction('readwrite', store => store.put(next, scope));
    }
    return result;
  });
}

function saveQuote(archive: Archive, input: unknown, admin: boolean) {
  const { selection, client, issue, requestKey } = quoteInput.parse(input);
  if (!guestSelectionAllowed(admin ? 'administrator' : 'guest:demo', selection, issue)) {
    throw new Error('Sconti, posa, trasporto ed emissione sono riservati al rivenditore.');
  }
  const existing = archive.quotes.find(entry => entry.requestKey === requestKey);
  if (existing) return { quote: existing.quote };
  const { catalog, company, reviews } = workspace(archive);
  const product = catalog.products.find(p => p.id === selection.productId);
  if (!product) throw new Error('Prodotto non trovato.');
  const calculation = calculate(product, selection, catalog.version, company, reviews[product.id]);
  if (!calculation.available) throw new Error(calculation.errors.join(' '));
  if (issue && !calculation.issuable) throw new Error('Configurazione da verificare: salvare una richiesta di verifica.');
  if (issue && (!company.address || !company.vatNumber || (!company.email && !company.phone))) {
    throw new Error('Completare indirizzo, partita IVA e un contatto aziendale prima di emettere un preventivo.');
  }
  const now = new Date();
  const createdAt = now.toISOString();
  const validUntil = new Date(now.getTime() + company.validityDays * 86400000).toISOString();
  const id = ++archive.lastId;
  const quote: Quote = {
    id,
    number: `NT-DEMO-${now.getUTCFullYear()}-${String(id).padStart(5, '0')}`,
    status: issue ? 'issued' : calculation.issuable ? 'draft' : 'review',
    snapshot: { selection, client, calculation, company, createdAt, validUntil, source: catalog.source },
    createdAt,
    updatedAt: createdAt,
  };
  archive.quotes.unshift({ requestKey, quote });
  return { quote };
}

function updateQuote(archive: Archive, id: number, input: unknown, admin: boolean) {
  const quote = archive.quotes.find(entry => entry.quote.id === id)?.quote;
  if (!quote) throw new Error('Preventivo non trovato.');
  const { status } = z.object({ status: z.enum(['accepted', 'cancelled']) }).parse(input);
  if (quote.status === 'cancelled' || quote.status === 'accepted') throw new Error('Il documento ha già uno stato definitivo.');
  if (status === 'accepted' && (!admin || quote.status !== 'issued')) throw new Error('Si può confermare solo un preventivo emesso.');
  if (status === 'accepted' && Date.parse(quote.snapshot.validUntil) < Date.now()) {
    throw new Error('Preventivo scaduto: creare una nuova offerta.');
  }
  quote.status = status;
  quote.updatedAt = new Date().toISOString();
  return { quote };
}

export async function demoRequest(path: string, options: RequestInit | undefined, key: CryptoKey | null): Promise<unknown> {
  const method = options?.method ?? 'GET';
  const admin = key !== null;
  if (path === '/api/workspace' && method === 'GET') {
    return admin ? withArchive(key, workspace, false) : workspace();
  }
  if (path === '/api/quotes' && method === 'GET') {
    return withArchive(key, archive => ({ quotes: archive.quotes.slice(0, 200).map(entry => entry.quote) }), false);
  }
  try {
    const input: unknown = typeof options?.body === 'string' ? JSON.parse(options.body) : undefined;
    if (path === '/api/quotes' && method === 'POST') {
      return await withArchive(key, archive => saveQuote(archive, input, admin), true);
    }
    const quoteId = /^\/api\/quotes\/([1-9]\d*)$/.exec(path)?.[1];
    if (quoteId && method === 'PATCH') {
      return await withArchive(key, archive => updateQuote(archive, Number(quoteId), input, admin), true);
    }
    if (admin && path === '/api/admin' && method === 'PUT') {
      const changes = settingsInput.parse(input);
      return await withArchive(key, archive => {
        if (changes.company) archive.company = changes.company;
        if (changes.catalog) {
          archive.catalog = changes.catalog;
          archive.reviews = {};
        }
        if (changes.review) {
          const { productId, status, note } = changes.review;
          if (!workspace(archive).catalog.products.some(product => product.id === productId)) {
            throw new Error('Modello da verificare non trovato.');
          }
          archive.reviews[productId] = { status, note, updatedAt: new Date().toISOString() };
        }
        return workspace(archive);
      }, true);
    }
  } catch (error) {
    if (error instanceof z.ZodError) throw new Error('Dati non validi. Controllare i campi e il formato del catalogo.');
    throw error;
  }
  throw new Error('Risorsa non trovata.');
}

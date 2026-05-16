const DB_NAME = 'monyaro_offline';
const DB_VERSION = 1;
const STORE_NAME = 'queue';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(mode, callback) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const result = callback(store);
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function getOfflineQueue() {
  return withStore('readonly', (store) => {
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  });
}

export async function queueOfflineAction(type, data) {
  const item = {
    id: crypto.randomUUID(),
    type,
    data,
    timestamp: Date.now(),
    retryCount: 0,
    status: 'pending'
  };
  await withStore('readwrite', (store) => store.put(item));
  window.dispatchEvent(new CustomEvent('monyaro:queue-updated'));
  return item;
}

export async function removeOfflineAction(id) {
  await withStore('readwrite', (store) => store.delete(id));
  window.dispatchEvent(new CustomEvent('monyaro:queue-updated'));
}

export async function clearOfflineQueue() {
  await withStore('readwrite', (store) => store.clear());
  window.dispatchEvent(new CustomEvent('monyaro:queue-updated'));
}

export async function syncOfflineQueue({ csrfToken } = {}) {
  if (!navigator.onLine) return { synced: 0, pending: (await getOfflineQueue()).length };
  const queue = await getOfflineQueue();
  let synced = 0;

  for (const item of queue) {
    const endpoint = endpointForType(item.type);
    if (!endpoint) continue;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
        },
        body: JSON.stringify(item.data)
      });
      if (!response.ok) throw new Error('Sync failed');
      await removeOfflineAction(item.id);
      synced++;
    } catch {
      await withStore('readwrite', (store) => store.put({ ...item, retryCount: item.retryCount + 1 }));
    }
  }

  return { synced, pending: (await getOfflineQueue()).length };
}

export async function clearAppCaches() {
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.ready.catch(() => null);
    registration?.active?.postMessage({ type: 'CLEAR_CACHE' });
  }
  if ('caches' in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
}

function endpointForType(type) {
  return {
    transaction: '/api/transactions/create.php',
    outing: '/api/transactions/create.php',
    settings: '/api/settings/update.php',
    group_outing: '/api/group-outings/create.php',
    saving_goal: '/api/saving-goals/create.php',
    category_budget: '/api/category-budgets/create.php'
  }[type];
}

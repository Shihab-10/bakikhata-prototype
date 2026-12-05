import {
  getStorageItem,
  setStorageItem,
  deleteStorageItem,
} from './storage';

const TOKEN_KEY = 'bakikhata_access_token';
const DEMO_KEY = 'bakikhata_demo_mode';
const SHOP_KEY = 'bakikhata_active_shop_id';

export async function getToken(): Promise<string | null> {
  return getStorageItem(TOKEN_KEY);
}

export async function saveSession(
  token: string,
  shopId: string
): Promise<void> {
  if (!token || !shopId) {
    throw new Error('Login response is missing the session or shop ID.');
  }
  await setStorageItem(TOKEN_KEY, token);
  await setStorageItem(SHOP_KEY, shopId);
  await deleteStorageItem(DEMO_KEY);
}

export async function clearToken(): Promise<void> {
  await deleteStorageItem(TOKEN_KEY);
  await deleteStorageItem(SHOP_KEY);
  await deleteStorageItem(DEMO_KEY);
}

export async function setDemoMode(): Promise<void> {
  await deleteStorageItem(TOKEN_KEY);
  await deleteStorageItem(SHOP_KEY);
  await setStorageItem(DEMO_KEY, '1');
}

export async function isDemoMode(): Promise<boolean> {
  return (await getStorageItem(DEMO_KEY)) === '1';
}

/**
 * Local databases are isolated by shop. Demo data uses a separate database,
 * and the legacy database is retained without being mixed into a new account.
 */
export async function getActiveScope(): Promise<string> {
  if (await isDemoMode()) return 'demo';
  const shopId = await getStorageItem(SHOP_KEY);
  if (shopId) return `shop_${shopId}`;
  return 'legacy';
}

export async function hasRestorableSession(): Promise<boolean> {
  if (await isDemoMode()) return true;
  const [token, shopId] = await Promise.all([
    getStorageItem(TOKEN_KEY),
    getStorageItem(SHOP_KEY),
  ]);
  return Boolean(token && shopId);
}

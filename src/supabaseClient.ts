import { createClient } from '@supabase/supabase-js';

// Read Supabase environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// =====================================================================
// TABLE NAMES
// =====================================================================
export const PASSWORD_TABLE = 'passwords';
export const CATEGORIES_TABLE = 'categories';

// =====================================================================
// TYPES matching real database schema
// =====================================================================
export interface PasswordRecord {
  id: string;
  title: string;
  username?: string;
  password?: string;      // stored in PLAIN TEXT in the existing database
  url?: string;
  notes?: string;
  category: string;
  created_at: string;
  user_id?: string;
}

export interface CategoryRecord {
  id: string;
  user_id: string;
  name: string;
  position: number;
  created_at: string;
}

// =====================================================================
// Supabase configuration check
// =====================================================================
export const isSupabaseConfigured =
  supabaseUrl &&
  supabaseUrl !== 'https://your-project-id.supabase.co' &&
  supabaseAnonKey &&
  supabaseAnonKey !== 'your-supabase-anon-key';

// =====================================================================
// REAL Supabase Client (when configured)
// =====================================================================
const realClient = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,          // keep session across refreshes
        autoRefreshToken: true,        // auto-renew JWT before expiry
        detectSessionInUrl: false,     // disable OAuth redirect parsing (not needed)
        storageKey: 'plmtt_auth',      // custom key to avoid conflicts
      },
    })
  : null;

// =====================================================================
// MOCK CLIENT (offline / no-env fallback)
// =====================================================================

// Hardcoded demo credential
const DEMO_EMAIL = 'plmttit@gmail.com';
const DEMO_PASSWORD = 'plmttit@2025';

class MockAuthClient {
  private listeners: Set<(event: string, session: any) => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === 'plmtt_session') this.triggerChange();
      });
    }
  }

  private getSessionData() {
    const sessionStr = sessionStorage.getItem('plmtt_session');
    if (!sessionStr) return null;
    try { return JSON.parse(sessionStr); } catch { return null; }
  }

  private triggerChange() {
    const session = this.getSessionData();
    const event = session ? 'SIGNED_IN' : 'SIGNED_OUT';
    this.listeners.forEach(cb => cb(event, session));
  }

  async signInWithPassword({ email, password }: any) {
    await new Promise(resolve => setTimeout(resolve, 800));
    if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
      const session = {
        access_token: 'mock-jwt-token-plmtt-2025',
        user: {
          id: 'plmtt-user-mock-uuid-98765',
          email: DEMO_EMAIL,
          user_metadata: { name: 'PLMTT IT Administrator' }
        }
      };
      sessionStorage.setItem('plmtt_session', JSON.stringify(session));
      seedMockData();
      this.triggerChange();
      return { data: session, error: null };
    }
    return {
      data: { session: null, user: null },
      error: { message: 'Invalid login credentials. Please check your email and password.' }
    };
  }

  async signOut() {
    sessionStorage.removeItem('plmtt_session');
    sessionStorage.removeItem('mock_passwords');
    sessionStorage.removeItem('mock_categories');
    this.triggerChange();
    return { error: null };
  }

  async getUser() {
    const session = this.getSessionData();
    if (session) return { data: { user: session.user }, error: null };
    return { data: { user: null }, error: null };
  }

  async getSession() {
    const session = this.getSessionData();
    return { data: { session }, error: null };
  }

  onAuthStateChange(callback: (event: string, session: any) => void) {
    this.listeners.add(callback);
    const session = this.getSessionData();
    callback(session ? 'INITIAL_SESSION' : 'SIGNED_OUT', session);
    return {
      data: {
        subscription: { unsubscribe: () => { this.listeners.delete(callback); } }
      }
    };
  }
}

class MockDatabaseBuilder {
  private tableName: string;
  constructor(tableName: string) {
    this.tableName = tableName;
  }

  private storageKey() {
    return `mock_${this.tableName}`;
  }

  select(_columns = '*') {
    const key = this.storageKey();
    const getQuery = () => {
      const data = JSON.parse(sessionStorage.getItem(key) || '[]');
      return {
        order: (column: string, { ascending = true } = {}) => {
          const sorted = [...data].sort((a: any, b: any) => {
            if (a[column] < b[column]) return ascending ? -1 : 1;
            if (a[column] > b[column]) return ascending ? 1 : -1;
            return 0;
          });
          return Promise.resolve({ data: sorted, error: null });
        },
        then: (resolve: any) => resolve({ data, error: null })
      };
    };
    return getQuery();
  }

  insert(record: any) {
    const key = this.storageKey();
    return {
      then: (resolve: any) => {
        const data = JSON.parse(sessionStorage.getItem(key) || '[]');
        const newRecord = {
          id: 'mock-' + Math.random().toString(36).substring(2, 11),
          ...record,
          created_at: new Date().toISOString(),
        };
        data.push(newRecord);
        sessionStorage.setItem(key, JSON.stringify(data));
        resolve({ data: [newRecord], error: null });
      }
    };
  }

  update(updates: any) {
    const key = this.storageKey();
    return {
      eq: (column: string, value: any) => ({
        then: (resolve: any) => {
          const data = JSON.parse(sessionStorage.getItem(key) || '[]');
          const nextData = data.map((item: any) =>
            item[column] === value ? { ...item, ...updates } : item
          );
          sessionStorage.setItem(key, JSON.stringify(nextData));
          resolve({ error: null });
        }
      })
    };
  }

  delete() {
    const key = this.storageKey();
    return {
      eq: (column: string, value: any) => ({
        then: (resolve: any) => {
          const data = JSON.parse(sessionStorage.getItem(key) || '[]');
          const filtered = data.filter((item: any) => item[column] !== value);
          sessionStorage.setItem(key, JSON.stringify(filtered));
          resolve({ error: null });
        }
      })
    };
  }

  upsert(records: any, _options?: any) {
    const key = this.storageKey();
    return {
      then: (resolve: any) => {
        let data = JSON.parse(sessionStorage.getItem(key) || '[]');
        const arr = Array.isArray(records) ? records : [records];
        arr.forEach((rec: any) => {
          const idx = data.findIndex((item: any) => item.id === rec.id);
          if (idx >= 0) {
            data[idx] = { ...data[idx], ...rec };
          } else {
            data.push({ id: 'mock-' + Math.random().toString(36).substring(2, 9), ...rec, created_at: new Date().toISOString() });
          }
        });
        sessionStorage.setItem(key, JSON.stringify(data));
        resolve({ error: null });
      }
    };
  }
}

// Mock seed data
const seedMockData = () => {
  if (!sessionStorage.getItem('mock_passwords')) {
    const seed: PasswordRecord[] = [
      { id: '01502f4e-mock', title: 'Shopify', username: 'plmttit@gmail.com', password: 'Plmttit@2020', url: 'shopify.com', notes: '', category: 'Plmtt Google Accounts', created_at: '2026-04-30T03:14:54.877708+00:00' },
      { id: '33c75077-mock', title: 'Payable Sales', username: 'plmttit@gmail.com', password: 'A2830c6162', url: '', notes: '', category: 'Payable Sandbox', created_at: '2026-04-24T05:11:36.86866+00:00' },
      { id: '812c5b0b-mock', title: 'Payable Vendor', username: 'viediri@gmail.com', password: 'aed348bbB6', url: '', notes: '', category: 'Payable Sandbox', created_at: '2026-04-24T04:34:56.448887+00:00' },
      { id: '903822dc-mock', title: 'Elementor', username: 'plmttit@gmail.com', password: 'Tennakoon@2001', url: 'elementor.com', notes: '', category: 'Elementor Login', created_at: '2026-04-21T06:55:56.535705+00:00' },
    ];
    sessionStorage.setItem('mock_passwords', JSON.stringify(seed));
  }
};

// =====================================================================
// Export unified client
// =====================================================================
export const supabase = realClient ?? {
  auth: new MockAuthClient(),
  from: (tableName: string) => new MockDatabaseBuilder(tableName)
} as any;

// =====================================================================
// CATEGORY HELPERS (Supabase-backed)
// =====================================================================

/** Fetch all categories for the current user, ordered by position */
export async function fetchCategoriesFromDB(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from(CATEGORIES_TABLE)
      .select('name, position')
      .eq('user_id', userId)
      .order('position', { ascending: true });

    if (error) throw error;
    if (!data || data.length === 0) return [];
    return (data as any[]).map((c: any) => c.name);
  } catch (err) {
    console.error('Failed to fetch categories from DB:', err);
    return [];
  }
}

/** Save full ordered category list to DB (upsert by name, update positions) */
export async function saveCategoriesToDB(userId: string, categories: string[]): Promise<void> {
  try {
    // First fetch existing to get IDs
    const { data: existing } = await supabase
      .from(CATEGORIES_TABLE)
      .select('id, name')
      .eq('user_id', userId);

    const existingMap = new Map((existing || []).map((c: any) => [c.name, c.id]));

    const upsertRows = categories.map((name, position) => ({
      ...(existingMap.has(name) ? { id: existingMap.get(name) } : {}),
      user_id: userId,
      name,
      position,
    }));

    const { error } = await supabase
      .from(CATEGORIES_TABLE)
      .upsert(upsertRows, { onConflict: 'user_id,name' });

    if (error) throw error;
  } catch (err) {
    console.error('Failed to save categories to DB:', err);
  }
}

/** Add a single category to DB */
export async function addCategoryToDB(userId: string, name: string, position: number): Promise<void> {
  try {
    const { error } = await supabase
      .from(CATEGORIES_TABLE)
      .insert({ user_id: userId, name, position });
    if (error) throw error;
  } catch (err) {
    console.error('Failed to add category to DB:', err);
    throw err;
  }
}

/** Delete a single category from DB by name */
export async function deleteCategoryFromDB(userId: string, name: string): Promise<void> {
  try {
    const { error } = await supabase
      .from(CATEGORIES_TABLE)
      .delete()
      .eq('user_id', userId)
      .eq('name', name);
    if (error) throw error;
  } catch (err) {
    console.error('Failed to delete category from DB:', err);
    throw err;
  }
}

/** Update positions after reorder */
export async function reorderCategoriesInDB(userId: string, categories: string[]): Promise<void> {
  // Batch update positions
  await saveCategoriesToDB(userId, categories);
}

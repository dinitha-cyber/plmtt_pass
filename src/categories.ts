// ============================================================
// PLMTT IT VAULT – Category Store
// Source of truth: Supabase `categories` table (per-user, RLS)
// localStorage is used as a fast read-cache only.
// ============================================================

import {
  fetchCategoriesFromDB,
  addCategoryToDB,
  deleteCategoryFromDB,
  reorderCategoriesInDB,
  saveCategoriesToDB,
} from './supabaseClient';

const CACHE_KEY = 'plmtt_cat_cache';

export const DEFAULT_CATEGORIES: string[] = [
  'Plmtt Google Accounts',
  'Sunshine Google Accounts',
  'NAS Users',
  'Synology Account',
  'Factory Google Accounts',
  'Oracle Cloud',
  'Adobe Account',
  'SLT Main Router',
  'Yahoo Accounts',
  'Plmttit Apple Accounts',
  'Ubuntu One Account',
  'Microsoft Accounts',
  'SonicWall Firewall',
  'SonicWall Capture Client Management',
  'MEGA Drive',
  'Terabox',
  'Win PLMTT Dell Server',
  'Firewall VPN',
  'Dashboard Accounts',
  'Backup Solution Account',
  'Web Hosting Logins',
  'Vby Gold Account',
  'SLT Portal Login',
  'Tenable Nessus',
  'Termius Account',
  'New Muthu Web Hosting',
  'Muthukaruppanchettiar Web Hosting',
  'Payable Sandbox',
  'Elementor Login',
  'AWS Accounts',
  'Sunshine Laptop Passwords',
  'Ubuntu Account Login',
  'Ubuntu Server Login',
  'Development User',
];

// --------------- Cache helpers ---------------

function readCache(): string[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* ignore */ }
  return null;
}

function writeCache(categories: string[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(categories));
  } catch { /* ignore */ }
}

function clearCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch { /* ignore */ }
}

// --------------- Public API ---------------

/**
 * Load categories for a user.
 * 1. Returns localStorage cache immediately (fast path).
 * 2. Fetches from Supabase in the background and refreshes if different.
 * Pass `onRefresh` to receive the DB result asynchronously.
 */
export async function loadCategories(
  userId: string,
  onRefresh?: (categories: string[]) => void
): Promise<string[]> {
  // Fast path: return cache first
  const cached = readCache();
  if (cached) {
    // Refresh from DB in background
    fetchCategoriesFromDB(userId).then(dbCats => {
      if (dbCats.length > 0) {
        writeCache(dbCats);
        if (onRefresh) onRefresh(dbCats);
      }
    });
    return cached;
  }

  // No cache — fetch from DB (first load or after cache clear)
  const dbCats = await fetchCategoriesFromDB(userId);
  if (dbCats.length > 0) {
    writeCache(dbCats);
    return dbCats;
  }

  // DB returned empty — seed defaults into DB and cache
  await saveCategoriesToDB(userId, DEFAULT_CATEGORIES);
  writeCache(DEFAULT_CATEGORIES);
  return [...DEFAULT_CATEGORIES];
}

/**
 * Add a new category. Writes to DB first, then updates cache.
 * Returns the updated list or throws on error.
 */
export async function addCategory(
  userId: string,
  categories: string[],
  name: string
): Promise<string[]> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Category name cannot be empty.');
  if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error('This category already exists.');
  }
  await addCategoryToDB(userId, trimmed, categories.length);
  const updated = [...categories, trimmed];
  writeCache(updated);
  return updated;
}

/**
 * Remove a category. Writes to DB first, then updates cache.
 */
export async function removeCategory(
  userId: string,
  categories: string[],
  name: string
): Promise<string[]> {
  await deleteCategoryFromDB(userId, name);
  const updated = categories.filter(c => c !== name);
  writeCache(updated);
  return updated;
}

/**
 * Reorder categories. Batch-updates positions in DB.
 */
export async function reorderCategories(
  userId: string,
  categories: string[],
  fromIndex: number,
  toIndex: number
): Promise<string[]> {
  const updated = [...categories];
  const [moved] = updated.splice(fromIndex, 1);
  updated.splice(toIndex, 0, moved);
  writeCache(updated); // optimistic update
  await reorderCategoriesInDB(userId, updated); // persist to DB
  return updated;
}

/**
 * Reset to defaults. Overwrites DB and cache.
 */
export async function resetToDefaults(userId: string): Promise<string[]> {
  await saveCategoriesToDB(userId, DEFAULT_CATEGORIES);
  writeCache(DEFAULT_CATEGORIES);
  return [...DEFAULT_CATEGORIES];
}

/** Invalidate the local cache (call on logout). */
export function clearCategoryCache() {
  clearCache();
}

/**
 * Save identity is permanent and independent of the release version.
 *
 * A temporary `qa-unified-test71-20261121:` namespace was used by the
 * 0.2.0-test.71 – 0.2.0-test.83 QA builds. Those keys are now read-only
 * migration sources: the game copies them into the permanent keys when (and
 * only when) the permanent key is empty, verifies the copy by reading it back,
 * and never deletes or overwrites the temporary original.
 */
export const LEGACY_KEY_PREFIX = 'qa-unified-test71-20261121:';

/** Build the read-only temporary key that belongs to a permanent save key. */
export const legacyKey = (permanentKey: string) => LEGACY_KEY_PREFIX + permanentKey;

export type KeyMigrationReport = {
 migrated: string[];
 failed: string[];
 skipped: string[];
};

export type StringBucket = {
 getItem(key: string): string | null;
 setItem(key: string, value: string): void;
 removeItem?(key: string): void;
 key?(index: number): string | null;
 length?: number;
};

/**
 * Copy one legacy record into its permanent key when the permanent key is
 * empty. The source record stays untouched. A copy only counts as migrated
 * after reading the permanent key back and comparing the bytes.
 */
export function migrateRecordIfEmpty(
 storage: StringBucket,
 permanentKey: string,
 legacyKeyToRead: string,
 validate: (raw: string) => boolean,
): 'migrated' | 'present' | 'missing' | 'invalid' {
 if (storage.getItem(permanentKey) !== null) return 'present';
 const raw = storage.getItem(legacyKeyToRead);
 if (raw === null) return 'missing';
 if (!validate(raw)) return 'invalid';
 storage.setItem(permanentKey, raw);
 if (storage.getItem(permanentKey) !== raw) throw new Error('迁移副本未能读回核实，原临时档保留。');
 return 'migrated';
}

/** Read a permanent key with a read-only fallback to its legacy original. */
export function readWithLegacyFallback(
 storage: Pick<StringBucket, 'getItem'>,
 permanentKey: string,
 legacyKeyToRead: string,
): string | null {
 const permanent = storage.getItem(permanentKey);
 if (permanent !== null) return permanent;
 return storage.getItem(legacyKeyToRead);
}

/** List legacy keys that belong to a permanent key prefix (used for scoped keys). */
export function listLegacyKeys(storage: StringBucket, legacyPrefix: string): string[] {
 const keys: string[] = [];
 if (typeof storage.length === 'number' && typeof storage.key === 'function') {
  for (let index = 0; index < storage.length; index += 1) {
   const key = storage.key(index);
   if (key && key.startsWith(legacyPrefix)) keys.push(key);
  }
 }
 return keys;
}

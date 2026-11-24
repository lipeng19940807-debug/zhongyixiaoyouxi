import { LEGACY_KEY_PREFIX, legacyKey, migrateRecordIfEmpty, readWithLegacyFallback, type KeyMigrationReport, type StringBucket } from './save-keys.js';

/**
 * Device-local markers that are not part of the clinic save:
 * - the arrival sound baseline,
 * - one-off pulse tutorial acknowledgements.
 *
 * Their permanent keys no longer carry the temporary QA namespace. The
 * temporary originals stay on disk as a read-only recovery source.
 */
export const ARRIVAL_CUE_KEY = 'qinghe-clinic-arrival-cue-v1';
export const LEGACY_ARRIVAL_CUE_KEY = legacyKey(ARRIVAL_CUE_KEY);
/** Written when the player deliberately restarts the arrival baseline. */
export const ARRIVAL_CUE_RESET_KEY = 'qinghe-clinic-arrival-cue-reset-v1';
export const PULSE_GUIDE_KEY = 'tcm-pulse-guide-v1-';
export const LEGACY_PULSE_GUIDE_KEY = legacyKey(PULSE_GUIDE_KEY);

function validArrivalMarker(raw: string): boolean {
 try {
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object') return false;
  const marker = value as { day?: unknown; ids?: unknown };
  return typeof marker.day === 'number' && Number.isSafeInteger(marker.day) && marker.day >= 0
   && Array.isArray(marker.ids) && marker.ids.every(id => typeof id === 'string' && id.length <= 100);
 } catch { return false; }
}

function validGuideAck(raw: string): boolean {
 return raw === '1';
}

/** Copy the temporary arrival marker into its permanent key when it is empty. */
export function migrateArrivalCue(storage: StringBucket): KeyMigrationReport {
 const report: KeyMigrationReport = { migrated: [], failed: [], skipped: [] };
 try {
  // A deliberate reset must win over the stale temporary marker.
  if (storage.getItem(ARRIVAL_CUE_RESET_KEY) !== null) {
   report.skipped.push(ARRIVAL_CUE_KEY);
   return report;
  }
  const result = migrateRecordIfEmpty(storage, ARRIVAL_CUE_KEY, LEGACY_ARRIVAL_CUE_KEY, validArrivalMarker);
  if (result === 'migrated') report.migrated.push(ARRIVAL_CUE_KEY);
  else if (result === 'invalid' || result === 'missing') report.skipped.push(ARRIVAL_CUE_KEY);
 } catch { report.failed.push(ARRIVAL_CUE_KEY); }
 return report;
}

/** Read the permanent marker; the temporary original is only a read-only fallback. */
export function readArrivalCueRaw(storage: StringBucket): string | null {
 migrateArrivalCue(storage);
 const reset = storage.getItem(ARRIVAL_CUE_RESET_KEY) !== null;
 return reset ? storage.getItem(ARRIVAL_CUE_KEY) : readWithLegacyFallback(storage, ARRIVAL_CUE_KEY, LEGACY_ARRIVAL_CUE_KEY);
}

/** Persist a new arrival baseline and verify it by reading back. */
export function writeArrivalCueRaw(storage: StringBucket, raw: string): boolean {
 try {
  if (storage.getItem(ARRIVAL_CUE_RESET_KEY) !== null) storage.setItem(ARRIVAL_CUE_RESET_KEY, '0');
  storage.setItem(ARRIVAL_CUE_KEY, raw);
  return storage.getItem(ARRIVAL_CUE_KEY) === raw;
 } catch { return false; }
}

/** Start a fresh baseline after a confirmed save switch; the temporary original is untouched. */
export function clearArrivalCueMarker(storage: StringBucket): void {
 try { storage.setItem(ARRIVAL_CUE_RESET_KEY, '1'); } catch { /* baseline still holds in memory */ }
 try {
  if (typeof storage.removeItem === 'function') storage.removeItem(ARRIVAL_CUE_KEY);
  else storage.setItem(ARRIVAL_CUE_KEY, '');
 } catch { /* ignored: read treats a missing marker as no baseline */ }
}

/** Copy tutorial acknowledgements from the temporary namespace into permanent keys. */
export function migratePulseGuides(storage: StringBucket): KeyMigrationReport {
 const report: KeyMigrationReport = { migrated: [], failed: [], skipped: [] };
 const keys: string[] = [];
 if (typeof storage.length === 'number' && typeof storage.key === 'function') {
  for (let index = 0; index < storage.length; index += 1) {
   const key = storage.key(index);
   if (key && key.startsWith(LEGACY_PULSE_GUIDE_KEY)) keys.push(key);
  }
 } else {
  // Storage mocks without enumeration still migrate the two known tutorial levels.
  for (const level of ['tap', 'gestures']) keys.push(LEGACY_PULSE_GUIDE_KEY + level);
 }
 for (const temporaryKey of keys) {
  const permanentKey = PULSE_GUIDE_KEY + temporaryKey.slice(LEGACY_PULSE_GUIDE_KEY.length);
  try {
   const result = migrateRecordIfEmpty(storage, permanentKey, temporaryKey, validGuideAck);
   if (result === 'migrated') report.migrated.push(permanentKey);
   else report.skipped.push(permanentKey);
  } catch { report.failed.push(permanentKey); }
 }
 return report;
}

export function hasSeenPulseGuide(storage: StringBucket, level: string): boolean { migratePulseGuides(storage);
 const permanent = storage.getItem(PULSE_GUIDE_KEY + level);
 if (permanent !== null) return permanent === '1';
 return storage.getItem(LEGACY_PULSE_GUIDE_KEY + level) === '1';
}

export function rememberPulseGuide(storage: StringBucket, level: string): void {
 try {
  storage.setItem(PULSE_GUIDE_KEY + level, '1');
  if (storage.getItem(PULSE_GUIDE_KEY + level) !== '1') storage.setItem(LEGACY_PULSE_GUIDE_KEY + level, '1');
 } catch { /* Session acknowledgement is enough to continue playing. */ }
}

/** Run all device-local marker migrations once at startup. */
export function migrateLocalMarkers(storage: StringBucket): KeyMigrationReport {
 const arrival = migrateArrivalCue(storage);
 const guides = migratePulseGuides(storage);
 return {
  migrated: [...arrival.migrated, ...guides.migrated],
  failed: [...arrival.failed, ...guides.failed],
  skipped: [...arrival.skipped, ...guides.skipped],
 };
}

/** All five permanent namespaces, used by acceptance tests to guard against regressions. */
export const PERMANENT_KEY_NAMES = {
 save: 'qinghe-clinic-v1',
 comic: 'tcm-doctor-comic-reading-v1',
 safety: 'qinghe-clinic-display-v1',
 arrival: ARRIVAL_CUE_KEY,
 pulseGuide: PULSE_GUIDE_KEY,
} as const;

export { LEGACY_KEY_PREFIX };

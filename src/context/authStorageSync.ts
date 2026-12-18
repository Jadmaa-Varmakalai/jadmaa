export function getAuthStorageChange(event: Pick<StorageEvent, 'key' | 'oldValue' | 'newValue' | 'storageArea'>,
  sharedStorage: Storage): 'logout' | 'account' | null {
  if (event.storageArea !== sharedStorage) return null;
  if (event.key === null || (event.key === 'jadmaa_token' && event.oldValue && event.newValue === null)) {
    return 'logout';
  }
  return event.key === 'jadmaa_user' ? 'account' : null;
}

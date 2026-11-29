export const isXiaohongshu = import.meta.env.MODE === 'xiaohongshu';

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'> & { flush?: () => Promise<void> };
let containerStorage: DeviceStorage;

export function configureContainerStorage(storage: DeviceStorage) {
 containerStorage = storage;
}

export function gameDeviceStorage(): DeviceStorage {
 return isXiaohongshu ? containerStorage : window.localStorage;
}

import { NativeModule, requireNativeModule } from 'expo';

import type { GomLiveModuleEvents } from './GomLive.types';

declare class GomLiveModule extends NativeModule<GomLiveModuleEvents> {
  hello(): string;
  setValueAsync(value: string): Promise<void>;
  getAndroidVersion(): number;
  isLiveUpdateSupported(): boolean;
  getRemainingSeconds(departureAt: number): number;
  createNotificationChannel(): void;
}

// This call loads the native module object from the JSI.
export default requireNativeModule<GomLiveModule>('GomLive');

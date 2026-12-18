import { NativeModule, requireNativeModule } from "expo";
import type { LiveStatus } from "./GomLive.types";

declare class GomLiveModule extends NativeModule {
  sync(departures: number[], enabled: boolean | null): Promise<LiveStatus>;
  openExactAlarmSettings(): Promise<void>;
}

export default requireNativeModule<GomLiveModule>("GomLive");

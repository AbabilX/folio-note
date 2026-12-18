import { invoke } from "@tauri-apps/api/core";

export interface LockStatus {
  enabled: boolean;
  locked_until: number;
  failed_attempts: number;
}

export interface PinCheck {
  ok: boolean;
  locked_until: number;
}

export const lockApi = {
  status: () => invoke<LockStatus>("lock_status"),
  verify: (pin: string) => invoke<PinCheck>("verify_pin", { pin }),
  setPin: (oldPin: string | null, newPin: string) => invoke<PinCheck>("set_pin", { oldPin, newPin }),
  disable: (pin: string | null) => invoke<PinCheck>("disable_lock", { pin }),
  askDeviceOwner: () => invoke<boolean>("unlock_with_device_owner"),
};

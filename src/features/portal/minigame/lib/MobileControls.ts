/**
 * How the player walks on a touch screen: the virtual joystick (default) or
 * the left/right arrow buttons. Picked in the Controls tab and kept on this device.
 */
export const JOYSTICK_LOCAL_STORAGE_KEY = "settings.controls.joystickEnabled";

export type MobileControlMode = "joystick" | "arrows";

const readMode = (): MobileControlMode => {
  try {
    return localStorage.getItem(JOYSTICK_LOCAL_STORAGE_KEY) === "false"
      ? "arrows"
      : "joystick";
  } catch {
    return "joystick";
  }
};

let mode: MobileControlMode = readMode();
const listeners = new Set<() => void>();

export const getMobileControlMode = () => mode;

export const setMobileControlMode = (next: MobileControlMode) => {
  if (next === mode) return;
  mode = next;
  try {
    localStorage.setItem(
      JOYSTICK_LOCAL_STORAGE_KEY,
      String(next === "joystick"),
    );
  } catch {
    // storage unavailable: the choice lasts until the page reloads
  }
  listeners.forEach((listener) => listener());
};

/** For useSyncExternalStore */
export const subscribeMobileControlMode = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Arrow buttons held right now; the scene reads them every frame */
export const heldArrows = { left: false, right: false };

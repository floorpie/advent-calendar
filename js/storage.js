const PROGRESS_KEY = "magical-advent-opened-v1";
const VALID_DAYS = new Set(Array.from({ length: 24 }, (_, index) => index + 1));

export function getOpenedDoors() {
  try {
    const saved = localStorage.getItem(PROGRESS_KEY);
    if (!saved) return new Set();
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError("Saved advent progress is not a list.");
    return new Set(parsed.filter((day) => Number.isInteger(day) && VALID_DAYS.has(day)));
  } catch (error) {
    window.dispatchEvent(new CustomEvent("app-storage-error", { detail: error }));
    return new Set();
  }
}

export function markDoorOpened(day) {
  if (!VALID_DAYS.has(day)) throw new RangeError(`Invalid advent door: ${day}`);
  const opened = getOpenedDoors();
  opened.add(day);
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify([...opened].sort((a, b) => a - b)));
  } catch (error) {
    window.dispatchEvent(new CustomEvent("app-storage-error", { detail: error }));
  }
  return opened;
}

export function resetOpenedDoors() {
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch (error) {
    window.dispatchEvent(new CustomEvent("app-storage-error", { detail: error }));
  }
  return new Set();
}

export const isValidDoor = (day) => Number.isInteger(day) && VALID_DAYS.has(day);

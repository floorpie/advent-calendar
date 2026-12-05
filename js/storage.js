const PROGRESS_KEY = "magical-advent-opened-v1";
const DOOR_ORDER_KEY = "magical-advent-door-order-v1";
const VALID_DAYS = new Set(Array.from({ length: 24 }, (_, index) => index + 1));

export function createDoorOrder(random = Math.random) {
  const days = [...VALID_DAYS];
  for (let index = days.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [days[index], days[swapIndex]] = [days[swapIndex], days[index]];
  }
  if (days.every((day, index) => day === index + 1)) [days[0], days[1]] = [days[1], days[0]];
  return days;
}

export function getDoorOrder() {
  let saved;
  try {
    saved = localStorage.getItem(DOOR_ORDER_KEY);
  } catch (error) {
    window.dispatchEvent(new CustomEvent("app-storage-error", { detail: error }));
    return createDoorOrder();
  }

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (isValidDoorOrder(parsed)) return parsed;
    } catch {
      // Replace invalid saved order with a fresh one.
    }
  }

  const order = createDoorOrder();
  try {
    localStorage.setItem(DOOR_ORDER_KEY, JSON.stringify(order));
  } catch (error) {
    window.dispatchEvent(new CustomEvent("app-storage-error", { detail: error }));
  }
  return order;
}

function isValidDoorOrder(order) {
  return Array.isArray(order)
    && order.length === VALID_DAYS.size
    && new Set(order).size === VALID_DAYS.size
    && order.every((day) => VALID_DAYS.has(day));
}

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

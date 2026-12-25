// Elapsed time keeps the clock running during menus and background-tab throttling.
// Start at 8 AM. Each 30 real seconds advances one game hour.
const startedAt = performance.now();
export const secondsPerHour = 30;
export const sleepHoursPerSecond = 2;
const clockKey = 'ooru.clock.v1';
let sleptHours = 0;
try {
  const saved = Number(localStorage.getItem(clockKey));
  if (Number.isFinite(saved) && saved >= 0) sleptHours = saved;
} catch { /* Storage may be unavailable in private browsing. */ }

// Resume where the game stopped. Time with the page closed is not game time.
export function saveClock() {
  try { localStorage.setItem(clockKey, String(elapsedHours())); }
  catch { /* Keep the in-memory clock running. */ }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', saveClock);
  document.addEventListener('visibilitychange', saveClock);
  window.setInterval(saveClock, 5000);
}
export function advanceSleep(hours: number) {
  sleptHours += hours;
}

export function elapsedHours(now = performance.now()) {
  return sleptHours + (now - startedAt) / (secondsPerHour * 1000);
}

export function worldHour(now = performance.now()) {
  return (8 + elapsedHours(now)) % 24;
}

export function clockLabel(hour: number) {
  const totalMinutes = Math.floor(hour * 60) % (24 * 60);
  const h24 = Math.floor(totalMinutes / 60);
  const h12 = h24 % 12 || 12;
  const mm = String(totalMinutes % 60).padStart(2, '0');
  const period = h24 < 5 || h24 >= 20 ? 'Night' : h24 < 11 ? 'Morning' : h24 < 16 ? 'Afternoon' : 'Evening';
  return { time: `${h12}:${mm} ${h24 < 12 ? 'AM' : 'PM'}`, period };
}


const reducedMotion = globalThis.window?.matchMedia?.("(prefers-reduced-motion: reduce)") ?? { matches: false };

export function createSnow(container, count = 34) {
  if (!container || reducedMotion.matches) return;
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const flake = document.createElement("i");
    flake.className = "snowflake";
    flake.style.setProperty("--left", `${(index * 47 + 13) % 100}%`);
    flake.style.setProperty("--size", `${2 + (index % 4)}px`);
    flake.style.setProperty("--opacity", `${.3 + (index % 6) * .1}`);
    flake.style.setProperty("--duration", `${8 + (index % 9)}s`);
    flake.style.setProperty("--delay", `${-(index % 17)}s`);
    fragment.append(flake);
  }
  container.append(fragment);
}

export function sparkleAt(container, x, y, count = 10) {
  if (!container || reducedMotion.matches) return;
  for (let index = 0; index < count; index += 1) {
    const sparkle = document.createElement("span");
    sparkle.className = "spark";
    sparkle.textContent = index % 3 === 0 ? "✦" : "✧";
    sparkle.style.setProperty("--left", `${x + Math.sin(index * 2.4) * 5}%`);
    sparkle.style.setProperty("--top", `${y + Math.cos(index * 2.1) * 5}%`);
    sparkle.style.setProperty("--size", `${11 + index % 8}px`);
    sparkle.style.setProperty("--delay", `${(index % 5) * 35}ms`);
    container.append(sparkle);
    sparkle.addEventListener("animationend", () => sparkle.remove(), { once: true });
  }
}

export function celebrateChristmasEve(calendarStage) {
  calendarStage?.classList.remove("christmas-eve");
  if (!calendarStage) return;
  void calendarStage.offsetWidth;
  calendarStage.classList.add("christmas-eve");
  window.setTimeout(() => calendarStage.classList.remove("christmas-eve"), 12000);
}

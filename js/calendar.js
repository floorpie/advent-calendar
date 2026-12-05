import { christmasFacts } from "./facts.js";
import { getDoorOrder, getOpenedDoors, isValidDoor, markDoorOpened } from "./storage.js";
import { celebrateChristmasEve, sparkleAt } from "./animations.js";

export function isDoorAvailable(day) {
  return isValidDoor(day);
}

export function getDoorColor(rowIndex, doorIndex) {
  return ["red", "green", "cream"][(rowIndex + doorIndex) % 3];
}

export class AdventCalendar {
  constructor({ layer, dialog, music, calendarStage, progressLabel, accessNote }) {
    this.layer = layer;
    this.dialog = dialog;
    this.music = music;
    this.calendarStage = calendarStage;
    this.progressLabel = progressLabel;
    this.accessNote = accessNote;
    this.opened = getOpenedDoors();
    this.doorOrder = getDoorOrder();
    this.selectedDoor = null;
    this.selectedFact = null;
    this.render();
    this.dialog.addEventListener("close", () => this.#onClose());
    this.dialog.addEventListener("click", (event) => {
      if (event.target === this.dialog) this.close();
    });
  }

  render() {
    this.layer.replaceChildren();
    const fragment = document.createDocumentFragment();
    const rowSizes = [1, 2, 3, 4, 4, 5, 5];
    let nextDoor = 0;
    const factsByDay = new Map(christmasFacts.map((fact) => [fact.day, fact]));
    rowSizes.forEach((rowSize, rowIndex) => {
      const row = document.createElement("div");
      row.className = "door-row";
      for (let index = 0; index < rowSize; index += 1) {
        const fact = factsByDay.get(this.doorOrder[nextDoor++]);
        const door = document.createElement("button");
        door.type = "button";
        door.className = `advent-door pocket-${getDoorColor(rowIndex, index)}`;
        door.dataset.day = String(fact.day);
        door.textContent = String(fact.day);
        door.setAttribute("aria-label", `Open door ${fact.day}: ${fact.title}`);
        if (this.opened.has(fact.day)) {
          door.classList.add("is-opened");
          door.setAttribute("aria-label", `Reopen door ${fact.day}: ${fact.title}. Already visited.`);
        }
        door.addEventListener("click", () => this.openDoor(fact.day, door));
        row.append(door);
      }
      fragment.append(row);
    });
    this.layer.append(fragment);
    this.#updateProgress();
  }

  openDoor(day, trigger = this.layer.querySelector(`[data-day="${day}"]`)) {
    if (!isDoorAvailable(day)) throw new RangeError(`Invalid advent door: ${day}`);
    const fact = christmasFacts.find((entry) => entry.day === day);
    if (!fact || !trigger) throw new Error(`Could not find advent door ${day}.`);
    this.music.stop();
    this.selectedDoor = trigger;
    this.selectedFact = fact;
    trigger.classList.remove("is-opening");
    void trigger.offsetWidth;
    trigger.classList.add("is-opening");
    const stageBounds = this.calendarStage.getBoundingClientRect();
    const doorBounds = trigger.getBoundingClientRect();
    const x = ((doorBounds.left + doorBounds.width / 2 - stageBounds.left) / stageBounds.width) * 100;
    const y = ((doorBounds.top + doorBounds.height / 2 - stageBounds.top) / stageBounds.height) * 100;
    sparkleAt(document.querySelector("#sparkles"), x, y, day === 24 ? 30 : 10);
    if (day === 24) celebrateChristmasEve(this.calendarStage);
    this.#showCard(fact);
    this.opened = markDoorOpened(day);
    this.#markOpened(day);
    this.#updateProgress();
    this.dialog.showModal();
    document.querySelector("#close-button").focus();
    this.music.play(fact.melodyId, { special: day === 24 }).catch((error) => {
      this.accessNote.textContent = `The tune could not play: ${error.message}`;
    });
    this.music.chime();
  }

  close() {
    if (this.dialog.open) this.dialog.close();
  }

  replaySelected() {
    if (!this.selectedFact) return;
    this.music.play(this.selectedFact.melodyId, { special: this.selectedFact.day === 24 }).catch((error) => {
      this.accessNote.textContent = `The tune could not play: ${error.message}`;
    });
  }

  reset() {
    this.opened = new Set();
    this.layer.querySelectorAll(".is-opened").forEach((door) => {
      door.classList.remove("is-opened");
      door.setAttribute("aria-label", `Open door ${door.dataset.day}: ${christmasFacts[Number(door.dataset.day) - 1].title}`);
    });
    this.#updateProgress();
  }

  #showCard(fact) {
    const title = document.querySelector("#card-title");
    document.querySelector("#card-kicker").textContent = `A surprise behind door ${fact.day}`;
    title.textContent = fact.day === 24 ? "A Christmas Eve Surprise!" : `Door ${fact.day}: ${fact.title}`;
    document.querySelector("#fact-text").textContent = fact.fact;
    document.querySelector("#card-story").textContent = fact.day === 24
      ? "The final little door holds one more reason to share a smile."
      : "A tiny piece of Christmas wonder, gathered just for you.";
    const specialMessage = document.querySelector("#special-message");
    specialMessage.hidden = fact.day !== 24;
    specialMessage.textContent = fact.day === 24
      ? "🎅 Merry Christmas!\n\nYou've discovered the final Christmas surprise!\n\nMay your Christmas be filled with laughter, kindness, wonderful memories and a little Christmas magic.\n\nRemember, the greatest Christmas gift is the happiness we share with others."
      : "";
    document.querySelector("#card-illustration").innerHTML = illustrationMarkup(fact.illustration);
    document.querySelector("#music-title").textContent = `A little tune: ${this.music.getMelodyName(fact.melodyId)}`;
    document.querySelector("#replay-button").setAttribute("aria-label", `Replay ${fact.title} melody`);
  }

  #markOpened(day) {
    const door = this.layer.querySelector(`[data-day="${day}"]`);
    door.classList.add("is-opened");
    door.setAttribute("aria-label", `Reopen door ${day}: ${christmasFacts[day - 1].title}. Already visited.`);
  }

  #updateProgress() {
    const count = this.opened.size;
    this.progressLabel.textContent = count
      ? `${count} of 24 surprises visited — every door is still open!`
      : "A world of 24 surprises awaits — every door is open!";
  }

  #onClose() {
    this.music.stop();
    this.calendarStage.classList.remove("christmas-eve");
    this.selectedDoor?.focus();
    this.selectedDoor = null;
    this.selectedFact = null;
  }
}

function illustrationMarkup(kind) {
  const shapes = {
    tree: '<path d="M125 8 99 50h16L85 82h80l-30-32h16z" fill="var(--cp-success)"/><path d="M119 82h14v12h-14z" fill="var(--cp-accent)"/><circle cx="125" cy="14" r="5" fill="var(--cp-warning)"/><circle cx="111" cy="53" r="3" fill="var(--cp-warning)"/><circle cx="140" cy="67" r="3" fill="var(--cp-accent)"/>',
    stocking: '<path d="M98 13h48v12h-7v30q0 17 19 22 15 7 3 18-21 17-44-2-12-9-8-27V25h-11z" fill="var(--cp-accent)" stroke="var(--cp-warning)" stroke-width="4"/>',
    cracker: '<path d="m88 47 18-14h40l18 14-18 15h-40z" fill="var(--cp-accent)" stroke="var(--cp-warning)" stroke-width="4"/><path d="m106 34 9 26m24-26-9 26" stroke="var(--cp-surface)" stroke-width="5"/>',
    reindeer: '<circle cx="126" cy="51" r="24" fill="var(--cp-success)"/><path d="m108 37-8-18m8 18L91 28m55 9 8-18m-8 18 17-9" fill="none" stroke="var(--cp-warning)" stroke-width="5"/><circle cx="153" cy="57" r="7" fill="var(--cp-accent)"/>',
    card: '<rect x="83" y="12" width="84" height="75" rx="3" fill="var(--cp-surface)" stroke="var(--cp-warning)" stroke-width="5"/><path d="m96 68 23-28 15 18 12-12 12 22z" fill="var(--cp-success)"/><circle cx="143" cy="31" r="8" fill="var(--cp-warning)"/>',
    globe: '<circle cx="125" cy="50" r="39" fill="var(--cp-link)" stroke="var(--cp-warning)" stroke-width="4"/><path d="M102 27q24 8 16 24t9 34m14-64q-10 17 4 25t-8 32M90 47h69M95 68h59" fill="none" stroke="var(--cp-surface)" stroke-width="4"/>',
    mistletoe: '<path d="M125 76Q97 48 90 23m35 53q28-28 34-53m-34 42q-8-33 1-55" fill="none" stroke="var(--cp-success)" stroke-width="5"/><ellipse cx="103" cy="34" rx="8" ry="15" transform="rotate(-45 103 34)" fill="var(--cp-success)"/><ellipse cx="149" cy="40" rx="8" ry="15" transform="rotate(45 149 40)" fill="var(--cp-success)"/><circle cx="122" cy="69" r="6" fill="var(--cp-surface)"/><circle cx="135" cy="72" r="6" fill="var(--cp-surface)"/>',
    santa: '<circle cx="125" cy="47" r="31" fill="var(--cp-accent)"/><path d="m98 31 27-25 28 26z" fill="var(--cp-accent)"/><circle cx="125" cy="9" r="7" fill="var(--cp-surface)"/><path d="M99 48q26 35 52 0-4 40-26 39T99 48" fill="var(--cp-surface)"/>',
    holly: '<path d="M126 51q-31-40-42 0 19-8 17 17 17-15 27 12 10-27 27-12-2-25 17-17-11-40-43 0" fill="var(--cp-success)" stroke="var(--cp-warning)" stroke-width="3"/><circle cx="119" cy="57" r="7" fill="var(--cp-accent)"/><circle cx="135" cy="60" r="7" fill="var(--cp-accent)"/>',
    pudding: '<path d="M86 45q39-27 78 0l-9 39H95z" fill="var(--cp-accent)"/><path d="M91 46q34-30 68 0-35 22-68 0" fill="var(--cp-warning)"/><circle cx="126" cy="36" r="5" fill="var(--cp-accent)"/>',
    calendar: '<rect x="88" y="12" width="75" height="78" rx="3" fill="var(--cp-accent)" stroke="var(--cp-warning)" stroke-width="4"/><path d="M88 31h75" stroke="var(--cp-surface)" stroke-width="5"/><path d="M104 44h15v15h-15zm26 0h15v15h-15zm-26 24h15v15h-15zm26 0h15v15h-15z" fill="var(--cp-surface)"/>',
    bells: '<path d="M93 70q10-11 10-31a22 22 0 0 1 44 0q0 20 10 31z" fill="var(--cp-warning)" stroke="var(--cp-accent)" stroke-width="4"/><path d="M117 77q8 17 16 0" fill="none" stroke="var(--cp-accent)" stroke-width="5"/>',
    candy: '<path d="M103 81V39a23 23 0 1 1 46 0" fill="none" stroke="var(--cp-surface)" stroke-width="19"/><path d="M103 64h18m28-45h-18m-28 13h18m28 13h-18" stroke="var(--cp-accent)" stroke-width="8"/>',
    market: '<path d="M88 44h75v43H88z" fill="var(--cp-bg-elevated)" stroke="var(--cp-warning)" stroke-width="4"/><path d="m82 45 12-30h63l12 30z" fill="var(--cp-accent)"/><path d="m96 15 6 30m22-30v30m22-30-5 30" stroke="var(--cp-surface)" stroke-width="5"/>',
    treat: '<path d="M95 52h60l-6 35h-48z" fill="var(--cp-accent)"/><path d="M98 51q25-23 51 0" fill="var(--cp-warning)"/><circle cx="125" cy="43" r="10" fill="var(--cp-success)"/>',
    carol: '<path d="M92 26q33-22 66 0v52q-33-22-66 0z" fill="var(--cp-surface)" stroke="var(--cp-warning)" stroke-width="4"/><path d="M125 27v51" stroke="var(--cp-accent)" stroke-width="4"/><path d="M102 45h14m-14 10h14m18-10h14m-14 10h14" stroke="var(--cp-success)" stroke-width="3"/>',
    pie: '<path d="M88 75q37-57 74 0-37 18-74 0" fill="var(--cp-warning)" stroke="var(--cp-accent)" stroke-width="4"/><path d="m99 70 12-15 10 14 13-16 13 17" fill="none" stroke="var(--cp-bg-elevated)" stroke-width="5"/>',
    victorian: '<path d="M90 79V37l35-27 36 27v42z" fill="var(--cp-accent)" stroke="var(--cp-warning)" stroke-width="3"/><path d="m82 39 43-34 45 34" fill="none" stroke="var(--cp-surface)" stroke-width="8"/><rect x="118" y="50" width="16" height="29" fill="var(--cp-warning)"/>',
    star: '<path d="m125 8 11 30 32 1-25 19 9 31-27-19-27 19 9-31-25-19 32-1z" fill="var(--cp-warning)" stroke="var(--cp-accent)" stroke-width="3"/>',
    lights: '<path d="M88 24q37 44 74 0" fill="none" stroke="var(--cp-success)" stroke-width="5"/><circle cx="96" cy="34" r="7" fill="var(--cp-warning)"/><circle cx="112" cy="48" r="7" fill="var(--cp-accent)"/><circle cx="130" cy="49" r="7" fill="var(--cp-warning)"/><circle cx="148" cy="34" r="7" fill="var(--cp-link)"/>',
    nordic: '<path d="M86 80h78M94 80V43l31-27 32 27v37" fill="var(--cp-accent)" stroke="var(--cp-warning)" stroke-width="4"/><path d="M113 79V57a12 12 0 0 1 24 0v22" fill="var(--cp-surface)"/><path d="M125 12V2" stroke="var(--cp-warning)" stroke-width="5"/>',
    rudolph: '<circle cx="125" cy="50" r="28" fill="var(--cp-success)"/><path d="m105 31-11-18m11 18L89 23m56 8 11-18m-11 18 16-8" fill="none" stroke="var(--cp-warning)" stroke-width="5"/><circle cx="151" cy="56" r="7" fill="var(--cp-accent)"/>',
    eve: '<path d="M92 78q34-42 67 0" fill="none" stroke="var(--cp-warning)" stroke-width="5"/><path d="M124 75V19l12 18h-10" fill="var(--cp-accent)" stroke="var(--cp-warning)" stroke-width="3"/><path d="M124 19q-14 11 0 17 13-8 0-17" fill="var(--cp-warning)"/>',
    christmas: '<path d="m125 10 7 19 20 1-16 12 6 20-17-12-17 12 6-20-16-12 20-1z" fill="var(--cp-warning)"/><path d="M125 65v27" stroke="var(--cp-success)" stroke-width="5"/><circle cx="125" cy="76" r="28" fill="none" stroke="var(--cp-accent)" stroke-width="4"/>'
  };
  return `<svg viewBox="0 0 250 100" focusable="false">${shapes[kind] ?? shapes.star}</svg>`;
}

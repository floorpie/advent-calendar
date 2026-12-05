import test from "node:test";
import assert from "node:assert/strict";
import { getDoorColor, isDoorAvailable } from "../js/calendar.js";
import { createDoorOrder, getDoorOrder, getOpenedDoors, markDoorOpened, resetOpenedDoors } from "../js/storage.js";
import { christmasFacts } from "../js/facts.js";
import { melodies, MusicPlayer } from "../js/music.js";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
}

globalThis.localStorage = memoryStorage();
let scheduledTimerCount = 0;
const activeTimers = new Set();
const scheduledTimerDelays = [];
globalThis.window = {
  dispatchEvent() {},
  setTimeout(_callback, delay) {
    scheduledTimerCount += 1;
    scheduledTimerDelays.push(delay);
    const timerId = scheduledTimerCount;
    activeTimers.add(timerId);
    return timerId;
  },
  clearTimeout(timerId) { activeTimers.delete(timerId); }
};
globalThis.CustomEvent = class CustomEvent { constructor(type, options) { this.type = type; this.detail = options?.detail; } };
let pendingAudioPlay = null;
const audioInstances = [];
globalThis.Audio = class TestAudio {
  constructor(src) {
    this.src = src;
    this.paused = true;
    this.currentTime = 0;
    this.playCount = 0;
    audioInstances.push(this);
  }
  play() {
    this.playCount += 1;
    this.paused = false;
    return pendingAudioPlay ?? Promise.resolve();
  }
  pause() { this.paused = true; }
};

test("exactly 24 unique doors are always available, including door 24", () => {
  assert.equal(christmasFacts.length, 24);
  assert.deepEqual(christmasFacts.map(({ day }) => day), Array.from({ length: 24 }, (_, index) => index + 1));
  assert.equal(new Set(christmasFacts.map(({ day }) => day)).size, 24);
  for (let day = 1; day <= 24; day += 1) assert.equal(isDoorAvailable(day), true);
  for (const invalid of [0, 25, 1.5, "24"]) assert.equal(isDoorAvailable(invalid), false);
});

test("every door has a complete fact and a distinct, attributed local recording", () => {
  const melodyIds = christmasFacts.map(({ melodyId }) => melodyId);
  assert.equal(new Set(melodyIds).size, 24);
  assert.equal(Object.keys(melodies).length, 24);
  assert.equal(new Set(Object.values(melodies).map(({ name }) => name)).size, 24);
  assert.equal(new Set(Object.values(melodies).map(({ src }) => src)).size, 24);
  for (const entry of christmasFacts) {
    const track = melodies[entry.melodyId];
    assert.ok(track, `Missing recording for door ${entry.day}`);
    assert.ok(track.name, `Missing carol name for door ${entry.day}`);
    assert.ok(track.author, `Missing recording artist for door ${entry.day}`);
    assert.match(track.license, /^CC BY(?:-SA)? \d(?:\.\d)?$/);
    assert.match(track.licenseUrl, /^https:\/\/creativecommons\.org\/licenses\//);
    assert.match(track.sourceUrl, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.match(track.src, /^\.\/assets\/sounds\/[\w-]+\.(?:mp3|ogg|oga)$/);
    const audioPath = fileURLToPath(new URL(`../${track.src}`, import.meta.url));
    const audio = readFileSync(audioPath);
    assert.ok(statSync(audioPath).size > 1024, `Recording for door ${entry.day} is empty`);
    if (track.src.endsWith(".mp3")) {
      assert.ok(audio.subarray(0, 3).toString() === "ID3" || (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0), `Door ${entry.day} is not an MP3`);
    } else {
      assert.equal(audio.subarray(0, 4).toString(), "OggS", `Door ${entry.day} is not an Ogg audio file`);
    }
    const wordCount = entry.fact.trim().split(/\s+/).length;
    assert.ok(wordCount >= 25 && wordCount <= 60, `Door ${entry.day} has ${wordCount} words`);
  }
});

test("availability is independent of date and door-opening order", () => {
  const dates = ["2026-01-01", "2026-07-14", "2026-12-24"];
  for (const date of dates) {
    const realDate = globalThis.Date;
    globalThis.Date = class extends realDate { constructor() { super(date); } };
    for (const day of [24, 7, 1, 24]) assert.equal(isDoorAvailable(day), true);
    globalThis.Date = realDate;
  }
});

test("door positions use a complete shuffled order and preserve it across reloads", () => {
  const shuffled = createDoorOrder(() => 0);
  assert.equal(shuffled.length, 24);
  assert.equal(new Set(shuffled).size, 24);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), Array.from({ length: 24 }, (_, index) => index + 1));
  assert.notDeepEqual(shuffled, Array.from({ length: 24 }, (_, index) => index + 1));

  const storedOrder = getDoorOrder();
  assert.deepEqual(getDoorOrder(), storedOrder);
  assert.equal(new Set(storedOrder).size, 24);
  assert.deepEqual([...storedOrder].sort((a, b) => a - b), Array.from({ length: 24 }, (_, index) => index + 1));
});

test("tree door colours alternate across horizontal and diagonal neighbours", () => {
  const rowSizes = [1, 2, 3, 4, 4, 5, 5];
  const rows = rowSizes.map((size, rowIndex) =>
    Array.from({ length: size }, (_, doorIndex) => getDoorColor(rowIndex, doorIndex))
  );
  const spacing = 1.1;

  rows.forEach((row, rowIndex) => {
    for (let doorIndex = 1; doorIndex < row.length; doorIndex += 1) {
      assert.notEqual(row[doorIndex], row[doorIndex - 1]);
    }

    if (rowIndex === 0) return;
    const previous = rows[rowIndex - 1];
    const previousCentres = previous.map((_, index) => (index - (previous.length - 1) / 2) * spacing);
    const currentCentres = row.map((_, index) => (index - (row.length - 1) / 2) * spacing);
    currentCentres.forEach((centre, doorIndex) => {
      previousCentres.forEach((previousCentre, previousIndex) => {
        if (Math.abs(centre - previousCentre) < 1) {
          assert.notEqual(row[doorIndex], previous[previousIndex]);
        }
      });
    });
  });
});

test("opened doors persist and may be reopened without removing availability", () => {
  markDoorOpened(24);
  markDoorOpened(3);
  assert.deepEqual([...getOpenedDoors()], [3, 24]);
  assert.equal(isDoorAvailable(24), true);
  markDoorOpened(24);
  assert.deepEqual([...getOpenedDoors()], [3, 24]);
});

test("reset clears progress only and leaves all doors available", () => {
  localStorage.setItem("magical-advent-muted-v1", "true");
  const doorOrder = [...Array(24)].map((_, index) => 24 - index);
  localStorage.setItem("magical-advent-door-order-v1", JSON.stringify(doorOrder));
  markDoorOpened(8);
  assert.deepEqual([...resetOpenedDoors()], []);
  assert.deepEqual([...getOpenedDoors()], []);
  assert.deepEqual(getDoorOrder(), doorOrder);
  assert.equal(localStorage.getItem("magical-advent-muted-v1"), "true");
  for (let day = 1; day <= 24; day += 1) assert.equal(isDoorAvailable(day), true);
});

test("audio playback stops the previous track, supports replay and respects mute", async () => {
  localStorage.setItem("magical-advent-muted-v1", "false");
  const player = new MusicPlayer();
  const firstMelody = christmasFacts[0].melodyId;
  const secondMelody = christmasFacts[1].melodyId;

  await player.play(firstMelody);
  const firstAudio = audioInstances.at(-1);
  assert.equal(firstAudio.src, melodies[firstMelody].src);
  assert.equal(firstAudio.playCount, 1);
  assert.equal(scheduledTimerDelays.at(-1), 20000);
  await player.play(secondMelody);
  const secondAudio = audioInstances.at(-1);
  assert.equal(firstAudio.paused, true);
  const finalMelody = christmasFacts[23].melodyId;
  await player.play(finalMelody, { special: true });
  assert.equal(secondAudio.paused, true);
  assert.equal(audioInstances.at(-1).src, melodies[finalMelody].src);
  assert.equal(scheduledTimerDelays.at(-1), 25000);

  await player.toggleMute();
  assert.equal(player.muted, true);
  assert.equal(audioInstances.at(-1).paused, true);
  const countWhenMuted = audioInstances.length;
  await player.play(firstMelody);
  assert.equal(audioInstances.length, countWhenMuted);
  await player.toggleMute();
  assert.equal(player.muted, false);
  await player.play(firstMelody);
  assert.equal(audioInstances.at(-1).playCount, 1);
  player.stop();
  assert.equal(activeTimers.size, 0);
});

test("stopping pending playback clears timers and ignores stale completions", async () => {
  localStorage.setItem("magical-advent-muted-v1", "false");
  let resolvePlayback;
  pendingAudioPlay = new Promise((resolve) => { resolvePlayback = resolve; });
  const player = new MusicPlayer();
  const scheduledBeforePlay = scheduledTimerCount;
  const playback = player.play(christmasFacts[0].melodyId);
  const audio = audioInstances.at(-1);
  player.stop();
  resolvePlayback();
  await playback;
  pendingAudioPlay = null;
  assert.equal(audio.paused, true);
  assert.equal(scheduledTimerCount, scheduledBeforePlay);

  let rejectPlayback;
  pendingAudioPlay = new Promise((_, reject) => { rejectPlayback = reject; });
  const stalePlayback = player.play(christmasFacts[0].melodyId);
  player.stop();
  rejectPlayback(new Error("Playback was stopped"));
  await assert.doesNotReject(stalePlayback);
  pendingAudioPlay = null;

  pendingAudioPlay = new Promise((_, reject) => { rejectPlayback = reject; });
  const currentPlayback = player.play(christmasFacts[0].melodyId);
  rejectPlayback(new Error("Audio load failed"));
  await assert.rejects(currentPlayback, /Audio load failed/);
  pendingAudioPlay = null;
});

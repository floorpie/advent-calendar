import { AdventCalendar } from "./calendar.js";
import { createSnow } from "./animations.js";
import { melodies, MusicPlayer } from "./music.js";
import { resetOpenedDoors } from "./storage.js";

const muteButton = document.querySelector("#mute-button");
const dialog = document.querySelector("#surprise-dialog");
const accessNote = document.querySelector("#access-note");

window.addEventListener("app-storage-error", () => {
  accessNote.textContent = "Progress could not be saved in this browser, but you can still explore every surprise.";
});

const music = new MusicPlayer((muted) => {
  muteButton.textContent = muted ? "♫ Sound: off" : "♫ Sound: on";
  muteButton.setAttribute("aria-pressed", String(muted));
});
const calendar = new AdventCalendar({
  layer: document.querySelector("#door-layer"),
  dialog,
  music,
  calendarStage: document.querySelector("#calendar-stage"),
  progressLabel: document.querySelector("#progress-label"),
  accessNote
});

createSnow(document.querySelector("#snow"));
renderMusicCredits(document.querySelector("#music-credits-list"));
muteButton.textContent = music.muted ? "♫ Sound: off" : "♫ Sound: on";
muteButton.setAttribute("aria-pressed", String(music.muted));
muteButton.addEventListener("click", () => music.toggleMute());
document.querySelector("#close-button").addEventListener("click", () => calendar.close());
document.querySelector("#replay-button").addEventListener("click", () => calendar.replaySelected());
document.querySelector("#reset-button").addEventListener("click", () => {
  if (!window.confirm("Clear your visited stars? Every door will remain open to explore.")) return;
  resetOpenedDoors();
  calendar.reset();
  accessNote.textContent = "Your stars have been cleared. Every surprise is still ready to open!";
});
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  calendar.close();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dialog.open) calendar.close();
});

function renderMusicCredits(list) {
  for (const track of Object.values(melodies)) {
    const item = document.createElement("li");
    const source = document.createElement("a");
    const license = document.createElement("a");
    const authorPunctuation = track.author.endsWith(".") ? "" : ".";
    item.append(document.createTextNode(`${track.name} — ${track.author}${authorPunctuation} `));
    source.href = track.sourceUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = "Recording source";
    license.href = track.licenseUrl;
    license.target = "_blank";
    license.rel = "noopener noreferrer";
    license.textContent = track.license;
    item.append(source, document.createTextNode(" · "), license);
    list.append(item);
  }
}

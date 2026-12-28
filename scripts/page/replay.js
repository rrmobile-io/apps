// Plays a recording to its end, in a box of the size of the device's screen, scaled to its place.
/* global rrmobileConverter, rrwebReplay */

const face = (family, file, style = "normal", weight = "100 900") =>
  `@font-face { font-family: "${family}"; font-style: ${style}; font-weight: ${weight}; ` +
  `src: url("${location.origin}/${file}.woff2") format("woff2"); }`;
/** The fonts of Android, which a browser does not have. */
const FONTS = [
  face("Roboto", "roboto"),
  face("Roboto", "roboto-italic", "italic"),
  face("Noto Serif", "noto-serif"),
  face("Noto Serif", "noto-serif-italic", "italic"),
  face("Dancing Script", "dancing-script", "normal", "400 700"),
];

/** Puts the last screen of a recording into `root`, and says how large it is. */
async function last(root, key, which) {
  const answer = await fetch(`/recording?${new URLSearchParams({ key, which })}`);
  if (!answer.ok) throw new Error((await answer.json()).error);
  const events = rrmobileConverter.convertEvents(
    (await answer.text()).trim().split("\n").map(JSON.parse),
  );
  const { width, height } = events.find((one) => one.type === 4).data;
  const player = new rrwebReplay.Replayer(events, {
    root,
    insertStyleRules: FONTS,
    mouseTail: false,
    showWarning: false,
  });
  // A little past the end: at exactly the end the last event is left out.
  player.pause(player.getMetaData().totalTime + 100);
  return { width, height };
}

const layer = (className, parent) => {
  const element = document.createElement("div");
  element.className = className;
  parent.append(element);
  return element;
};

/** Gives the stage the size of the device's screen, and scales it to its place. */
function fit(place, stage, { width, height }) {
  stage.style.width = `${width}px`;
  stage.style.height = `${height}px`;
  place.style.aspectRatio = `${width} / ${height}`;
  new ResizeObserver(() => {
    stage.style.transform = `scale(${place.clientWidth / width})`;
  }).observe(place);
}

/**
 * @param place the element to fill. Its width is given, and its height follows.
 * @param boxes what to outline: left, top, width and height of each
 */
export async function play(place, key, which, boxes) {
  place.replaceChildren();
  const stage = layer("stage", place);
  fit(place, stage, await last(stage, key, which));
  for (const [left, top, w, h] of boxes) {
    const box = layer(`box ${which}`, stage);
    Object.assign(box.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${w}px`,
      height: `${h}px`,
    });
  }
}

/**
 * Shows where the new replay differs from the real screen or from the approved replay. The browser
 * takes one layer from the other, and the filter in index.html colors what is left.
 *
 * @param picture the address of the real screen, or null. It is shown faintly behind the result
 * @param approved whether to compare with the approved replay, not with the real screen
 */
export async function differ(place, key, { picture, approved }) {
  place.replaceChildren();
  const stage = layer("stage", place);
  const image = () => Object.assign(document.createElement("img"), { src: picture, alt: "" });
  if (picture) layer("behind", stage).append(image());
  // One renderer draws both replays, so there every difference is a real one.
  const both = layer(approved ? "difference exact" : "difference", stage);
  const [now, other] = [layer("layer", both), layer("layer", both)];
  if (!approved) other.append(image());
  const [size] = await Promise.all([last(now, key, "now"), approved && last(other, key, "before")]);
  fit(place, stage, size);
}

import { desktopArea, desktopIcons } from "../core/dom.js";
import { openMarkdownWindow } from "./windows.js";

const originalOrder = Array.from(desktopIcons);
const isTouchPrimary = () => window.matchMedia("(pointer: coarse)").matches;

function clearSelectedIcons() {
  desktopIcons.forEach((icon) => {
    icon.classList.remove("is-selected");
  });
}

export function initDesktopIcons() {
  desktopIcons.forEach((icon) => {
    icon.addEventListener("click", (event) => {
      event.stopPropagation();

      if (isTouchPrimary()) {
        clearSelectedIcons();
        openMarkdownWindow(icon.dataset.file, icon.dataset.title);
        return;
      }

      clearSelectedIcons();
      icon.classList.add("is-selected");
    });

    icon.addEventListener("dblclick", () => {
      clearSelectedIcons();
      openMarkdownWindow(icon.dataset.file, icon.dataset.title);
    });

    icon.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        clearSelectedIcons();
        openMarkdownWindow(icon.dataset.file, icon.dataset.title);
      }
    });
  });

  document.addEventListener("click", () => {
    clearSelectedIcons();
  });
}

export function sortDesktopIcons(mode) {
  if (!desktopArea) {
    return;
  }

  const icons = Array.from(desktopArea.querySelectorAll(".icon"));
  let sorted = icons;

  if (mode === "name") {
    sorted = icons.sort((first, second) => {
      return (first.dataset.title || "").localeCompare(second.dataset.title || "");
    });
  } else if (mode === "default") {
    sorted = originalOrder.filter((icon) => desktopArea.contains(icon));
  }

  sorted.forEach((icon) => {
    desktopArea.appendChild(icon);
  });
}

export function setDesktopIconSize(size) {
  if (!desktopArea) {
    return;
  }

  desktopArea.classList.remove("desktop--small", "desktop--large");

  if (size === "small") {
    desktopArea.classList.add("desktop--small");
  } else if (size === "large") {
    desktopArea.classList.add("desktop--large");
  }
}

export function refreshDesktopIcons() {
  if (!desktopArea) {
    return;
  }

  desktopArea.classList.remove("is-refreshing");
  void desktopArea.offsetWidth;
  desktopArea.classList.add("is-refreshing");
  window.setTimeout(() => {
    desktopArea.classList.remove("is-refreshing");
  }, 180);
}

import { getAppMeta } from "../core/apps.js";
import {
  startButton,
  startMenu,
  startMenuAppLinks,
  startMenuSearchForm,
  startMenuSearchInput,
  startMenuSysLinks,
} from "../core/dom.js";
import { closeTrayFlyout } from "./tray.js";
import { openMarkdownWindow } from "./windows.js";

function closeStartMenu() {
  if (!startMenu) {
    return;
  }

  startMenu.classList.add("hidden");
  if (startMenuSearchInput) {
    startMenuSearchInput.value = "";
    filterStartApps("");
  }
}

function filterStartApps(rawQuery) {
  const query = rawQuery.trim().toLowerCase();
  let visibleCount = 0;

  startMenuAppLinks.forEach((link) => {
    const item = link.closest("li");
    if (!item) {
      return;
    }

    const isSearchOnly = item.dataset.searchOnly === "true";
    const meta = getAppMeta(link.dataset.file, link.dataset.title);
    const haystack = `${link.textContent} ${link.dataset.title || ""} ${meta.keywords}`.toLowerCase();
    const matches = isSearchOnly
      ? Boolean(query) && haystack.includes(query)
      : !query || haystack.includes(query);

    item.classList.toggle("hidden", !matches);
    if (matches) {
      visibleCount += 1;
    }
  });

  const emptyState = document.getElementById("start-search-empty");
  if (emptyState) {
    emptyState.classList.toggle("hidden", visibleCount > 0);
  }
}

export function initStartMenu() {
  if (!startButton || !startMenu) {
    return;
  }

  startButton.addEventListener("click", (event) => {
    event.stopPropagation();
    closeTrayFlyout();
    const willOpen = startMenu.classList.contains("hidden");
    startMenu.classList.toggle("hidden");

    if (willOpen && startMenuSearchInput) {
      startMenuSearchInput.value = "";
      filterStartApps("");
    }
  });

  startButton.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      startButton.click();
    }
  });

  startMenuAppLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openMarkdownWindow(link.dataset.file, link.dataset.title);
      closeStartMenu();
    });
  });

  startMenuSysLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openMarkdownWindow(link.dataset.file, link.dataset.title);
      closeStartMenu();
    });
  });

  if (startMenuSearchInput) {
    startMenuSearchInput.addEventListener("input", (event) => {
      filterStartApps(event.target.value);
    });
  }

  if (startMenuSearchForm) {
    startMenuSearchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const firstMatch = Array.from(startMenuAppLinks).find((link) => {
        const item = link.closest("li");
        return item && !item.classList.contains("hidden");
      });

      if (firstMatch) {
        openMarkdownWindow(firstMatch.dataset.file, firstMatch.dataset.title);
        closeStartMenu();
      }
    });
  }

  document.addEventListener("click", () => {
    closeStartMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !startMenu.classList.contains("hidden")) {
      closeStartMenu();
    }
  });

  startMenu.addEventListener("click", (event) => {
    event.stopPropagation();
  });
}

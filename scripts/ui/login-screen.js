import { getAppBySlug } from "../core/apps.js";
import {
  lockScreenLink,
  loginEnterButton,
  loginScreen,
  startMenu,
} from "../core/dom.js";

const SESSION_KEY = "win7_logged_in";

export function initLoginScreen() {
  if (!loginScreen || !loginEnterButton) {
    return;
  }

  const initialHashApp = getAppBySlug(window.location.hash.replace(/^#/, ""));
  let alreadyLoggedIn = false;

  try {
    alreadyLoggedIn = window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    alreadyLoggedIn = false;
  }

  if (alreadyLoggedIn || initialHashApp) {
    hideLoginScreen({ persist: true });
  }

  loginEnterButton.addEventListener("click", () => {
    hideLoginScreen({ persist: true });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !loginScreen.classList.contains("hidden")) {
      hideLoginScreen({ persist: true });
    }
  });

  if (lockScreenLink) {
    lockScreenLink.addEventListener("click", (event) => {
      event.preventDefault();
      showLoginScreen();
      if (startMenu) {
        startMenu.classList.add("hidden");
      }
    });
  }
}

function showLoginScreen() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }

  loginScreen.classList.remove("hidden");
  loginScreen.setAttribute("aria-hidden", "false");
}

function hideLoginScreen({ persist = false } = {}) {
  if (persist) {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }

  loginScreen.classList.add("hidden");
  loginScreen.setAttribute("aria-hidden", "true");
}

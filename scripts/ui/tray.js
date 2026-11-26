import {
  batteryIconElement,
  batteryTrayButton,
  clockElement,
  startMenu,
  trayFlyout,
} from "../core/dom.js";

let activeFlyoutType = "";
let calendarCursor = new Date();
let volumeLevel = 72;
let batteryState = {
  percent: 100,
  charging: true,
  live: false,
};

export function initTray() {
  initLiveBattery();

  if (!trayFlyout) {
    return;
  }

  if (clockElement) {
    clockElement.addEventListener("click", (event) => {
      event.stopPropagation();
      calendarCursor = new Date();
      toggleFlyout("clock");
    });
  }

  document.querySelectorAll(".tray-item[data-flyout]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleFlyout(button.dataset.flyout);
    });
  });

  trayFlyout.addEventListener("click", (event) => {
    event.stopPropagation();

    const navButton = event.target.closest("[data-cal-nav]");
    if (navButton) {
      const delta = Number(navButton.dataset.calNav);
      calendarCursor = new Date(
        calendarCursor.getFullYear(),
        calendarCursor.getMonth() + delta,
        1
      );
      renderFlyout("clock");
    }
  });

  trayFlyout.addEventListener("input", (event) => {
    if (event.target.id === "tray-volume-range") {
      volumeLevel = Number(event.target.value);
      const label = trayFlyout.querySelector("[data-volume-value]");
      if (label) {
        label.textContent = `${volumeLevel}%`;
      }
    }
  });

  document.addEventListener("click", () => {
    closeTrayFlyout();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeTrayFlyout();
    }
  });

  window.setInterval(() => {
    if (activeFlyoutType === "clock" && !trayFlyout.classList.contains("hidden")) {
      const timeEl = trayFlyout.querySelector("[data-flyout-time]");
      if (timeEl) {
        timeEl.textContent = formatLiveClock();
      }
    }
  }, 1000);
}

export function closeTrayFlyout() {
  if (!trayFlyout) {
    return;
  }

  activeFlyoutType = "";
  trayFlyout.classList.add("hidden");
  trayFlyout.setAttribute("aria-hidden", "true");
  document.querySelectorAll(".tray-item.is-active, .clock.is-active").forEach((el) => {
    el.classList.remove("is-active");
  });
}

function toggleFlyout(type) {
  if (startMenu) {
    startMenu.classList.add("hidden");
  }

  if (activeFlyoutType === type && !trayFlyout.classList.contains("hidden")) {
    closeTrayFlyout();
    return;
  }

  activeFlyoutType = type;
  renderFlyout(type);
  trayFlyout.classList.remove("hidden");
  trayFlyout.setAttribute("aria-hidden", "false");

  document.querySelectorAll(".tray-item.is-active, .clock.is-active").forEach((el) => {
    el.classList.remove("is-active");
  });

  if (type === "clock" && clockElement) {
    clockElement.classList.add("is-active");
  } else {
    const activeBtn = document.querySelector(`.tray-item[data-flyout="${type}"]`);
    if (activeBtn) {
      activeBtn.classList.add("is-active");
    }
  }
}

function renderFlyout(type) {
  if (type === "clock") {
    trayFlyout.innerHTML = buildClockCalendarHtml();
    return;
  }

  if (type === "battery") {
    const statusText = batteryState.charging
      ? `${batteryState.percent}% available (plugged in)`
      : `${batteryState.percent}% remaining`;
    const sourceNote = batteryState.live
      ? "Reading live device battery via browser Battery API."
      : "Power plan: Balanced (simulated Windows 7 power meter).";

    trayFlyout.innerHTML = `
      <div class="tray-card">
        <div class="tray-card-header">
          <strong>Battery Status</strong>
        </div>
        <div class="tray-meter-bar">
          <div class="tray-meter-fill" style="width: ${batteryState.percent}%"></div>
        </div>
        <p class="tray-card-primary">${statusText}</p>
        <p class="tray-card-sub">${sourceNote}</p>
      </div>
    `;
    return;
  }

  if (type === "network") {
    const online = navigator.onLine !== false;
    trayFlyout.innerHTML = `
      <div class="tray-card">
        <div class="tray-card-header">
          <strong>Network</strong>
        </div>
        <p class="tray-card-primary">${online ? "Connected — Internet access" : "Offline — Local cache only"}</p>
        <p class="tray-card-sub">Static GitHub Pages delivery · Zero backend required</p>
      </div>
    `;
    return;
  }

  if (type === "volume") {
    trayFlyout.innerHTML = `
      <div class="tray-card tray-card--volume">
        <div class="tray-card-header">
          <strong>Speakers</strong>
          <span data-volume-value>${volumeLevel}%</span>
        </div>
        <input
          id="tray-volume-range"
          type="range"
          min="0"
          max="100"
          value="${volumeLevel}"
          aria-label="Volume level"
        />
        <p class="tray-card-sub">Desktop audio mixer (visual)</p>
      </div>
    `;
    return;
  }

  if (type === "action") {
    trayFlyout.innerHTML = `
      <div class="tray-card">
        <div class="tray-card-header">
          <strong>Action Center</strong>
        </div>
        <p class="tray-card-primary">No current issues detected</p>
        <p class="tray-card-sub">Static portfolio healthy · Open to research &amp; engineering collaborations.</p>
      </div>
    `;
    return;
  }

  trayFlyout.innerHTML = `
    <div class="tray-card">
      <div class="tray-card-header">
        <strong>Notification Icons</strong>
      </div>
      <p class="tray-card-sub">All active status icons are pinned to the taskbar.</p>
    </div>
  `;
}

function formatLiveClock() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function buildClockCalendarHtml() {
  const today = new Date();
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const monthLabel = calendarCursor.toLocaleDateString([], {
    month: "long",
    year: "numeric",
  });
  const fullDate = today.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells = [];

  for (let i = firstDayOfWeek - 1; i >= 0; i -= 1) {
    cells.push(`<span class="cal-day cal-day--muted">${daysInPrevMonth - i}</span>`);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const isToday =
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear();
    cells.push(
      `<span class="cal-day ${isToday ? "cal-day--today" : ""}">${day}</span>`
    );
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= trailing; day += 1) {
    cells.push(`<span class="cal-day cal-day--muted">${day}</span>`);
  }

  return `
    <div class="tray-card tray-card--clock">
      <div class="clock-flyout-header">
        <div class="clock-flyout-time" data-flyout-time>${formatLiveClock()}</div>
        <div class="clock-flyout-date">${fullDate}</div>
      </div>
      <div class="cal-nav">
        <button type="button" class="cal-nav-btn" data-cal-nav="-1" aria-label="Previous month">&lsaquo;</button>
        <span class="cal-month-label">${monthLabel}</span>
        <button type="button" class="cal-nav-btn" data-cal-nav="1" aria-label="Next month">&rsaquo;</button>
      </div>
      <div class="cal-grid cal-weekdays">
        <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
      </div>
      <div class="cal-grid cal-days">${cells.join("")}</div>
    </div>
  `;
}

function initLiveBattery() {
  applyBatteryVisual(1, true, false);

  if (typeof navigator.getBattery !== "function") {
    return;
  }

  navigator
    .getBattery()
    .then((battery) => {
      const sync = () => {
        applyBatteryVisual(battery.level, battery.charging, true);
      };

      sync();
      battery.addEventListener("levelchange", sync);
      battery.addEventListener("chargingchange", sync);
    })
    .catch(() => {
      // Keep clean plugged-in default
    });
}

function applyBatteryVisual(level, charging, live) {
  const clamped = Math.min(Math.max(Number(level) || 0, 0), 1);
  const percent = Math.round(clamped * 100);
  batteryState = { percent, charging: Boolean(charging), live };

  if (batteryIconElement) {
    const frameIndex = charging
      ? 33 + Math.round(clamped * 9)
      : Math.round(clamped * 8);
    batteryIconElement.style.backgroundPosition = `-${frameIndex * 16}px 0`;
  }

  if (batteryTrayButton) {
    const label = charging
      ? `${percent}% available (plugged in)`
      : `${percent}% remaining`;
    batteryTrayButton.title = label;
    batteryTrayButton.setAttribute("aria-label", `Battery: ${label}`);
  }
}

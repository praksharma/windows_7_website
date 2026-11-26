const STORAGE_KEY = "win7_wallpaper";

export const WALLPAPERS = [
  {
    id: "win7-default",
    name: "Windows 7 Harmony",
    kind: "image",
    src: "assets/wall.jpg",
    fallbackGlass: "rgba(20, 74, 132, 0.36)",
  },
  {
    id: "vista-aurora",
    name: "Vista Aurora",
    kind: "image",
    src: "assets/windows_vista_ultimate_logon_screen.png",
    fallbackGlass: "rgba(18, 86, 102, 0.36)",
  },
  {
    id: "aero-midnight",
    name: "Aero Midnight",
    kind: "gradient",
    background:
      "radial-gradient(circle at 22% 24%, #2d6fb8 0%, #102a52 48%, #071225 100%)",
    glassColor: "rgba(18, 44, 82, 0.42)",
  },
  {
    id: "aero-emerald",
    name: "Aero Emerald Glass",
    kind: "gradient",
    background:
      "radial-gradient(circle at 75% 22%, #49c6b7 0%, #17697a 46%, #0b2c3d 100%)",
    glassColor: "rgba(16, 82, 92, 0.4)",
  },
];

let currentWallpaperId = "win7-default";

export function updateGlassColorFromWallpaper(wallpaperPath, fallbackColor) {
  const image = new Image();

  image.crossOrigin = "anonymous";
  image.src = wallpaperPath;

  image.onload = () => {
    try {
      const colorThief = new ColorThief();
      const [red, green, blue] = colorThief.getColor(image);
      const glassColor = `rgba(${red}, ${green}, ${blue}, 0.35)`;
      document.documentElement.style.setProperty("--glass-color", glassColor);
    } catch {
      if (fallbackColor) {
        document.documentElement.style.setProperty("--glass-color", fallbackColor);
      }
    }
  };
}

export function getCurrentWallpaperId() {
  return currentWallpaperId;
}

export function applyWallpaper(wallpaperId, { persist = true } = {}) {
  const preset = WALLPAPERS.find((item) => item.id === wallpaperId) || WALLPAPERS[0];
  currentWallpaperId = preset.id;

  if (preset.kind === "image") {
    document.body.style.background = `url("${preset.src}") no-repeat center center fixed`;
    document.body.style.backgroundSize = "cover";
    updateGlassColorFromWallpaper(preset.src, preset.fallbackGlass);
  } else {
    document.body.style.background = preset.background;
    document.body.style.backgroundSize = "cover";
    document.documentElement.style.setProperty("--glass-color", preset.glassColor);
  }

  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, preset.id);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  document.querySelectorAll(".personalize-card[data-wallpaper]").forEach((card) => {
    const isActive = card.dataset.wallpaper === preset.id;
    card.classList.toggle("is-selected", isActive);
    card.setAttribute("aria-pressed", String(isActive));
  });
}

export function initWallpaper() {
  let savedId = "win7-default";

  try {
    savedId = window.localStorage.getItem(STORAGE_KEY) || "win7-default";
  } catch {
    savedId = "win7-default";
  }

  applyWallpaper(savedId, { persist: false });
}

export const APP_REGISTRY = {
  "about.md": {
    file: "about.md",
    slug: "about",
    title: "About Me",
    icon: "assets/icon-about.png",
    type: "about",
    keywords: "bio profile ukaea fusion swansea pinns research",
  },
  cv: {
    file: "cv",
    slug: "cv",
    title: "Curriculum Vitae",
    icon: "assets/icon-cv.png",
    type: "cv",
    keywords: "resume education phd experience skills publications documents",
  },
  "projects.md": {
    file: "projects.md",
    slug: "projects",
    title: "Projects",
    icon: "assets/icon-projects.png",
    type: "markdown",
    keywords: "code software github repos portfolio",
  },
  "teaching.md": {
    file: "teaching.md",
    slug: "teaching",
    title: "Teaching",
    icon: "assets/icon-teaching.png",
    type: "markdown",
    keywords: "courses modules labs swansea matlab solidworks ansys",
  },
  "miscellaneous.md": {
    file: "miscellaneous.md",
    slug: "miscellaneous",
    title: "Miscellaneous",
    icon: "assets/icon-misc.png",
    type: "markdown",
    keywords: "awards honors reviewer conferences presentations scholarships",
  },
  "contact.md": {
    file: "contact.md",
    slug: "contact",
    title: "Contact",
    icon: "assets/icon-contact.png",
    type: "markdown",
    keywords: "email mail social links reach out",
  },
  "app:system": {
    file: "app:system",
    slug: "system",
    title: "System",
    icon: "assets/icon-system.png",
    type: "system",
    virtual: true,
    keywords: "computer specs resolution about os system properties",
  },
  "app:personalize": {
    file: "app:personalize",
    slug: "personalize",
    title: "Personalization",
    icon: "assets/icon-system.png",
    type: "personalize",
    virtual: true,
    keywords: "wallpaper theme aero glass color background control panel pictures",
  },
  "app:winver": {
    file: "app:winver",
    slug: "winver",
    title: "About Windows",
    icon: "assets/win7-flag.svg",
    type: "winver",
    virtual: true,
    keywords: "winver about windows version build service pack sp1 os",
  },
};

export function getAppMeta(file, fallbackTitle = "") {
  if (file && APP_REGISTRY[file]) {
    return APP_REGISTRY[file];
  }

  return {
    file,
    slug: (file || "").replace(/\.md$/i, "").replace(/^app:/, ""),
    title: fallbackTitle || file || "Window",
    icon: "assets/icon-projects.png",
    type: "markdown",
    virtual: false,
    keywords: "",
  };
}

export function getAppBySlug(slug) {
  const normalized = (slug || "").trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  return (
    Object.values(APP_REGISTRY).find((app) => {
      return app.slug === normalized || app.file.toLowerCase() === normalized;
    }) || null
  );
}

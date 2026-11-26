function stripQuotes(value) {
  const trimmed = value.trim();

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

export function parseCvYaml(rawText) {
  const sections = [];
  let currentSection = null;
  let currentEntry = null;
  let currentListKey = null;

  const lines = rawText.replace(/\r\n/g, "\n").split("\n");

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith("#")) {
      continue;
    }

    const indent = rawLine.match(/^ */)[0].length;
    const trimmed = rawLine.trim();

    if (indent === 0 && trimmed.startsWith("- ")) {
      currentSection = { title: "", type: "", contents: [] };
      sections.push(currentSection);
      currentEntry = null;
      currentListKey = null;

      const pair = trimmed.slice(2);
      const colonIndex = pair.indexOf(":");
      if (colonIndex !== -1) {
        const key = pair.slice(0, colonIndex).trim();
        const val = stripQuotes(pair.slice(colonIndex + 1));
        currentSection[key] = val;
      }
      continue;
    }

    if (!currentSection) {
      continue;
    }

    if (indent === 2 && !trimmed.startsWith("- ")) {
      const colonIndex = trimmed.indexOf(":");
      if (colonIndex !== -1) {
        const key = trimmed.slice(0, colonIndex).trim();
        const val = stripQuotes(trimmed.slice(colonIndex + 1));
        if (key !== "contents") {
          currentSection[key] = val;
        }
      }
      continue;
    }

    if (indent === 4 && trimmed.startsWith("- ")) {
      currentEntry = {};
      currentSection.contents.push(currentEntry);
      currentListKey = null;

      const pair = trimmed.slice(2);
      const colonIndex = pair.indexOf(":");
      if (colonIndex !== -1) {
        const key = pair.slice(0, colonIndex).trim();
        const val = stripQuotes(pair.slice(colonIndex + 1));
        currentEntry[key] = val;
      }
      continue;
    }

    if (!currentEntry) {
      continue;
    }

    if (indent === 6 && !trimmed.startsWith("- ")) {
      const colonIndex = trimmed.indexOf(":");
      if (colonIndex !== -1) {
        const key = trimmed.slice(0, colonIndex).trim();
        const val = stripQuotes(trimmed.slice(colonIndex + 1));
        if (val === "") {
          currentEntry[key] = [];
          currentListKey = key;
        } else {
          currentEntry[key] = val;
          currentListKey = null;
        }
      }
      continue;
    }

    if (indent >= 8 && trimmed.startsWith("- ") && currentListKey) {
      currentEntry[currentListKey].push(stripQuotes(trimmed.slice(2)));
    }
  }

  return sections;
}

export function renderCvHtml(rawYaml, escapeHtml) {
  const sections = parseCvYaml(rawYaml);

  if (sections.length === 0) {
    return `<div class="markdown-content"><p>No CV entries found.</p></div>`;
  }

  const sectionBlocks = sections
    .map((section) => {
      const title = escapeHtml(section.title || "");

      if (section.type === "map") {
        const rows = section.contents
          .map((item) => {
            return `
              <div class="cv-map-row">
                <dt>${escapeHtml(item.name || "")}</dt>
                <dd>${escapeHtml(item.value || "")}</dd>
              </div>
            `;
          })
          .join("");

        return `
          <section class="cv-section">
            <h2>${title}</h2>
            <dl class="cv-map">${rows}</dl>
          </section>
        `;
      }

      if (section.type === "time_table") {
        const entries = section.contents
          .map((item) => {
            const bullets = Array.isArray(item.description)
              ? `<ul class="cv-bullets">${item.description
                  .map((line) => `<li>${escapeHtml(line)}</li>`)
                  .join("")}</ul>`
              : "";

            return `
              <div class="cv-timeline-item">
                <div class="cv-year">${escapeHtml(item.year || "")}</div>
                <div class="cv-detail">
                  <h3>${escapeHtml(item.title || "")}</h3>
                  ${
                    item.institution
                      ? `<p class="cv-institution">${escapeHtml(item.institution)}</p>`
                      : ""
                  }
                  ${bullets}
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <section class="cv-section">
            <h2>${title}</h2>
            <div class="cv-timeline">${entries}</div>
          </section>
        `;
      }

      if (section.type === "nested_list") {
        const groups = section.contents
          .map((group) => {
            const tags = Array.isArray(group.items)
              ? group.items
                  .map((skill) => `<span class="cv-skill-tag">${escapeHtml(skill)}</span>`)
                  .join("")
              : "";

            return `
              <div class="cv-skill-group">
                <h3>${escapeHtml(group.title || "")}</h3>
                <div class="cv-skill-tags">${tags}</div>
              </div>
            `;
          })
          .join("");

        return `
          <section class="cv-section">
            <h2>${title}</h2>
            <div class="cv-skills-grid">${groups}</div>
          </section>
        `;
      }

      return "";
    })
    .join("");

  return `
    <div class="cv-shell">
      <div class="cv-document">
        ${sectionBlocks}
      </div>
    </div>
  `;
}

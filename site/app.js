"use strict";

const SECTIONS = {
  ethical_concern: "Ethical concerns",
  contradiction: "Contradictions",
  absurdity: "Absurdities",
};
const OLD_SECTIONS = {
  ethical: "ethical_concern",
  contradictions: "contradiction",
  absurdities: "absurdity",
};
const INTRO = {
  ethical_concern: "Explore ethically controversial passages.",
  contradiction: "Compare differing accounts and apparent tensions.",
  absurdity: "Explore extraordinary claims and historical or scientific tensions.",
};
const $ = (id) => document.getElementById(id);

function el(tag, cls, text) {
  const node = document.createElement(tag);

  if (cls) node.className = cls;

  if (text !== undefined) node.textContent = text;

  return node;
}

let entries = [];
let section = "ethical_concern";
let view = "home";
let loaded = false;
const filters = { religion: "", book: "", theme: "" };
const drawer = $("drawer");
const current = () => entries.filter((e) => e.type === section);
const unique = (values) => [...new Set(values)];
const sortLabels = (values) =>
  [...values].sort((a, b) => a.localeCompare(b, LANG, { numeric: true }));
const key = (...parts) => JSON.stringify(parts);
const translation = (e) => (LANG === "en" ? {} : (e.translations?.[LANG] ?? {}));

function localizedPassage(e, p) {
  const translated = translation(e).passages?.find((t) => t.originalReference === p.reference);

  // Keep the entire reference/edition/source together on fallback.
  if (translated && (translated.text !== null || p.text === null))
    return { ...translated, lang: LANG };

  return { ...p, lang: "en" };
}

function description(e) {
  return translation(e).description ?? e.description;
}

function title(e) {
  return e.passages.map((p) => localizedPassage(e, p).reference).join(" + ");
}

function localizedBook(e, p) {
  return tr(
    translation(e).passages?.find((t) => t.originalReference === p.reference)?.book ?? p.book,
  );
}

function bookKeys(e) {
  return e.passages.flatMap((p) => [key(e.religion, p.work), key(e.religion, p.work, p.book)]);
}

function option(value, text) {
  const n = el("option", "", text);

  n.value = value;

  return n;
}

function options(select, values, active) {
  select.replaceChildren(...values.map(([value, text]) => option(value, text)));

  select.value = active;

  if (select.selectedIndex === -1) select.selectedIndex = 0;

  return select.value;
}

function updateFilters() {
  options(
    $("section-select"),
    Object.entries(SECTIONS).map(([v, t]) => [v, tr(t)]),
    section,
  );

  filters.religion = options(
    $("religion"),
    [
      ["", tr("All religions")],
      ...sortLabels(unique(current().map((e) => e.religion))).map((r) => [r, label(r)]),
    ],
    filters.religion,
  );

  const relevant = current().filter((e) => !filters.religion || e.religion === filters.religion);
  const groups = new Map();

  for (const e of relevant)
    for (const p of e.passages) {
      const k = key(e.religion, p.work);

      if (!groups.has(k)) groups.set(k, { religion: e.religion, work: p.work, books: new Map() });

      groups.get(k).books.set(key(e.religion, p.work, p.book), localizedBook(e, p));
    }

  $("book").replaceChildren(option("", tr("All books")));

  for (const [k, g] of [...groups].sort((a, b) => a[1].work.localeCompare(b[1].work))) {
    const group = el("optgroup");

    group.label = `${filters.religion ? "" : label(g.religion) + " - "}${tr(g.work)}`;

    group.append(option(k, tr(g.work)));

    for (const [b, name] of [...g.books].sort((a, b) =>
      a[1].localeCompare(b[1], LANG, { numeric: true }),
    ))
      group.append(option(b, name));

    $("book").append(group);
  }

  $("book").value = filters.book;

  if ($("book").selectedIndex === -1) $("book").selectedIndex = 0;

  filters.book = $("book").value;

  const bookEntries = relevant.filter((e) => !filters.book || bookKeys(e).includes(filters.book));

  filters.theme = options(
    $("theme"),
    [
      ["", tr(section === "ethical_concern" ? "All themes" : "All types")],
      ...sortLabels(unique(bookEntries.flatMap((e) => e.categories))).map((c) => [c, label(c)]),
    ],
    filters.theme,
  );

  $("theme-label").textContent = tr(section === "ethical_concern" ? "Theme" : "Type");
}

function resetFilters() {
  Object.assign(filters, { religion: "", book: "", theme: "" });

  $("search").value = "";
}

function renderNav() {
  $("section-nav").replaceChildren(
    ...Object.entries(SECTIONS).map(([v, t]) => {
      const b = el("button", "section-tab", tr(t));

      b.setAttribute("aria-pressed", String(section === v));

      b.onclick = () => switchSection(v);

      return b;
    }),
  );
}

function clearLink() {
  const url = new URL(location.href);

  for (const k of ["id", "ref", "reference", "religion", "section", "lang", "book", "collection"])
    url.searchParams.delete(k);

  history.replaceState(null, "", url);
}

function switchSection(value) {
  if (!Object.hasOwn(SECTIONS, value)) return;

  section = value;

  resetFilters();

  view = "home";

  clearLink();
  render();
}

function showList(religion = "") {
  resetFilters();

  filters.religion = religion;
  view = "list";

  clearLink();
  render();
}

function localize() {
  document.documentElement.lang = LANG;

  document.querySelectorAll("[data-i18n]").forEach((n) => (n.textContent = tr(n.dataset.i18n)));

  $("language").value = LANG;
  $("search").placeholder = tr("Search references or keywords...");

  $("search").setAttribute("aria-label", tr("Search passages"));
  $("menu").setAttribute("aria-label", tr("Open filters"));
  $("close-menu").setAttribute("aria-label", tr("Close filters"));
  $("section-nav").setAttribute("aria-label", tr("Sections"));
}

function themeStats(items) {
  const counts = new Map();

  for (const e of items) for (const c of e.categories) counts.set(c, (counts.get(c) ?? 0) + 1);

  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const COLORS = ["#f4d03f", "#f29b38", "#e34b45", "#7ca4cf", "#9d83c6", "#68b1a3", "#d68db4"];

function overviewCard(items, religion = "", maxCount = 1) {
  const b = el("button", `religion-card${religion ? "" : " all-religions-card"}`);

    b.append(el("span", "overview-title", religion ? label(religion) : tr("All religions")));

    const stats = themeStats(items);

    if (religion || !stats.length)
      b.append(el("span", "overview-count", countLabel(items.length)));

  if (!religion && stats.length) {
    const layout = el("span", "distribution-layout"),
      donut = el("span", "theme-donut"),
      center = el("span", "donut-center");

    center.append(
      el("span", "donut-total", String(items.length)),
      el("span", "muted", tr("entries")),
    );

    donut.append(center);

    const total = stats.reduce((n, [, v]) => n + v, 0);
    let start = 0;
    const legend = el("span", "theme-legend"),
      stops = [];

    stats.forEach(([c, n], i) => {
      const end = start + (n / total) * 100,
        color = COLORS[i % COLORS.length];

      stops.push(`${color} ${start}% ${end}%`);

      start = end;

      const row = el("span", "legend-row"),
        swatch = el("span", "legend-swatch");

      swatch.style.backgroundColor = color;

      row.append(
        swatch,
        el("span", "legend-label", label(c)),
        el(
          "span",
          "legend-value",
          `${n} · ${new Intl.NumberFormat(LANG, { style: "percent", maximumFractionDigits: 1 }).format(n / total)}`,
        ),
      );

      legend.append(row);
    });

    donut.style.background = `conic-gradient(${stops.join(",")})`;

    layout.append(donut, legend);

    b.append(
      layout,
      el("span", "muted distribution-note", tr("Percentages are shares of category assignments.")),
    );
  } else if (stats.length) {
    const chart = el("span", "overview-chart");

    for (const [c, n] of stats.slice(0, 5)) {
      const row = el("span", "theme-stat"),
        heading = el("span", "theme-stat-label"),
        track = el("span", "theme-track"),
        bar = el("span", "theme-bar");

      heading.append(el("span", "", label(c)), el("span", "theme-count", String(n)));

      bar.style.clipPath = `inset(0 ${100 - (100 * n) / maxCount}% 0 0 round 3px)`;

      track.append(bar);
      row.append(heading, track);
      chart.append(row);
    }

    b.append(chart);
  }

  b.onclick = () => showList(religion);

  return b;
}

function renderHome(target, items) {
  const intro = el("div", "overview-intro");

  intro.append(el("h2", "", tr(SECTIONS[section])), el("p", "muted", tr(INTRO[section])));

  const grid = el("div", "overview-grid");

  const groups = sortLabels(unique(items.map((e) => e.religion))).map((r) => [
    r,
    items.filter((e) => e.religion === r),
  ]);
  const maxCount = Math.max(1, ...groups.map(([, group]) => themeStats(group)[0][1]));

  grid.append(overviewCard(items));

  for (const [religion, group] of groups) grid.append(overviewCard(group, religion, maxCount));

  target.append(
    intro,
    grid,
    el(
      "p",
      "muted overview-note",
      tr("Counts describe this index, not religions or their followers."),
    ),
  );
}

function sourceList(sources, heading) {
  const fragment = document.createDocumentFragment();

  if (!sources.length) return fragment;

  fragment.append(el("span", "muted sources-heading", tr(heading)));

  const ul = el("ul", "sources");

  for (const s of sources) {
    const li = el("li"),
      a = el("a", "", tr(s.label ?? new URL(s.url).hostname));

    a.href = s.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";

    li.append(a);
    ul.append(li);
  }

  fragment.append(ul);

  return fragment;
}

function verseText(target, text) {
  for (const line of text.split("\n")) {
    const match = /^(\d+(?::\d+)?[a-z]?)\s+(.+)$/.exec(line);

    if (match) {
      const row = el("div", "verse-line");

      row.append(el("span", "verse-number", match[1]), el("span", "", match[2]));
      target.append(row);
    } else target.append(el("div", "", line));
  }
}

function shareURL(e) {
  const url = new URL(location.href);

  url.search = "";
  url.hash = "";

  url.searchParams.set("id", e.id);
  url.searchParams.set("lang", LANG);

  return url.href;
}

async function copyText(value) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);

      return true;
    }
  } catch {}

  const area = el("textarea", "clipboard-fallback");

  area.value = value;

  document.body.append(area);
  area.select();

  let ok = false;

  try {
    ok = document.execCommand("copy");
  } catch {}

  area.remove();

  return ok;
}

function actionBar(e, p = null) {
  const bar = el("div", "passage-actions"),
    share = el("button", "", tr("Copy link")),
    status = el("span", "muted");

  status.setAttribute("aria-live", "polite");

  async function copy(value) {
    status.textContent = tr((await copyText(value)) ? "Copied!" : "Copy failed");
  }

  share.onclick = () => copy(shareURL(e));

  bar.append(share);

  if (p) {
    const button = el("button", "", tr("Copy passage"));

    button.disabled = p.text === null;

    button.onclick = () =>
      copy(
        `${p.reference}${p.version ? " (" + p.version + ")" : ""}\n${p.text}\n${p.sources.map((s) => s.url).join("\n")}`,
      );

    bar.append(button);
  }

  bar.append(status);

  return bar;
}

function passagePanel(e, original) {
  const p = localizedPassage(e, original),
    panel = el("div", "expanded");

  if (p.lang !== LANG) panel.append(el("div", "muted", tr("English fallback")));

  if (p.version) panel.append(el("div", "muted", tr(p.version)));

  const verse = el("div", "verse");

  verse.lang = p.lang;

  if (p.text === null) verse.textContent = tr("Passage text unavailable. See the sources below.");
  else verseText(verse, p.text);

  panel.append(verse);

  if (p.context) {
    const b = el("button", "", tr("Hide surrounding context")),
      context = el("div", "context-panel");

    verse.hidden = true;
    context.lang = p.lang;

    b.setAttribute("aria-expanded", "true");

    for (const [value, selected] of [
      [p.context.before, false],
      [p.text, true],
      [p.context.after, false],
    ])
      if (value) {
        const part = el(
          "div",
          `verse context-body context-line${selected ? " context-selected" : ""}`,
        );

        verseText(part, value);
        context.append(part);
      }

    b.onclick = () => {
      context.hidden = !context.hidden;
      verse.hidden = !context.hidden;

      b.setAttribute("aria-expanded", String(!context.hidden));

      b.textContent = tr(context.hidden ? "Show surrounding context" : "Hide surrounding context");
    };

    panel.append(b, context);
  } else {
    const link = el("a", "muted", tr("Read full source"));

    link.href = p.sources[0].url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    panel.append(link);
  }

  if (p.license) panel.append(el("div", "muted", `${tr("Translation license")}: ${tr(p.license)}`));

  panel.append(sourceList(p.sources, "Sources"), actionBar(e, p));

  return panel;
}

function entryCard(e) {
  const multi = e.passages.length > 1,
    card = el("details", `entry${multi ? " comparison-entry" : ""}`);

  card.dataset.entryId = e.id;

  const summary = el("summary");

  summary.append(el("strong", "", title(e)), el("span", "description", description(e)));

  if (LANG !== "en" && !translation(e).description)
    summary.append(el("span", "muted", tr("English fallback")));

  card.append(summary);

  const panel = multi ? el("div", "expanded") : passagePanel(e, e.passages[0]);
  const explanation = translation(e).explanation ?? e.explanation;

  if (explanation || e.type !== "ethical_concern") {
    const info = el("div", "section-explanation");

    info.append(
      el(
        "strong",
        "",
        tr(e.type === "contradiction" ? "What is the contradiction?" : "Why is this included?"),
      ),
      el("p", "", explanation ?? description(e)),
    );

    if (LANG !== "en" && explanation && !translation(e).explanation)
      info.append(el("span", "muted", tr("English fallback")));

    panel.prepend(info);

    if (!explanation) panel.classList.add("explanation-uses-summary");
  }

  if (multi) {
    const grid = el("div", "comparison-grid");

    for (const p of e.passages) {
      const child = el("details", "entry"),
        s = el("summary");

      s.append(el("strong", "", localizedPassage(e, p).reference));
      child.append(s, passagePanel(e, p));

      child.open = true;

      grid.append(child);
    }

    panel.append(grid, actionBar(e));
  }

  panel.append(sourceList(e.sources ?? [], "Further reading"));
  card.append(panel);

  return card;
}

function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function matches(e, terms) {
  const fields = [
    e.id,
    e.religion,
    label(e.religion),
    e.tradition ?? "",
    ...e.categories,
    ...e.categories.map(label),
    e.description,
    e.explanation ?? "",
    description(e),
    translation(e).explanation ?? "",
  ];

  for (const original of e.passages)
    for (const p of [original, localizedPassage(e, original)])
      fields.push(p.reference, p.book, p.work, p.version ?? "", p.text ?? "");

  const text = normalize(fields.join(" "));

  return terms.every((t) => text.includes(t));
}

function renderList(target, items) {
  if (!items.length) {
    target.append(el("p", "muted", tr("No matching entries.")));

    return;
  }

  const religions = new Map();

  for (const e of items) {
    const work = e.passages[0].work,
      book =
        e.passages.length > 1 && unique(e.passages.map((p) => p.book)).length > 1
          ? "Passage comparisons"
          : localizedBook(e, e.passages[0]);
    const workTitle = tr(work) + (e.tradition ? " · " + tr(e.tradition) : "");

    if (!religions.has(e.religion)) religions.set(e.religion, new Map());

    const works = religions.get(e.religion);

    if (!works.has(workTitle)) works.set(workTitle, new Map());

    const books = works.get(workTitle);

    if (!books.has(book)) books.set(book, []);

    books.get(book).push(e);
  }

  for (const r of sortLabels(religions.keys())) {
    const group = el("section", "religion-group"),
      heading = el("div", "religion-title");

    heading.append(
      el("h2", "", label(r)),
      el("span", "muted", countLabel(items.filter((e) => e.religion === r).length)),
    );

    group.append(heading);

    const works = religions.get(r);

    for (const w of sortLabels(works.keys())) {
      const collection = el("section", "collection-group");

      collection.append(el("h3", "", w));

      const books = works.get(w);

      for (const b of sortLabels(books.keys())) {
        const bg = el("section", "book-group");

        bg.append(el("h4", "", tr(b)));

        for (const e of books
          .get(b)
          .sort((a, b) => title(a).localeCompare(title(b), LANG, { numeric: true })))
          bg.append(entryCard(e));

        collection.append(bg);
      }

      group.append(collection);
    }

    target.append(group);
  }
}

function render() {
  if (!loaded) return;

  const openIds = new Set(
    [...document.querySelectorAll("details[data-entry-id][open]")].map((n) => n.dataset.entryId),
  );

  localize();
  renderNav();
  updateFilters();

  const target = $("results");

  target.replaceChildren();

  let items = current();

  if (view === "home") {
    renderHome(target, items);
  } else {
    const terms = normalize($("search").value).trim().split(/\s+/).filter(Boolean);

    items = items.filter(
      (e) =>
        (!filters.religion || e.religion === filters.religion) &&
        (!filters.book || bookKeys(e).includes(filters.book)) &&
        (!filters.theme || e.categories.includes(filters.theme)) &&
        matches(e, terms),
    );

    renderList(target, items);

    for (const node of target.querySelectorAll("details[data-entry-id]"))
      if (openIds.has(node.dataset.entryId)) node.open = true;
  }

    $("count").textContent = countLabel(items.length);
    $("count").parentElement.hidden = view === "home";

  $("active-filters").textContent = [
    filters.religion && label(filters.religion),
    filters.book && $("book").selectedOptions[0]?.textContent,
    filters.theme && label(filters.theme),
  ]
    .filter(Boolean)
    .join(" · ");
}

$("menu").onclick = () => {
  drawer.showModal();
  $("menu").setAttribute("aria-expanded", "true");
};

$("close-menu").onclick = () => drawer.close();

drawer.addEventListener("close", () => {
  $("menu").setAttribute("aria-expanded", "false");
  $("menu").focus();
});

drawer.addEventListener("click", (e) => {
  if (e.target === drawer) {
    const r = drawer.getBoundingClientRect();

    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      drawer.close();
  }
});

$("home").onclick = () => {
  switchSection(section);
  drawer.close();
};

$("section-select").onchange = (e) => switchSection(e.target.value);

for (const name of ["religion", "book", "theme"])
  $(name).onchange = (e) => {
    filters[name] = e.target.value;

    if (name === "religion") {
      filters.book = "";
      filters.theme = "";
    }

    if (name === "book") filters.theme = "";

    view = "list";

    clearLink();
    render();
  };

$("search").addEventListener("input", () => {
  view = "list";

  clearLink();
  render();
});

$("language").onchange = (e) => {
  LANG = e.target.value;

  try {
    localStorage.setItem("unholy-language", LANG);
  } catch {}

  render();
};

async function init() {
  localize();

  $("count").textContent = tr("Loading…");

  try {
    const response = await fetch("./generated/entries.json", { cache: "no-store" });

    if (!response.ok) throw Error(`HTTP ${response.status}`);

    entries = await response.json();

    if (!Array.isArray(entries)) throw Error("Invalid database");

    const params = new URLSearchParams(location.search),
      lang = params.get("lang");

    if (Object.hasOwn(LANGUAGES, lang)) LANG = lang;

    const requested = OLD_SECTIONS[params.get("section")] ?? params.get("section");

    if (Object.hasOwn(SECTIONS, requested)) section = requested;

    const id = params.get("id"),
      ref = params.get("ref") ?? params.get("reference");
    const found = id
      ? entries.find((e) => e.id === id)
      : ref
        ? entries.find(
            (e) => e.type === section && e.passages.map((p) => p.reference).join(" + ") === ref,
          )
        : null;

    if (found) {
      section = found.type;
      view = "list";
      filters.religion = found.religion;
    }

    loaded = true;

    render();

    if (found) {
      const node = [...$("results").querySelectorAll("details[data-entry-id]")].find(
        (n) => n.dataset.entryId === found.id,
      );

      if (node) {
        node.open = true;

        node.scrollIntoView({ block: "start" });
      }
    } else if (id || ref) $("results").prepend(el("p", "muted", tr("Entry not found.")));
  } catch (error) {
    console.error(error);

    $("count").textContent = tr(
      "Could not load the database. Run the local server or check the build.",
    );
  }
}

init();

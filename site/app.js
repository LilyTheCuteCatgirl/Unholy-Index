"use strict";

const SECTIONS = {
  ethical_concern: "Ethical concerns",
  contradiction: "Contradictions",
  absurdity: "Absurdities",
  rule: "Rules",
};
const OLD_SECTIONS = {
  ethical: "ethical_concern",
  contradictions: "contradiction",
  absurdities: "absurdity",
  rules: "rule",
};
const INTRO = {
  ethical_concern: "Explore ethically controversial passages.",
  contradiction: "Compare differing accounts and apparent tensions.",
  absurdity: "Explore extraordinary claims and historical or scientific tensions.",
  rule: "Explore permissions, prohibitions, obligations, and discouraged actions in religious texts.",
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
let activeEntry = "";
let visibleItems = [];
let searchSession = false;
let searchTimer;
const searchCache = new Map();

const filters = { religion: "", book: "", theme: "", crowned: "" };
const drawer = $("drawer");
const current = () => entries.filter((e) => e.type === section);
const unique = (values) => [...new Set(values)];
const sortLabels = (values) =>
  [...values].sort((a, b) => a.localeCompare(b, LANG, { numeric: true }));
const key = (...parts) => JSON.stringify(parts);
const translation = (e) => (LANG === "en" ? {} : (e.translations?.[LANG] ?? {}));

const CROWNS = {
  horror: { singular: "Crown of Horror", plural: "Crowns of Horror" },
  absurdity: { singular: "Crown of Absurdity", plural: "Crowns of Absurdity" },
  incoherence: { singular: "Crown of Incoherence", plural: "Crowns of Incoherence" },
  "useless-rules": { singular: "Crown of Useless Rules", plural: "Crowns of Useless Rules" },
};
const SECTION_CROWN = {
  ethical_concern: "horror",
  absurdity: "absurdity",
  contradiction: "incoherence",
  rule: "useless-rules",
};

function entryCrowns(e) {
  return Object.keys(CROWNS).filter(
    (name) => (name === "horror" && e.crowned === true) || e.crowns?.includes(name),
  );
}

function crownIcon(name, labeled = true) {
  const crown = el("img", "horror-crown");

  crown.src = `icons/${name}-crown.svg`;
  crown.alt = labeled ? tr(CROWNS[name].singular) : "";

  if (labeled) crown.title = crown.alt;

  return crown;
}

const ICONS = {
  chevron: "m9 6 6 6-6 6",
  close: "m6 6 12 12M18 6 6 18",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  link: "M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2",
  book: "M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14",
  external: "M13 4h7v7m0-7-10 10M10 4H4v16h16v-6",
};

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");

  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);

  return svg;
}

function buttonContent(button, name, text) {
  button.replaceChildren(icon(name), el("span", "", text));
}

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

      groups.get(k).books.set(key(e.religion, p.work, p.book), {
        title: localizedBook(e, p),
        order: passageOrder(p),
      });
    }

  $("book").replaceChildren(option("", tr("All books")));

  for (const [k, g] of [...groups].sort((a, b) => a[1].work.localeCompare(b[1].work))) {
    const group = el("optgroup");

    group.label = `${filters.religion ? "" : label(g.religion) + " - "}${tr(g.work)}`;

    group.append(option(k, tr(g.work)));

    for (const [b, book] of [...g.books].sort(
      (a, b) =>
        a[1].order - b[1].order || a[1].title.localeCompare(b[1].title, LANG, { numeric: true }),
    ))
      group.append(option(b, book.title));

    $("book").append(group);
  }

  $("book").value = filters.book;

  if ($("book").selectedIndex === -1) $("book").selectedIndex = 0;

  filters.book = $("book").value;

  const bookEntries = relevant.filter((e) => !filters.book || bookKeys(e).includes(filters.book));
  const themes = section === "ethical_concern";

  filters.theme = options(
    $("theme"),
    [
      ["", tr(themes ? "All themes" : section === "rule" ? "All rule types" : "All types")],
      ...sortLabels(unique(bookEntries.flatMap((e) => e.categories))).map((c) => [c, label(c)]),
    ],
    filters.theme,
  );

  $("theme-label").textContent = tr(themes ? "Theme" : section === "rule" ? "Rule type" : "Type");

  const showCrowned = Boolean(SECTION_CROWN[section] || current().some((e) => entryCrowns(e).length));

  $("crowned-filter").hidden = !showCrowned;
  $("crowned-filter-icon").src = `icons/${SECTION_CROWN[section] ?? "horror"}-crown.svg`;

  if (!showCrowned) filters.crowned = "";

  $("crowned").checked = filters.crowned === "1";
}

function resetFilters() {
  Object.assign(filters, { religion: "", book: "", theme: "", crowned: "" });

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

function routeURL() {
  const url = new URL(location.href);

  for (const name of [
    "id",
    "ref",
    "reference",
    "religion",
    "section",
    "lang",
    "book",
    "collection",
    "theme",
    "crowned",
    "q",
    "view",
    "scope",
  ])
    url.searchParams.delete(name);

  url.hash = "";

  url.searchParams.set("section", section);
  url.searchParams.set("lang", LANG);

  if (view !== "home") url.searchParams.set("view", view);

  for (const [name, value] of Object.entries(filters)) if (value) url.searchParams.set(name, value);

  if ($("search").value.trim()) url.searchParams.set("q", $("search").value);

  if (activeEntry) url.searchParams.set("id", activeEntry);

  return url;
}

function snapshot() {
  return {
    scroll: window.scrollY,
    openEntries: [...document.querySelectorAll("details[data-entry-id][open]")].map(
      (n) => n.dataset.entryId,
    ),
  };
}

function navigate(change, { replace = false, scroll = true } = {}) {
  if (!loaded) return;

  clearTimeout(searchTimer);

  searchTimer = null;

  if (!replace) history.replaceState(snapshot(), "", location.href);

  activeEntry = "";
  searchSession = false;

  change();
  render(false);

  if (replace) history.replaceState({}, "", routeURL());
  else history.pushState({}, "", routeURL());

  if (scroll) window.scrollTo(0, 0);
}

function switchSection(value) {
  if (!Object.hasOwn(SECTIONS, value)) return;

  navigate(() => {
    section = value;

    if (Object.values(filters).some(Boolean) || $("search").value.trim()) view = "list";
  });
}

function goHome() {
  searchSession = false;

  navigate(() => {
    resetFilters();

    view = "home";
  });
}

function showList(religion = "", theme = "") {
  searchSession = false;

  navigate(() => {
    resetFilters();

    filters.religion = religion;
    filters.theme = theme;
    view = "list";
  });
}

function localize() {
  document.documentElement.lang = LANG;

  document.querySelectorAll("[data-i18n]").forEach((n) => (n.textContent = tr(n.dataset.i18n)));

  document
    .querySelectorAll("[data-language]")
    .forEach((n) => n.setAttribute("aria-pressed", String(n.dataset.language === LANG)));

  $("search").placeholder = tr("Search passages");
  $("search").title = tr("Search references or keywords...");

  $("search").setAttribute("aria-label", tr("Search passages"));
  $("home").setAttribute("aria-label", tr("Home"));
  $("menu").setAttribute("aria-label", tr("Open filters"));
  $("close-menu").setAttribute("aria-label", tr("Close filters"));
  $("section-nav").setAttribute("aria-label", tr("Sections"));
  $("back-top").setAttribute("aria-label", tr("Back to top"));

  $("back-top").title = tr("Back to top");

  document.querySelector(".language-switch").setAttribute("aria-label", tr("Language"));
}

function themeStats(items) {
  const counts = new Map();

  for (const e of items) for (const c of e.categories) counts.set(c, (counts.get(c) ?? 0) + 1);

  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const CATEGORY_COLORS = {
  "hell-and-eternal-punishment": "#e34b45",
  "collective-punishment-and-divine-cruelty": "#f29b38",
  "warfare-genocide-and-mass-killing": "#f4d03f",
  "women-rights": "#d68db4",
  "religious-intolerance": "#7ca4cf",
  "cruel-and-disproportionate-punishments": "#9d83c6",
  slavery: "#68b1a3",
  "children-rights": "#a7b86c",
  "sexual-slavery-forced-marriage-and-sexual-violence": "#cf718f",
  "lgbt-discrimination": "#8fa2e1",
  "other-restrictions-and-discriminatory-rules": "#d9997b",
  "caste-discrimination": "#9b7959",
  "deception-and-moral-double-standards": "#84bfc3",
  "sexual-ethics": "#d7c3e8",
  "animal-cruelty": "#b3c9eb",
  "mathematical-error": "#eac55b",
  "contradictory-account": "#648ecb",
  "contextual-error": "#db6262",
  "absurd-claim": "#eb883e",
  "scientific-error": "#57bba0",
  prohibition: "#e34b45",
  "not-recommended": "#f29b38",
  obligation: "#648ecb",
  permission: "#57bba0",
};

function overviewCard(items, religion = "", maxCount = 1) {
  const b = el("section", `religion-card${religion ? "" : " all-religions-card"}`);
  const heading = el("button", "overview-heading");
  const stats = themeStats(items);

  heading.append(el("span", "overview-title", religion ? label(religion) : tr("All religions")));

  if (religion || !stats.length)
    heading.append(el("span", "overview-count", countLabel(items.length)));

  heading.append(icon("chevron"));

  heading.onclick = () => showList(religion);

  b.append(heading);

  const counts = Object.fromEntries(Object.keys(CROWNS).map((name) => [name, 0]));

  for (const e of items) for (const name of entryCrowns(e)) counts[name]++;

  const primary = SECTION_CROWN[section];
  const names = primary
    ? [primary, ...Object.keys(CROWNS).filter((name) => name !== primary)]
    : Object.keys(CROWNS);

  for (const name of names) {
    const count = counts[name];

    if (!count && name !== primary) continue;

    const crownStat = el("div", `crown-stat crown-stat-${name}${count ? "" : " crown-stat-empty"}`);

    crownStat.append(
      crownIcon(name, false),
      el(
        "span",
        "",
        `${new Intl.NumberFormat(LANG).format(count)} ${tr(count === 1 ? CROWNS[name].singular : CROWNS[name].plural)}`,
      ),
    );

    b.append(crownStat);
  }

  if (!religion && stats.length) {
    const layout = el("div", "distribution-layout");
    const donut = el("button", "theme-donut");
    const center = el("span", "donut-center");

    center.append(
      el("span", "donut-total", String(items.length)),
      el("span", "muted", tr(items.length === 1 ? "entry" : "entries")),
    );

    donut.append(center);
    donut.setAttribute("aria-label", `${tr("Browse all passages")} (${countLabel(items.length)})`);

    donut.onclick = () => showList();

    const total = stats.reduce((n, [, v]) => n + v, 0);
    let start = 0;
    const legend = el("div", "theme-legend");
    const stops = [];

    stats.forEach(([c, n]) => {
      const end = start + (n / total) * 100;
      const hash = [...c].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0);
      const color = CATEGORY_COLORS[c] ?? `hsl(${hash % 360} 45% 60%)`;

      stops.push(`${color} ${start}% ${end}%`);

      start = end;

      const row = el("button", "legend-row");
      const swatch = el("span", "legend-swatch");

      swatch.style.backgroundColor = color;

      row.append(
        swatch,
        el("span", "legend-label", label(c)),
        el(
          "span",
          "legend-value",
          `${n} · ${new Intl.NumberFormat(LANG, { style: "percent", maximumFractionDigits: 1 }).format(n / total)}`,
        ),
        icon("chevron"),
      );

      row.onclick = () => showList("", c);

      legend.append(row);
    });

    donut.style.background = `conic-gradient(${stops.join(",")})`;

    layout.append(donut, legend);

    b.append(
      layout,
      el("span", "muted distribution-note", tr("Percentages are shares of category assignments.")),
    );
  } else if (stats.length) {
    const chart = el("div", "overview-chart");

    for (const [c, n] of stats.slice(0, 5)) {
      const row = el("button", "theme-stat");
      const heading = el("span", "theme-stat-label");
      const track = el("span", "theme-track");
      const bar = el("span", "theme-bar");
      const end = el("span", "theme-stat-end");

      end.append(el("span", "theme-count", String(n)), icon("chevron"));
      heading.append(el("span", "", label(c)), end);

      bar.style.clipPath = `inset(0 ${100 - (100 * n) / maxCount}% 0 0 round 3px)`;

      track.append(bar);
      row.append(heading, track);

      row.onclick = () => showList(religion, c);

      chart.append(row);
    }

    b.append(chart);
  }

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
  const maxCount = Math.max(1, ...groups.map(([, group]) => themeStats(group)[0]?.[1] ?? 0));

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

    a.prepend(icon("external"));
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

      const words = el("span");

      highlight(words, match[2]);
      row.append(el("span", "verse-number", match[1]), words);
      target.append(row);
    } else {
      const words = el("div");

      highlight(words, line);
      target.append(words);
    }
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

function actionBar(e, p = null, includeLink = true) {
  const bar = el("div", "passage-actions"),
    share = el("button", "", tr("Copy link")),
    status = el("span", "muted");

  status.setAttribute("aria-live", "polite");

  async function copy(value) {
    status.textContent = tr((await copyText(value)) ? "Copied!" : "Copy failed");
  }

  buttonContent(share, "link", tr("Copy link"));

  share.onclick = () => copy(shareURL(e));

  if (includeLink) bar.append(share);

  if (p) {
    const button = el("button", "", tr("Copy passage"));

    buttonContent(button, "copy", tr("Copy passage"));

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

function passagePanel(e, original, includeLink = true) {
  const p = localizedPassage(e, original),
    panel = el("div", "expanded");

  if (p.lang !== LANG) panel.append(el("div", "muted", tr("English fallback")));

  const verse = el("div", "verse");

  verse.lang = p.lang;

  if (p.text === null) verse.textContent = tr("Passage text unavailable. See the sources below.");
  else verseText(verse, p.text);

  const quote = el("div", "quote-block");

  quote.append(verse);

  const edition = [p.version && tr(p.version), p.license && tr(p.license)].filter(Boolean);

  if (edition.length) quote.append(el("div", "muted edition", edition.join(" · ")));

  if (p.context) {
    const b = el("button", "context-button");
    const parts = [];

    buttonContent(b, "book", tr("Show surrounding context"));
    b.setAttribute("aria-expanded", "false");

    for (const position of ["before", "after"]) {
      const value = p.context[position];

      if (!value) continue;

      const part = el("div", `verse context-surrounding context-${position}`);

      part.id = `context-${e.id}-${e.passages.indexOf(original)}-${position}`;
      part.hidden = true;
      part.lang = p.lang;

      verseText(part, value);
      parts.push(part);

      if (position === "before") verse.before(part);
      else verse.after(part);
    }

    b.setAttribute("aria-controls", parts.map((part) => part.id).join(" "));

    b.onclick = () => {
      const expanded = b.getAttribute("aria-expanded") !== "true";

      for (const part of parts) part.hidden = !expanded;

      b.setAttribute("aria-expanded", String(expanded));

      b.lastElementChild.textContent = tr(
        expanded ? "Hide surrounding context" : "Show surrounding context",
      );
    };

    panel.append(b);
  }

  panel.append(quote, sourceList(p.sources, "Sources"), actionBar(e, p, includeLink));

  return panel;
}

function entryCard(e) {
  const multi = e.passages.length > 1,
    card = el("details", `entry${multi ? " comparison-entry" : ""}`);

  card.dataset.entryId = e.id;

  const summary = el("summary");

  const ref = el("strong");
  const desc = el("span", "description");

  highlight(ref, title(e));
  highlight(desc, description(e));

  const crowns = entryCrowns(e);

  if (crowns.length) {
    const heading = el("span", "entry-title");
    const badges = el("span", "entry-crowns");

    badges.append(...crowns.map((name) => crownIcon(name)));
    heading.append(ref, badges);
    summary.append(heading);
  } else {
    summary.append(ref);
  }

  summary.append(desc);

  if (LANG !== "en" && !translation(e).description)
    summary.append(el("span", "muted", tr("English fallback")));

  card.append(summary);

  card.addEventListener("toggle", () => {
    if (card.open && !card.querySelector(":scope > .expanded")) fillEntry(card, e, multi);
  });

  return card;
}

function fillEntry(card, e, multi = e.passages.length > 1) {
  if (card.querySelector(":scope > .expanded")) return;

  const panel = multi ? el("div", "expanded") : passagePanel(e, e.passages[0]);
  const explanation = translation(e).explanation ?? e.explanation;

  if (e.type !== "rule" && (explanation || e.type !== "ethical_concern")) {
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
      child.append(s, passagePanel(e, p, false));

      child.open = true;

      grid.append(child);
    }

    panel.append(grid, actionBar(e));
  }

  const tags = el("div", "entry-tags");

  for (const c of e.categories) {
    tags.append(el("span", "category-tag", label(c)));
  }

  panel.prepend(tags);
  panel.append(sourceList(e.sources ?? [], "Further reading"));
  card.append(panel);
}

function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function searchTerms() {
  return normalize($("search").value).trim().split(/\s+/).filter(Boolean);
}

function highlight(target, value) {
  const terms = searchTerms().filter((term) => term.length > 1);

  if (!terms.length) {
    target.textContent = value;

    return;
  }

  const plain = normalize(value);
  const ranges = [];

  for (const term of terms) {
    let start = plain.indexOf(term);

    while (start !== -1) {
      ranges.push([start, start + term.length]);

      start = plain.indexOf(term, start + term.length);
    }
  }

  const positions = [];
  let offset = 0;

  for (const ch of value) {
    for (let i = 0; i < normalize(ch).length; i++) positions.push(offset);

    offset += ch.length;
  }

  positions.push(value.length);
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);

  let cursor = 0;

  for (const [a, b] of ranges) {
    const start = positions[a];
    const end = positions[b];

    if (start < cursor || end <= start) continue;

    target.append(
      document.createTextNode(value.slice(cursor, start)),
      el("mark", "", value.slice(start, end)),
    );

    cursor = end;
  }

  target.append(document.createTextNode(value.slice(cursor)));
}

function matches(e, terms) {
  if (!terms.length) return true;

  const cacheKey = `${LANG}:${e.id}`;
  const cached = searchCache.get(cacheKey);

  if (cached !== undefined) return terms.every((t) => cached.includes(t));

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

  searchCache.set(cacheKey, text);

  return terms.every((t) => text.includes(t));
}

const BIBLE_ORDER = [
  "Genesis",
  "Exodus",
  "Leviticus",
  "Numbers",
  "Deuteronomy",
  "Joshua",
  "Judges",
  "Ruth",
  "1 Samuel",
  "2 Samuel",
  "1 Kings",
  "2 Kings",
  "1 Chronicles",
  "2 Chronicles",
  "Ezra",
  "Nehemiah",
  "Esther",
  "Job",
  "Psalms",
  "Proverbs",
  "Ecclesiastes",
  "Song of Solomon",
  "Isaiah",
  "Jeremiah",
  "Lamentations",
  "Ezekiel",
  "Daniel",
  "Hosea",
  "Joel",
  "Amos",
  "Obadiah",
  "Jonah",
  "Micah",
  "Nahum",
  "Habakkuk",
  "Zephaniah",
  "Haggai",
  "Zechariah",
  "Malachi",
  "Matthew",
  "Mark",
  "Luke",
  "John",
  "Acts",
  "Romans",
  "1 Corinthians",
  "2 Corinthians",
  "Galatians",
  "Ephesians",
  "Philippians",
  "Colossians",
  "1 Thessalonians",
  "2 Thessalonians",
  "1 Timothy",
  "2 Timothy",
  "Titus",
  "Philemon",
  "Hebrews",
  "James",
  "1 Peter",
  "2 Peter",
  "1 John",
  "2 John",
  "3 John",
  "Jude",
  "Revelation",
];

function passageOrder(p) {
  if (p.work === "Bible" || p.work === "Torah") {
    const index = BIBLE_ORDER.indexOf(p.book);

    return index === -1 ? 999 : index;
  }

  if (p.work === "Quran") return Number(/\((\d+):/.exec(p.reference)?.[1] ?? 999);

  return 999;
}

function renderList(target, items, previous) {
  if (!items.length) {
    target.append(el("p", "empty-state", tr("No matching entries.")));

    return;
  }

  const religions = new Map();

  for (const e of items) {
    const p = e.passages[0];
    const comparison = e.passages.length > 1 && unique(e.passages.map((p) => p.book)).length > 1;
    const book = comparison ? "Passage comparisons" : p.book;
    const workKey = key(p.work, e.tradition ?? "");
    const workTitle = tr(p.work) + (e.tradition ? " · " + tr(e.tradition) : "");

    if (!religions.has(e.religion)) religions.set(e.religion, new Map());

    const works = religions.get(e.religion);

    if (!works.has(workKey)) works.set(workKey, { title: workTitle, books: new Map() });

    const books = works.get(workKey).books;

    if (!books.has(book))
      books.set(book, {
        title: comparison ? tr(book) : localizedBook(e, p),
        order: comparison ? 1000 : passageOrder(p),
        items: [],
      });

    books.get(book).items.push(e);
  }

  for (const r of sortLabels(religions.keys())) {
    const group = el("section", "religion-group");
    const heading = el("div", "religion-title");

    heading.append(
      el("h2", "", label(r)),
      el("span", "muted", countLabel(items.filter((e) => e.religion === r).length)),
    );

    group.append(heading);

    const works = religions.get(r);

    for (const [, work] of [...works].sort((a, b) => a[1].title.localeCompare(b[1].title, LANG))) {
      const collection = el("section", "collection-group");

      collection.append(el("h3", "", work.title));

      for (const [, book] of [...work.books].sort(
        (a, b) =>
          a[1].order - b[1].order || a[1].title.localeCompare(b[1].title, LANG, { numeric: true }),
      )) {
        const bg = el("section", "book-group");
        const heading = el("h4", "book-heading", book.title);

        bg.append(heading);

        for (const e of book.items.sort(
          (a, b) =>
            passageOrder(a.passages[0]) - passageOrder(b.passages[0]) ||
            a.passages[0].reference.localeCompare(b.passages[0].reference, "en", { numeric: true }),
        )) {
          const card = entryCard(e);

          if (previous?.openEntries?.includes(e.id) || e.id === activeEntry) {
            card.open = true;

            fillEntry(card, e);
          }

          bg.append(card);
        }

        collection.append(bg);
      }

      group.append(collection);
    }

    target.append(group);
  }
}

function openEntry(id) {
  const node = [...$("results").querySelectorAll("details[data-entry-id]")].find(
    (n) => n.dataset.entryId === id,
  );

  if (!node) return;

  node.open = true;

  fillEntry(
    node,
    entries.find((e) => e.id === id),
  );

  requestAnimationFrame(() => node.scrollIntoView({ block: "start" }));
}

function openRandom(items) {
  if (view === "home" || !items.length) return;

  const choices = items.length > 1 ? items.filter((e) => e.id !== activeEntry) : items;
  const entry = choices[Math.floor(Math.random() * choices.length)];

  navigate(
    () => {
      activeEntry = entry.id;
    },
    { scroll: false },
  );

  openEntry(entry.id);
}

function renderToolbar(items) {
  const home = view === "home";
  const selected = Object.entries(filters).filter(([, value]) => value);

  $("page-meta").hidden = home;
  $("filter-count").hidden = !selected.length;
  $("filter-count").textContent = String(selected.length);
  $("results-title").hidden = home;
  $("results-title").textContent = tr(SECTIONS[section]);
  $("count").textContent = countLabel(items.length);
  $("random").hidden = home || !items.length;
  $("random").textContent = tr("Random passage");

  $("active-filters").replaceChildren();

  $("filter-row").hidden = !selected.length && !$("search").value.trim();

  for (const [name, value] of selected) {
    const text =
      name === "crowned"
        ? tr("Crowned passages only")
        : name === "book"
          ? $("book").selectedOptions[0]?.textContent
          : label(value);
    const chip = el("button", "filter-chip");

    chip.append(el("span", "", text ?? value), icon("close"));
    chip.setAttribute("aria-label", `${tr("Remove filter")}: ${text ?? value}`);

    chip.onclick = () =>
      navigate(() => {
        filters[name] = "";

        if (name === "religion") filters.book = "";
      });

    $("active-filters").append(chip);
  }

  if ($("search").value.trim()) {
    const chip = el("button", "filter-chip");

    chip.append(el("span", "", $("search").value), icon("close"));
    chip.setAttribute("aria-label", tr("Clear search"));

    chip.onclick = () => navigate(() => ($("search").value = ""));

    $("active-filters").append(chip);
  }
}

function render(preserve = true, restored = null) {
  if (!loaded) return;

  const previous = restored ?? (preserve ? snapshot() : null);

  localize();
  renderNav();
  updateFilters();

  const target = $("results");
  let items = current();

  target.replaceChildren();

  if (view === "home") renderHome(target, items);
  else {
    const terms = searchTerms();

    items = items.filter(
      (e) =>
        (!filters.religion || e.religion === filters.religion) &&
        (!filters.book || bookKeys(e).includes(filters.book)) &&
        (!filters.theme || e.categories.includes(filters.theme)) &&
        (!filters.crowned || entryCrowns(e).length > 0) &&
        matches(e, terms),
    );

    renderList(target, items, previous);
  }

  visibleItems = items;

  renderToolbar(items);
}

function readRoute() {
  const params = new URLSearchParams(location.search);
  const lang = params.get("lang");
  const requested = OLD_SECTIONS[params.get("section")] ?? params.get("section");

  if (Object.hasOwn(LANGUAGES, lang)) LANG = lang;

  section = Object.hasOwn(SECTIONS, requested) ? requested : "ethical_concern";
  view = params.get("view") === "list" ? "list" : "home";
  activeEntry = "";

  resetFilters();

  for (const name of Object.keys(filters)) filters[name] = params.get(name) ?? "";

  filters.crowned = filters.crowned === "1" ? "1" : "";

  $("search").value = params.get("q") ?? "";

  const id = params.get("id");
  const ref = params.get("ref") ?? params.get("reference");
  const found = id
    ? entries.find((e) => e.id === id)
    : ref
      ? entries.find(
          (e) => e.type === section && e.passages.map((p) => p.reference).join(" + ") === ref,
        )
      : null;

  if (found) {
    activeEntry = found.id;

    if (!params.has("view") || view !== "list" || section !== found.type) {
      resetFilters();

      section = found.type;
      view = "list";
      filters.religion = found.religion;
    }
  }

  if (view === "home" && (Object.values(filters).some(Boolean) || $("search").value.trim()))
    view = "list";

  return { found, missing: Boolean((id || ref) && !found) };
}

$("menu").onclick = () => {
  drawer.showModal();
  $("menu").setAttribute("aria-expanded", "true");
};

$("close-menu").onclick = () => drawer.close();

$("drawer-done").onclick = () => {
  if (view === "home") navigate(() => (view = "list"));

  drawer.close();
};

drawer.addEventListener("close", () => {
  $("menu").setAttribute("aria-expanded", "false");
  $("menu").focus();
});

drawer.addEventListener("click", (e) => {
  if (e.target !== drawer) return;

  const r = drawer.getBoundingClientRect();

  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    drawer.close();
});

$("home").onclick = goHome;

$("drawer-clear").onclick = () =>
  navigate(() => {
    Object.assign(filters, { religion: "", book: "", theme: "", crowned: "" });
  });

$("random").onclick = () => openRandom(visibleItems);

for (const name of ["religion", "book", "theme"])
  $(name).onchange = (e) => {
    const value = e.target.value;

    searchSession = false;

    navigate(() => {
      filters[name] = value;

      if (name === "religion") {
        filters.book = "";
        filters.theme = "";
      }

      if (name === "book") filters.theme = "";

      view = "list";
    });
  };

$("crowned").onchange = () => {
  const checked = $("crowned").checked;

  navigate(() => {
    filters.crowned = checked ? "1" : "";
    view = "list";
  });
};

$("search").addEventListener("input", () => {
  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {
    searchTimer = null;

    const first = !searchSession;

    navigate(
      () => {
        view = "list";
      },
      { replace: !first },
    );

    searchSession = document.activeElement === $("search");
  }, 140);
});

$("search").addEventListener("blur", () => {
  if (!searchTimer) searchSession = false;
});

for (const button of document.querySelectorAll("[data-language]"))
  button.onclick = () => {
    LANG = button.dataset.language;

    try {
      localStorage.setItem("unholy-language", LANG);
    } catch {}

    render();
    history.replaceState(snapshot(), "", routeURL());
  };

window.addEventListener("popstate", (event) => {
  if (!loaded) return;

  clearTimeout(searchTimer);

  searchTimer = null;
  searchSession = false;

  if (drawer.open) drawer.close();

  const route = readRoute();

  render(false, event.state);

  if (route.found && !event.state?.openEntries) openEntry(route.found.id);
  else requestAnimationFrame(() => window.scrollTo(0, event.state?.scroll ?? 0));
});

history.scrollRestoration = "manual";

$("back-top").onclick = () =>
  window.scrollTo({
    top: 0,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });

window.addEventListener("scroll", () => ($("back-top").hidden = window.scrollY < 600), {
  passive: true,
});

if ("ResizeObserver" in window)
  new ResizeObserver(() =>
    document.documentElement.style.setProperty(
      "--header-height",
      `${$("site-header").offsetHeight}px`,
    ),
  ).observe($("site-header"));

async function init() {
  localize();

  $("count").textContent = tr("Loading…");

  try {
    const response = await fetch("./generated/entries.json", { cache: "no-store" });

    if (!response.ok) throw Error(`HTTP ${response.status}`);

    entries = await response.json();

    if (!Array.isArray(entries)) throw Error("Invalid database");

    const route = readRoute();

    loaded = true;

    render(false);
    history.replaceState(snapshot(), "", routeURL());

    if (route.found) openEntry(route.found.id);
    else if (route.missing) $("results").prepend(el("p", "muted", tr("Entry not found.")));
  } catch (error) {
    console.error(error);

    $("page-meta").hidden = false;

    $("count").textContent = tr(
      "Could not load the database. Run the local server or check the build.",
    );
  }
}

init();

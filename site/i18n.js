// Interface strings and canonical labels, separate from entry translations.

const LANGUAGES = { en: "English", fr: "Français" };

const FR = {
  "Crown of Horror": "Couronne de l’horreur",
  "Crowns of Horror": "Couronnes de l’horreur",
  "Crown of Absurdity": "Couronne de l’absurdité",
  "Crowns of Absurdity": "Couronnes de l’absurdité",
  "Crown of Incoherence": "Couronne de l’incohérence",
  "Crowns of Incoherence": "Couronnes de l’incohérence",
  "Crown of Useless Rules": "Couronne des règles inutiles",
  "Crowns of Useless Rules": "Couronnes des règles inutiles",
  "Crowned passages only": "Passages couronnés uniquement",
  "Browse all passages": "Parcourir tous les passages",
  "Random passage": "Passage aléatoire",
  "Clear filters": "Effacer les filtres",
  "Show results": "Afficher les résultats",
  "Remove filter": "Retirer le filtre",
  "Clear search": "Effacer la recherche",
  "Back to top": "Retour en haut",
  Filters: "Filtres",
  Home: "Accueil",
  Section: "Section",
  Religion: "Religion",
  Book: "Livre",
  Theme: "Thème",
  Type: "Type",
  Language: "Langue",
  "Ethical concerns": "Questions éthiques",
  Contradictions: "Contradictions",
  Absurdities: "Absurdités",
  Rules: "Règles",
  "All religions": "Toutes les religions",
  "All books": "Tous les livres",
  "All themes": "Tous les thèmes",
  "All types": "Tous les types",
  "All rule types": "Tous les types de règles",
  "Rule type": "Type de règle",
  "Search references or keywords...": "Rechercher des références ou des mots-clés…",
  "Search passages": "Rechercher des passages",
  "Open filters": "Ouvrir les filtres",
  "Close filters": "Fermer les filtres",
  Sections: "Sections",
  "Sources and limitations": "Sources et limites",
  Sources: "Sources",
  "Further reading": "Pour aller plus loin",
  "Copy link": "Copier le lien",
  "Copy passage": "Copier le passage",
  "Copied!": "Copié !",
  "Copy failed": "Échec de la copie",
  "Show surrounding context": "Afficher le contexte",
  "Hide surrounding context": "Masquer le contexte",
  "Read full source": "Lire la source complète",
  "Passage text unavailable. See the sources below.":
    "Texte indisponible. Consultez les sources ci-dessous.",
  "English fallback": "Contenu en anglais (traduction indisponible)",
  "Translation license": "Licence de traduction",
  "What is the contradiction?": "Quelle est la contradiction ?",
  "What is the rule?": "Quelle est la règle ?",
  "Why is this included?": "Pourquoi ce passage figure-t-il ici ?",
  "Passage comparisons": "Comparaisons de passages",
  "Open passages": "Voir les passages",
  "No matching entries.": "Aucun résultat.",
  "Loading…": "Chargement…",
  "Could not load the database. Run the local server or check the build.":
    "Impossible de charger la base. Lancez le serveur local ou vérifiez la compilation.",
  "Entry not found.": "Entrée introuvable.",
  entries: "entrées",
  entry: "entrée",
  "Top themes": "Thèmes les plus fréquents",
  "Top types": "Types les plus fréquents",
  "Percentages are shares of category assignments.":
    "Les pourcentages représentent les parts des catégories attribuées.",
  "Counts describe this index, not religions or their followers.":
    "Les chiffres décrivent cet index, pas les religions ni leurs fidèles.",
  "Explore ethically controversial passages.": "Explorez les passages moralement controversés.",
  "Compare differing accounts and apparent tensions.":
    "Comparez les récits divergents et les tensions apparentes.",
  "Explore extraordinary claims and historical or scientific tensions.":
    "Explorez les affirmations extraordinaires et les tensions historiques ou scientifiques.",
  "Explore permissions, prohibitions, obligations, and discouraged actions in religious texts.":
    "Explorez les autorisations, les interdictions, les obligations et les actes déconseillés dans les textes religieux.",
  footnote:
    "Les descriptions présentent le point de vue éditorial de cet index, pas les convictions des fidèles. Les interprétations et les éditions peuvent différer. Consultez les sources. Les textes enregistrés sont affichés sans requête externe ; les liens ouvrent des sites tiers.",
  Christianity: "Christianisme",
  Islam: "Islam",
  Buddhism: "Bouddhisme",
  Hinduism: "Hindouisme",
  Jainism: "Jaïnisme",
  Judaism: "Judaïsme",
  Zoroastrianism: "Zoroastrisme",
  Numbers: "Nombres",
  Jonah: "Jonas",
  "1 Chronicles": "1 Chroniques",
  "2 Samuel": "2 Samuel",
  Bible: "Bible",
  Quran: "Coran",
  Hadith: "Hadith",
  "Book of Mormon": "Livre de Mormon",
  "Doctrine and Covenants": "Doctrine et Alliances",
  "Mass killing": "Massacres",
  "Supernatural claim": "Affirmation surnaturelle",
  "Conflicting accounts": "Récits divergents",
  Slavery: "Esclavage",
  "Forced marriage": "Mariage forcé",
  "Numerical discrepancies": "Écarts numériques",

  // Categories.
  Prohibition: "Interdiction",
  "Not recommended": "Déconseillé",
  Obligation: "Obligation",
  Permission: "Autorisation",
  "Animal cruelty": "Cruauté envers les animaux",
  "Caste discrimination": "Discrimination liée aux castes",
  "Children rights": "Droits des enfants",
  "Contextual tensions": "Tensions contextuelles",
  Deception: "Tromperie",
  Discrimination: "Discrimination",
  "Disproportionate punishment": "Châtiments disproportionnés",
  "Divine cruelty": "Cruauté divine",
  "Lgbt discrimination": "Discrimination LGBT",
  "Religious intolerance": "Intolérance religieuse",
  "Religious restrictions": "Restrictions religieuses",
  "Scientific tensions": "Tensions scientifiques",
  "Sexual ethics": "Éthique sexuelle",
  Warfare: "Guerre",
  "Women rights": "Droits des femmes",

  // Religious works.
  "Bhagavad Gita": "Bhagavad-Gîtâ",
  Manusmriti: "Lois de Manou",
  Mishnah: "Mishna",
  "Sutta Pitaka": "Corbeille des discours",
  Torah: "Torah",
  Vendidad: "Vendidad",
  "Vinaya Pitaka": "Corbeille de la discipline",
  "Gautama Dharmasutra": "Dharmasûtra de Gautama",
  "Mishneh Torah": "Mishné Torah",
  "Uttaradhyayana Sutra": "Uttaradhyayana Sûtra",

  // Bible books.
  "1 Corinthians": "1 Corinthiens",
  "1 Kings": "1 Rois",
  "1 Peter": "1 Pierre",
  "1 Samuel": "1 Samuel",
  "1 Timothy": "1 Timothée",
  "2 Chronicles": "2 Chroniques",
  "2 Corinthians": "2 Corinthiens",
  "2 John": "2 Jean",
  "2 Kings": "2 Rois",
  "2 Thessalonians": "2 Thessaloniciens",
  Acts: "Actes",
  Amos: "Amos",
  Colossians: "Colossiens",
  Daniel: "Daniel",
  Deuteronomy: "Deutéronome",
  Ephesians: "Éphésiens",
  Exodus: "Exode",
  Ezekiel: "Ézékiel",
  Ezra: "Esdras",
  Galatians: "Galates",
  Genesis: "Genèse",
  Hebrews: "Hébreux",
  Hosea: "Osée",
  Isaiah: "Ésaïe",
  James: "Jacques",
  Jeremiah: "Jérémie",
  Job: "Job",
  Joel: "Joël",
  John: "Jean",
  Joshua: "Josué",
  Jude: "Jude",
  Judges: "Juges",
  Leviticus: "Lévitique",
  Luke: "Luc",
  Mark: "Marc",
  Matthew: "Matthieu",
  Nehemiah: "Néhémie",
  Proverbs: "Proverbes",
  Psalms: "Psaumes",
  Revelation: "Apocalypse",
  Romans: "Romains",
  Titus: "Tite",
  Zechariah: "Zacharie",

  // Other book names.
  "Al-Haqqah": "L’Inéluctable",
  "Al-Inshiqaq": "La Déchirure",
  "Mishnah Ketubot": "Mishna Ketubot",
  "Mishnah Kiddushin": "Mishna Kiddushin",
  "Mishnah Sanhedrin": "Mishna Sanhedrin",
  "Mishnah Sotah": "Mishna Sotah",

  // Licenses and source labels.
  "Public domain": "Domaine public",
  "Public Domain": "Domaine public",
  "Le Talmud de Jérusalem, traduit par Moise Schwab, 1878-1890 [fr] - Sefaria (Public Domain)":
    "Le Talmud de Jérusalem, traduit par Moïse Schwab, 1878-1890 [fr] - Sefaria (domaine public)",
  "Sexual slavery forced marriage and sexual violence":
    "Esclavage sexuel, mariages forcés et violences sexuelles",
  "Warfare genocide and mass killing": "Guerres, génocides et massacres",
  "Cruel and disproportionate punishments": "Châtiments cruels et disproportionnés",
  "Collective punishment and divine cruelty": "Châtiments collectifs et cruauté divine",
  "Hell and eternal punishment": "Enfer et châtiments éternels",
  "Deception and moral double standards": "Tromperie et double morale",
  "Other restrictions and discriminatory rules": "Autres restrictions et règles discriminatoires",
  "Mathematical error": "Erreur mathématique",
  "Contradictory account": "Récit contradictoire",
  "Contextual error": "Erreur contextuelle",
  "Absurd claim": "Affirmation absurde",
  "Scientific error": "Erreur scientifique",
};

const EN = {
  footnote:
    "Descriptions reflect the editorial perspective of this index, not the beliefs of adherents. Interpretations and editions can differ. Check the linked sources. Stored texts are displayed without external requests; source links open third-party sites.",
  "Women rights": "Women's rights",
  "Children rights": "Children's rights",
  "Lgbt discrimination": "LGBT discrimination",
  "Sexual slavery forced marriage and sexual violence":
    "Sexual slavery, forced marriage and sexual violence",
  "Warfare genocide and mass killing": "Warfare, genocide and mass killing",
};

let LANG = "en";

try {
  if (Object.hasOwn(LANGUAGES, localStorage.getItem("unholy-language")))
    LANG = localStorage.getItem("unholy-language");
} catch {}

function tr(key) {
  return (LANG === "fr" ? FR[key] : EN[key]) ?? EN[key] ?? key;
}

function humanize(slug) {
  const s = slug.replaceAll("-", " ");

  return s.charAt(0).toUpperCase() + s.slice(1);
}

function label(value) {
  return tr(humanize(value));
}

function countLabel(n) {
  return `${new Intl.NumberFormat(LANG).format(n)} ${tr(n === 1 ? "entry" : "entries")}`;
}

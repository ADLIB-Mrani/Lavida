import { icon as I, logo, face, art, sprig, colors } from "./art.js";
import {
  day,
  at,
  esc as E,
  derive,
  seal,
  openVault,
  patterns,
  tags,
  moods,
  fields,
} from "./core.js";
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)];
const main = $("main"),
  dialog = $("dialog"),
  storageKey = "lavida.v1";
let snapshot = localStorage.getItem(storageKey),
  secret,
  entries = {},
  dar = localStorage.lang === "ma",
  view = 0,
  date = day(new Date()),
  month = at(date),
  dirty = false,
  worker,
  busy = false,
  pending,
  toastTimer,
  aiRun = false,
  revision = 0;
let promptIndex = Math.floor(at(date) / 86400000) % 5;
const today = () => day(new Date());
const t = (fr, ma) => (dar ? ma : fr);
const fmt = (
  d,
  opts = { weekday: "long", day: "numeric", month: "long", year: "numeric" },
) => at(d).toLocaleDateString("fr-FR", opts);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const labels = () => [
  t("Ma journée", "Nhari"),
  t("Mes émotions", "Ach kan7ess"),
  t("Mon objectif", "Ach baghi nwsel lih"),
  t("Ma force du jour", "Fin banat 9owti"),
  t("Ce qui me freine", "Ach kay7besni"),
];
const tagName = (v) =>
  dar
    ? [
        "L3a2ila",
        "S7ab",
        "Lkhedma",
        "L9raya",
        "Sport",
        "N3as",
        "L7ob",
        "Tbi3a",
        "We9ti",
        "Sse7a",
        "Flous",
        "Ibda3",
      ][tags.indexOf(v)]
    : v;
const moodName = (i) =>
  dar
    ? ["Khayeb bzaf", "Khayeb", "Ness ness", "Mzyan", "Zwin bzaf"][i]
    : moods[i];
const prompts = () =>
  dar
    ? [
        "Achno hiya l7aja sghira li fer7atek lyoma ?",
        "Chno bghiti ytbdel ghdda ?",
        "Chkon li 3taki ta9a lyoma ?",
        "Fach kenti mertah m3a rask ?",
        "Ach t3ellemti 3la rask lyoma ?",
      ]
    : [
        "Quel petit moment t’a fait sourire aujourd’hui ?",
        "Que voudrais-tu faire autrement demain ?",
        "Qui t’a donné de l’énergie aujourd’hui ?",
        "Quand t’es-tu senti pleinement toi-même ?",
        "Qu’as-tu appris sur toi aujourd’hui ?",
      ];
const btn = (a, s, ic = "", cl = "outline") =>
  `<button type="button" class="${cl}" data-a="${a}">${ic ? I(ic) : ""}${s}</button>`;
const small = (a, ic, title) =>
  `<button type="button" data-a="${a}" class="square" title="${title}" aria-label="${title}">${I(ic)}</button>`;
function toast(s) {
  $("#toast").textContent = s;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3800);
}
function modal(title, content) {
  dialog.innerHTML =
    `<div class="row"><h2>${title}</h2>${small("close", "X", "Fermer")}</div>` +
    content +
    '<p class="error" role="alert"></p>';
  if (!dialog.open) dialog.showModal();
}
const error = (s) => (dialog.open ? ($(".error").textContent = s) : toast(s));
const locked = () => snapshot && !secret;
function nav() {
  const names = [
    t("Journal", "Daftari"),
    t("Tendances", "Tatawor"),
    t("Mon livre", "Ktabi"),
    t("Bilan", "Khoulassa"),
  ];
  $("header").innerHTML =
    `<div class="bar"><button class="brand" data-a="nav0">${logo}Lavida</button><nav>${names.map((s, i) => btn("nav" + i, s, ["NotebookPen", "ChartNoAxesCombined", "BookOpen", "FileHeart"][i], view === i ? "active" : "")).join("")}</nav><div class="actions">${btn("lang", dar ? "Darija" : "FR", "Globe2", "lang")}${small("vault", "LockKeyhole", "Confidentialité et sauvegardes")}</div></div>`;
}
function render() {
  nav();
  if (locked()) {
    main.innerHTML = `<div class="locked card">${logo}<h1>${t("Journal verrouillé", "Daftarek msdoud")}</h1><p>${t("Saisis ton mot de passe pour retrouver tes pages.", "Dkhel lmot de passe bach t7ell daftarek.")}</p><form id="unlock"><input autocomplete="current-password" aria-label="Mot de passe" type="password" placeholder="Mot de passe" required><button class="primary">${I("LockKeyhole")} ${t("Déverrouiller", "7ell daftari")}</button></form>${btn("vault", "Sauvegardes", "Cloud", "plain")}</div>`;
    return;
  }
  const titles = [
    t("Mon journal", "Daftari"),
    t("Mes tendances", "Tatawor dyali"),
    t("Mon livre", "Ktabi"),
    t("Mon bilan", "Khoulassa"),
  ];
  const subs = [
    t(
      "Un moment pour toi, un jour à la fois.",
      "Khod chwia dyal lwe9t l rask.",
    ),
    t(
      "Observe les liens entre tes journées et tes émotions.",
      "Chouf kifach katbeddel l7ala dyalk.",
    ),
    t("Rassemble tes souvenirs en chapitres.", "Jme3 dikrayatek f ktab."),
    t(
      "Choisis ce que tu veux partager en séance.",
      "Khtar ach baghi twerri l tbib dyalk.",
    ),
  ];
  main.innerHTML = `<section class="banner">${art}<div class="intro"><div class="eyebrow">${I("CalendarDays")}${cap(fmt(view ? today() : date))}</div><h1>${titles[view]}</h1><div>${subs[view]}</div></div></section><div id="body"></div>`;
  if (!view) journal();
  else if (!Object.keys(entries).length)
    $("#body").innerHTML =
      `<section class="card empty">${I(["", "ChartNoAxesCombined", "BookOpen", "FileHeart"][view])}<h2>${t("Tout commence par une page", "Bda b awal saf7a")}</h2><p>${t("Enregistre une première journée pour retrouver ici tes " + ["", "tendances", "souvenirs", "notes pour la séance"][view] + ".", "Kteb 3la nharek bach yban hna.")}</p>${btn("nav0", t("Écrire dans mon journal", "Nkteb 3la nhari"), "Feather", "primary")}</section>`;
  else report();
}
function journal() {
  const e = entries[date];
  const placeholders = dar
    ? [
        "Ach tra lik lyoma ? Kteb b tari9tek…",
        "Chno 7ssiti o 3lach ?",
        "Ach baghi t7e99e9 ?",
        "Chno derti o fkhour bih ?",
        "Chno li s3ab 3lik ?",
      ]
    : [
        "Qu’est-ce qui a marqué ta journée ? Écris librement…",
        "Qu’as-tu ressenti, et à quel moment ?",
        "Un souhait, une prochaine étape…",
        "Une petite victoire, une qualité que tu as mobilisée…",
        "Une difficulté, une habitude à changer…",
      ];
  const field = (i, ic, rows = 2) =>
    `<label class="field"><span>${I(ic)}${i ? labels()[i] : t("Raconte ta journée", "7ki 3la nharek")}</span><textarea dir="auto" id="${fields[i]}" rows="${rows}" maxlength="16000" placeholder="${placeholders[i]}">${E(e?.[fields[i]])}</textarea></label>`;
  $("#body").innerHTML = `<div class="layout"><section class="card editor">
 <h2>${t("Comment te sens-tu", "Kifach kat7ess")}${date === today() ? t(" aujourd’hui", " lyoma") : ""} ?</h2>
 <div class="moods" role="radiogroup" aria-label="Humeur">${moods.map((_, i) => `<label><input type="radio" name="mood" value="${i}" ${e?.mood === i ? "checked" : ""}>${face(i)}<span>${moodName(i)}</span></label>`).join("")}</div>
 <div class="line"></div>${field(0, "PenLine", 4)}${field(1, "Heart")}
 <div class="field"><span>${I("Tags")}${t("Les thèmes de ta journée", "Ach kan f nharek")}</span><div class="chips">${tags.map((v) => `<label><input type="checkbox" value="${v}" ${e?.tags.includes(v) ? "checked" : ""}>${tagName(v)}</label>`).join("")}</div></div>
 <details ${e?.goal || e?.strength || e?.block ? "open" : ""}><summary>${I("Compass")}${t("Objectif, force et obstacle", "Lhadaf, l9owa o l3a2i9")}${I("ChevronDown")}</summary>${field(2, "Compass", 1)}${field(3, "Sun", 1)}${field(4, "Leaf", 1)}</details>
 <div class="footer">${e ? small("delete", "Trash2", "Supprimer la journée") : ""}<span>${I("LockKeyhole")}${t("Journal privé", "Daftar khass")}</span>${btn("save", e ? t("Mettre à jour", "7fed tbdelat") : t("Enregistrer", "7fed"), "Check", "primary")}</div>
 </section><aside><section class="card" id="calendar"></section>
 <section class="inspire">${sprig}<div class="row"><b>${I("Sparkles")}${t("Question du jour", "Sou2al lyoma")}</b>${small("shuffle", "RefreshCw", "Autre question")}</div><p id="prompt">${prompts()[promptIndex]}</p>${btn("use", t("Répondre", "Njaweb"), "ArrowRight", "plain")}</section>
 <section class="card mini">${btn("search", t("Rechercher une page", "9elleb f daftari"), "Search", "plain")}</section></aside></div>`;
  calendar();
  $(".editor").oninput = () => (dirty = true);
}
function calendar() {
  let y = month.getFullYear(),
    m = month.getMonth(),
    offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const last = new Date(y, m + 1, 0).getDate(),
    count = Math.ceil((offset + last) / 7) * 7;
  $("#calendar").innerHTML =
    `<div class="row"><h3>${cap(month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</h3><div>${small("prev", "ChevronLeft", "Mois précédent")}${small("next", "ChevronRight", "Mois suivant")}</div></div>
 <div class="grid">${["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"].map((s) => "<span>" + s + "</span>").join("")}${Array.from(
   { length: count },
   (_, i) => {
     const d = new Date(y, m, i - offset + 1),
       v = day(d),
       e = entries[v];
     return `<button data-a="date" data-day="${v}" aria-label="${fmt(v)}" ${v > today() ? "disabled" : ""} class="${v === date ? "selected" : v === today() ? "today" : d.getMonth() !== m ? "mute" : ""}">${d.getDate()}${e ? `<i style="background:${colors[e.mood]}"></i>` : ""}</button>`;
   },
 ).join(
   "",
 )}</div><div class="calfoot">${btn("today", t("Aujourd’hui", "Lyoma"), "CalendarDays", "plain")}<span>${Object.keys(entries).filter((k) => k.startsWith(day(month).slice(0, 7))).length} ${t("j. écrits", "iyam")}</span></div>`;
  $("#calendar [data-a=next]").disabled =
    day(month).slice(0, 7) >= today().slice(0, 7);
}
function confirmLeave() {
  return (
    (!dirty && !aiRun) ||
    confirm(
      t(
        "Quitter et perdre les modifications non enregistrées ?",
        "Wach bghiti tkhrej bla mat7fed ?",
      ),
    )
  );
}
function cancelAI() {
  worker?.terminate();
  worker = null;
  aiRun = false;
}
function change(v, d = date) {
  if (!confirmLeave()) return;
  dirty = false;
  cancelAI();
  revision++;
  view = v;
  date = d;
  month = at(d);
  dialog.close();
  render();
  scrollTo(0, 0);
}
function readEntry() {
  const checked = $("[name=mood]:checked");
  if (!checked) {
    toast(t("Choisis une humeur pour enregistrer.", "Khtar kifach kat7ess."));
    $(".moods").scrollIntoView({ block: "center" });
    return;
  }
  return {
    mood: Number(checked.value),
    tags: all(".chips :checked").map((n) => n.value),
    ...Object.fromEntries(fields.map((k) => [k, $("#" + k).value.trim()])),
  };
}
async function commit(data, key = secret) {
  const token = revision;
  const encoded = await seal(data, key);
  if (token !== revision) return;
  if (localStorage.getItem(storageKey) !== snapshot) throw Error("conflict");
  localStorage.setItem(storageKey, encoded);
  entries = data;
  secret = key;
  snapshot = encoded;
  dirty = false;
  dialog.close();
  render();
  toast(t("Journal enregistré et chiffré", "Daftarek t7fed"));
}
function passwordForm(setup) {
  modal(
    setup
      ? t("Protège ton journal", "7mi daftarek")
      : t("Restaurer une copie", "Rje3 sauvegarde"),
    `<p>${setup ? t("Choisis un mot de passe de 10 caractères minimum. Sans lui, tes pages seront irrécupérables. Elles restent dans ce navigateur. Pense à télécharger une sauvegarde.", "Khtar mot de passe fih 10 7orof aw kter. Bla bih ma ymkench trje3 daftarek. 7fed copie 3ndek.") : t("Entre le mot de passe du fichier. Vérifie la copie avant de remplacer ton journal local.", "Dkhel mot de passe dyal sauvegarde.")}</p><form id="${setup ? "setup" : "restore"}"><input type="password" required minlength="10" autocomplete="${setup ? "new" : "current"}-password" placeholder="Mot de passe du journal">${setup ? '<input type="password" required minlength="10" autocomplete="new-password" placeholder="Confirmation">' : ""}<button class="primary">${I("Lock")}${setup ? t("Chiffrer et enregistrer", "7fed") : t("Vérifier", "T2ekked")}</button></form>`,
  );
}
function vault() {
  modal(
    t("Mon espace privé", "Daftari lkhass"),
    `<p>${t("Les pages enregistrées sont chiffrées dans ce navigateur. Effacer ses données peut les supprimer. Le journal se verrouille après 15 minutes d’inactivité. Les brouillons non enregistrés seront perdus.", "Saf7at m7foudin ghir f had navigateur. Ila mse7t data ghadi ytmse7 daftarek. Kaysed mora 15 d9i9a bla 7araka, 7fed 9bel.")}</p><div class="stack">
 ${secret ? btn("lock", "Verrouiller maintenant", "LockKeyhole", "primary") : ""}
 ${snapshot ? btn("backup", "Télécharger la copie chiffrée", "Download") : ""}
 ${btn("import", "Restaurer un fichier", "Upload")}<input hidden type="file" id="file" accept=".json">
 ${btn("cloud", "Sauvegardes Appwrite", "Cloud")}${secret ? btn("erase", "Effacer le journal local", "Trash2", "danger") : ""}</div>`,
  );
}
function download(data, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([data], {
      type: name.endsWith("json")
        ? "application/json"
        : "text/plain;charset=utf-8",
    }),
  );
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
let cloud;
async function showCloud() {
  modal("Appwrite", "<p>Connexion…</p>");
  cloud = await import("./cloud.js");
  let user;
  try {
    user = await cloud.user();
  } catch (e) {
    if (e.code !== 401) throw e;
  }
  if (!dialog.open) return;
  if (!user)
    return modal(
      "Sauvegardes Appwrite",
      `<p>Facultatif. Seuls ton compte et les copies chiffrées que tu envoies sont stockés sur Appwrite. Utilise un mot de passe différent de celui du journal.</p><form id="account"><input required type="email" placeholder="E-mail" autocomplete="username"><input required minlength="10" type="password" placeholder="Mot de passe Appwrite" autocomplete="current-password"><button class="primary">Se connecter</button><button class="outline" value="new">Créer un compte</button></form>`,
    );
  const files = await cloud.list();
  if (dialog.open)
    modal(
      "Sauvegardes Appwrite",
      `<p>${E(user.email)} · Copies manuelles, chiffrées avant envoi. Les 100 dernières s’affichent ici.</p><div class="stack">${secret ? btn("upload", "Sauvegarder le journal enregistré", "Cloud", "primary") : ""}${btn("logout", "Déconnexion")}</div>${files.map((f) => `<div class="row" data-id="${E(f.$id)}">${new Date(f.$createdAt).toLocaleString("fr-FR")}<div>${small("retrieve", "ArrowDownToLine", "Restaurer")}${small("remove", "Trash2", "Supprimer")}</div></div>`).join("")}`,
    );
}
function search() {
  modal(
    t("Mes pages", "Saf7ati"),
    '<input id="query" placeholder="Date, thème ou mot-clé…"><div id="results"></div>',
  );
  const refresh = () =>
    ($("#results").innerHTML =
      Object.keys(entries)
        .sort()
        .reverse()
        .filter((d) =>
          [
            d,
            fmt(d),
            ...fields.map((k) => entries[d][k]),
            ...entries[d].tags.map(tagName),
          ]
            .join(" ")
            .toLowerCase()
            .includes($("#query").value.toLowerCase()),
        )
        .map(
          (d) =>
            `<button class="result" data-a="date" data-day="${d}">${face(entries[d].mood)}${fmt(d)}</button>`,
        )
        .join("") || "<p>Aucune page trouvée.</p>");
  $("#query").oninput = refresh;
  refresh();
}
const styles = [
  "Journal intime",
  "Récit poétique",
  "Chronique factuelle",
  "Lettre à mon futur moi",
];
function report() {
  const dates = Object.keys(entries).sort();
  $("#body").innerHTML =
    `<div class="layout reports"><section class="card output"></section><aside><section class="card settings"><h3>${I("Settings2")}${t("Ma sélection", "L2ikhtiyar dyali")}</h3>
 <label>Du<input id="start" type="date" value="${dates[0]}" max="${today()}"></label><label>Au<input id="end" type="date" value="${dates.at(-1)}" max="${today()}"></label>
 ${view === 2 ? `<label>Style du récit<select id="style">${styles.map((s) => "<option>" + s + "</option>").join("")}</select></label><label>Inspiration littéraire (IA)<input id="author" maxlength="80" placeholder="Nom d’un auteur, facultatif"></label>` : ""}
 ${view > 1 ? ["Humeur", "Thèmes", ...labels()].map((s, i) => `<label class="opt"><input type="checkbox" value="${["mood", "tags", ...fields][i]}" ${view === 3 ? (i < 2 ? "checked" : "") : i === 2 || i === 3 ? "checked" : ""}>${s}</label>`).join("") : ""}
 <details><summary>Journées incluses ${I("ChevronDown")}</summary>${dates
   .slice()
   .reverse()
   .map(
     (d) =>
       `<label class="opt"><input type="checkbox" checked class="include" value="${d}">${fmt(d)}</label>`,
   )
   .join("")}</details>
 </section></aside></div>`;
  $(".settings").onchange = (e) => {
    if (e.target.id === "author") return;
    if (!confirmLeave()) {
      if (e.target.type === "checkbox") e.target.checked = !e.target.checked;
      else e.target.value = e.target.dataset.old;
      return;
    }
    cancelAI();
    dirty = false;
    update();
  };
  update();
}
function selection() {
  const keys = all(".opt input.include:checked")
    .map((n) => n.value)
    .filter((d) => d >= $("#start").value && d <= $("#end").value)
    .reverse();
  return keys.map((d) => ({ ...entries[d], date: d }));
}
function update() {
  all(".settings input,.settings select").forEach(
    (n) => (n.dataset.old = n.value),
  );
  const rows = selection(),
    out = $(".output"),
    opts = all(".opt input:checked:not(.include)").map((n) => n.value);
  if (!rows.length || (!opts.length && view > 1)) {
    out.innerHTML =
      "<p>Choisis au moins une journée et une information à inclure.</p>";
    return;
  }
  const { avg, stats, high, low } = patterns(rows);
  const ai =
    btn(
      "ai",
      view === 1
        ? t("Réflexion avec l’IA", "Nsi7a b IA")
        : t("Écrire avec l’IA", "Kteb b IA"),
      "Sparkles",
      "primary",
    ) + '<div id="progress" role="status"></div>';
  const total =
    rows.length +
    " " +
    t("jour(s)", "iyam") +
    " · " +
    fmt(rows[0].date, { day: "numeric", month: "short", year: "numeric" }) +
    " – " +
    fmt(rows.at(-1).date, { day: "numeric", month: "short", year: "numeric" });
  const headline = `<small>${total}</small>`;
  if (view === 1) {
    const link = (item, up) =>
      item
        ? `<p><b>${tagName(item.tag)}</b> · ${up ? "+" : ""}${item.diff.toFixed(1)} ${t("point(s) en moyenne les jours avec ce thème par rapport aux autres jours.", "no9ta f lmo3addal mlli kaykon had thème.")} ${up ? t("Quelle partie de ces journées aimerais-tu retrouver ?", "Ach bghiti t3awed ?") : t("Qu’est-ce qui pourrait alléger une de ces journées ?", "Ach y9der ykheffef 3lik ?")}</p>`
        : "";
    out.innerHTML = `${headline}<h2>${t("Humeur moyenne", "L7ala f lmo3addal")} · ${avg.toFixed(1)} / 5</h2>
 <div class="bars">${rows
   .slice(-30)
   .map(
     (e) =>
       `<button data-a="date" data-day="${e.date}" title="${fmt(e.date)} · ${moodName(e.mood)}"><span style="height:${(e.mood + 1) * 20}%;background:${colors[e.mood]}"></span><small>${e.date.slice(-2)}</small></button>`,
   )
   .join("")}</div>
 <small>${t("Jusqu’aux 30 dernières pages. Clique sur une barre pour relire.", "Klik 3la nhar bach t9rah.")}</small>
 <h3>${t("Thèmes récurrents", "Ach kayt3awed")}</h3>
 ${stats.map((v) => `<div class="row stat"><b>${tagName(v.tag)}</b>${v.n} j. · ${v.value.toFixed(1)} / 5</div>`).join("") || "<p>Ajoute des thèmes à tes pages pour les comparer.</p>"}
 <div class="note">${link(high, true) + link(low, false) || t("Note tes thèmes plusieurs jours. Une comparaison demande au moins deux jours avec et deux sans le thème, avec un écart de 0,5 point ou plus.", "3ellem 3la thèmes dyal nharek bach ybano lforou9.")}<small>${t("Ces associations ne prouvent pas de lien de cause à effet.", "Had lforou9 ma kay3niwch belli hada howa sabab.")}</small></div>
 ${[2, 3, 4]
   .map((i) => {
     const values = rows
       .map((e) => e[fields[i]])
       .filter(Boolean)
       .reverse();
     return values.length
       ? `<h3>${labels()[i]}</h3>${values
           .slice(0, 5)
           .map((s) => '<p dir="auto">' + E(s) + "</p>")
           .join("")}`
       : "";
   })
   .join("")}
 ${ai}<div id="reflection" dir="auto"></div>`;
  } else {
    const book = view === 2,
      style = book ? $("#style").selectedIndex : 0;
    const title = book
      ? t("Mon histoire", "9issati")
      : t("Mes notes pour la séance", "No9at dyali l jalsa");
    const sections = rows
      .map((e, i) => {
        const text = [];
        if (opts.includes("mood"))
          text.push(moodName(e.mood) + " (" + (e.mood + 1) + "/5)");
        if (opts.includes("tags") && e.tags.length)
          text.push(e.tags.map(tagName).join(", "));
        fields.forEach((k, j) => {
          if (opts.includes(k) && e[k])
            text.push((book && j < 2 ? "" : labels()[j] + " — ") + e[k]);
        });
        if (!text.length) return "";
        const d = cap(fmt(e.date));
        const heading = book
          ? [
              "Chapitre " + (i + 1) + " · " + d,
              "✧  " + d + "  ✧",
              e.date,
              d + "\n\nÀ toi qui me reliras,",
            ][style]
          : d;
        return heading + "\n" + text.join(book && style !== 2 ? "\n\n" : "\n");
      })
      .filter(Boolean);
    if (!sections.length) {
      out.innerHTML = "<p>Les champs sélectionnés sont vides.</p>";
      return;
    }
    const draft =
      title +
      "\n\n" +
      (!book && opts.includes("mood")
        ? total +
          " · " +
          t("Humeur moyenne", "L7ala f lmo3addal") +
          " " +
          avg.toFixed(1) +
          "/5\n\n"
        : "") +
      sections.join("\n\n") +
      (style === 3 ? "\n\nAvec tendresse,\nMoi." : "");
    out.innerHTML = `${headline}<h2>${t("Aperçu modifiable", "9ra o beddel")}</h2><p>${book ? t("Tes propres mots, mis en page. L’IA peut les réécrire dans le style choisi.", "Hadchi b klamk. L’IA t9der t3awed tketbo.") : t("Seules les informations cochées apparaissent. Relis le texte avant de le donner à ton psy.", "Ghir dakchi li khtarti. 9ra 9bel mat3tih l tbib.")}</p>
 <textarea dir="auto" id="draft" aria-label="Aperçu modifiable" rows="15">${E(draft)}</textarea><p class="hint">Les changements de cet aperçu sont temporaires. Les exports sont en clair.</p><div class="wrap">${btn("print", "PDF / Imprimer", "Printer", book ? "outline" : "primary")}${btn("text", "Texte", "Download")}${book ? ai : ""}</div>`;
    $("#draft").oninput = () => (dirty = true);
  }
}
function askAI() {
  if (!navigator.gpu)
    return modal(
      "IA locale",
      "<p>WebGPU est indisponible sur cet appareil. Utilise un navigateur compatible avec accélération graphique. Les tendances et le livre restent accessibles sans IA.</p>",
    );
  const scope =
    view === 2
      ? "L’IA réécrira l’aperçu en remplaçant son texte."
      : "L’IA lira les notes et les émotions de la période sélectionnée.";
  modal(
    "IA sur cet appareil",
    `<p>${scope} Le modèle Qwen 2.5 (1,5 milliard de paramètres) demande environ 1 Go de téléchargement au premier usage et un GPU compatible. Le texte reste dans ce navigateur.</p><p>Le résultat peut contenir des erreurs. Relis-le. Aucune évaluation médicale.</p>${btn("generate", "Continuer", "Sparkles", "primary")}`,
  );
}
function generate() {
  dialog.close();
  const book = view === 2,
    rows = selection();
  const data = book
    ? $("#draft").value
    : rows
        .map((e) =>
          [
            e.date,
            moodName(e.mood),
            ...e.tags,
            ...fields.map((k) => e[k]),
          ].join(" · "),
        )
        .join("\n");
  const instruction =
    (book
      ? "Rewrite the selected diary as a short faithful first person memoir. Style: " +
        $("#style").value +
        ". Literary inspiration (name only, no quotes): " +
        ($("#author").value.trim() || "none") +
        ". Keep dates, voice and facts. Only output the story."
      : "Identify one recurring theme, one strength or obstacle with an example if supported, and suggest one small optional everyday action toward a stated goal. Ask one thoughtful question. Keep it brief.") +
    (dar ? " Respond in Moroccan Darija." : " Réponds uniquement en français.");
  const progress = $("#progress");
  const finish = () => {
    aiRun = false;
    $("[data-a=ai]").disabled = false;
    if (book) $("#draft").readOnly = false;
  };
  const fail = () => {
    finish();
    cancelAI();
    progress.textContent =
      "IA indisponible. Vérifie la connexion et la compatibilité WebGPU. Ton texte a été conservé.";
  };
  worker = new Worker("./worker.js", { type: "module" });
  worker.onerror = fail;
  const parts = data.match(/[\s\S]{1,2100}/gu) || [""];
  let index = 0,
    results = [];
  const next = () => worker.postMessage({ instruction, content: parts[index] });
  const show = (s) =>
    (progress.innerHTML = s + " · " + btn("cancelAI", "Annuler", "", "plain"));
  worker.onmessage = ({ data: r }) => {
    if (r.failed) return fail();
    if (!r.result) return show("Modèle · " + r.progress + " %");
    results.push(r.result);
    if (++index < parts.length) {
      show("Passage " + (index + 1) + " / " + parts.length);
      next();
      return;
    }
    finish();
    cancelAI();
    if (book) {
      $("#draft").value = results.join("\n\n");
      dirty = true;
    } else $("#reflection").textContent = results.join("\n\n");
    progress.textContent =
      "Texte généré par IA à vérifier. " +
      (parts.length > 1 ? "Chaque passage a été traité séparément." : "");
  };
  aiRun = true;
  $("[data-a=ai]").disabled = true;
  if (book) $("#draft").readOnly = true;
  show("Préparation…");
  next();
}
let timer;
function lock() {
  revision++;
  cancelAI();
  secret = null;
  entries = {};
  dirty = false;
  pending = null;
  dialog.close();
  dialog.innerHTML = "";
  $("#print").textContent = "";
  view = 0;
  date = today();
  month = at(date);
  document.title = "Lavida — Journal personnel";
  render();
}
function resetTimer() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (secret) lock();
  }, 900000);
}
for (const ev of ["pointerdown", "keydown", "input", "scroll"])
  addEventListener(ev, resetTimer, true);
addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
addEventListener("storage", (e) => {
  if (e.key === storageKey || !e.key) {
    if (!dirty) {
      snapshot = localStorage.getItem(storageKey);
      lock();
    } else
      toast(
        "Journal modifié ailleurs. Copie ton brouillon avant de recharger.",
      );
  }
});
dialog.onclose = () => {
  dialog.innerHTML = "";
  pending = null;
};
async function run(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    error(
      e.name === "QuotaExceededError"
        ? "Stockage plein. Télécharge une copie."
        : e.message === "conflict"
          ? "Modifié ailleurs. Copie ton texte puis recharge la page."
          : e.code === 401
            ? "Identifiants incorrects ou session expirée."
            : e.code === 409
              ? "Adresse déjà utilisée. Connecte-toi."
              : "Opération impossible. Vérifie tes données et la connexion.",
    );
  } finally {
    busy = false;
  }
}
document.onsubmit = (event) => {
  event.preventDefault();
  const form = event.target,
    [a, b] = form.querySelectorAll("input");
  run(async () => {
    if (form.id === "setup") {
      if (a.value !== b.value) return error("Mots de passe différents.");
      const e = readEntry();
      if (e) await commit({ [date]: e }, await derive(a.value));
    } else if (form.id === "account") {
      await cloud.login(
        a.value.trim(),
        b.value,
        event.submitter.value === "new",
      );
      await showCloud();
    } else {
      const token = revision,
        restore = form.id === "restore";
      let vaultData;
      try {
        vaultData = await openVault(restore ? pending : snapshot, a.value);
      } catch {
        return error("Mot de passe incorrect ou fichier illisible.");
      }
      if (token !== revision) return;
      if (restore) {
        if (
          !confirm(
            "Restaurer " +
              Object.keys(vaultData.entries).length +
              " journée(s) ? Le journal local et les modifications en cours seront remplacés.",
          )
        )
          return;
        if (snapshot) download(snapshot, "lavida-avant-restauration.json");
        await commit(vaultData.entries, vaultData.secret);
      } else {
        secret = vaultData.secret;
        entries = vaultData.entries;
      }
      dirty = false;
      change(0, today());
      resetTimer();
    }
  });
};
document.onchange = (e) => {
  if (e.target.id === "file" && e.target.files[0])
    run(async () => {
      const f = e.target.files[0];
      if (f.size > 10000000) throw Error();
      pending = await f.text();
      passwordForm(false);
    });
};
document.onclick = (event) => {
  const el = event.target.closest("button[data-a]");
  if (!el) return;
  const a = el.dataset.a,
    id = el.closest("[data-id]")?.dataset.id;
  run(async () => {
    if (a.startsWith("nav")) {
      if (!locked() && view !== +a.at(-1)) change(+a.at(-1));
      return;
    }
    switch (a) {
      case "lang": {
        const draft =
          !view && !locked()
            ? {
                fields: fields.map((k) => $("#" + k).value),
                mood: $("[name=mood]:checked")?.value,
                tags: all(".chips :checked").map((n) => n.value),
                details: $("details").open,
              }
            : null;
        if (!draft && !confirmLeave()) return;
        if (!draft) dirty = false;
        cancelAI();
        dar = !dar;
        localStorage.lang = dar ? "ma" : "fr";
        render();
        if (draft) {
          fields.forEach((k, i) => ($("#" + k).value = draft.fields[i]));
          all("[name=mood]").forEach(
            (n) => (n.checked = n.value === draft.mood),
          );
          all(".chips input").forEach(
            (n) => (n.checked = draft.tags.includes(n.value)),
          );
          $("details").open = draft.details;
        }
        break;
      }
      case "vault":
        vault();
        break;
      case "close":
        dialog.close();
        break;
      case "save": {
        const e = readEntry();
        if (!e) return;
        if (!secret) return passwordForm(true);
        await commit({ ...entries, [date]: e });
        break;
      }
      case "delete":
        if (
          confirm("Supprimer définitivement cette journée du journal local ?")
        ) {
          const copy = { ...entries };
          delete copy[date];
          await commit(copy);
        }
        break;
      case "prev":
      case "next":
        month = new Date(
          month.getFullYear(),
          month.getMonth() + (a === "next" ? 1 : -1),
          1,
        );
        calendar();
        break;
      case "today":
      case "date":
        change(0, el.dataset.day || today());
        break;
      case "shuffle":
        promptIndex = (promptIndex + 1) % prompts().length;
        $("#prompt").textContent = prompts()[promptIndex];
        break;
      case "use": {
        const s = $("#story");
        s.value += (s.value ? "\n\n" : "") + prompts()[promptIndex] + "\n";
        s.focus();
        dirty = true;
        break;
      }
      case "search":
        search();
        break;
      case "lock":
        if (confirmLeave()) lock();
        break;
      case "backup":
        download(snapshot, "lavida-" + today() + ".json");
        break;
      case "import":
        $("#file").click();
        break;
      case "cloud":
        await showCloud();
        break;
      case "upload":
        await cloud.backup(snapshot);
        await showCloud();
        break;
      case "logout":
        await cloud.logout();
        vault();
        break;
      case "retrieve":
        pending = await cloud.restore(id);
        passwordForm(false);
        break;
      case "remove":
        if (confirm("Effacer cette copie distante ?")) {
          await cloud.remove(id);
          await showCloud();
        }
        break;
      case "erase":
        if (localStorage.getItem(storageKey) !== snapshot)
          throw Error("conflict");
        if (
          confirm(
            "Effacer le journal de ce navigateur, y compris les brouillons ? Action irréversible.",
          )
        ) {
          localStorage.removeItem(storageKey);
          snapshot = null;
          lock();
        }
        break;
      case "print":
        $("#print").textContent = $("#draft").value;
        window.print();
        $("#print").textContent = "";
        break;
      case "text":
        download(
          $("#draft").value,
          view === 2 ? "mon-livre.txt" : "mon-bilan.txt",
        );
        break;
      case "ai":
        askAI();
        break;
      case "generate":
        generate();
        break;
      case "cancelAI":
        cancelAI();
        $("#progress").textContent = "";
        $("[data-a=ai]").disabled = false;
        if ($("#draft")) $("#draft").readOnly = false;
        break;
    }
  });
};
render();

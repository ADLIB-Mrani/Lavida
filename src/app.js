import {
  metrics,
  emotions,
  measures,
  groups,
  recurring,
  eventFile,
  passages,
} from "./journey.js";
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
    t("Objectifs", "Ahdafi"),
  ];
  $("header").innerHTML =
    `<div class="bar"><button class="brand" data-a="nav0">${logo}Lavida</button><nav>${names.map((s, i) => btn("nav" + i, s, ["NotebookPen", "ChartNoAxesCombined", "BookOpen", "FileHeart", "Compass"][i], view === i ? "active" : "")).join("")}</nav><div class="actions">${btn("lang", dar ? "Darija" : "FR", "Globe2", "lang")}${small("vault", "LockKeyhole", "Confidentialité et sauvegardes")}</div></div>`;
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
    t("Mes objectifs", "Ahdafi"),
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
  subs.push(
    t("De tes envies à tes prochaines actions.", "Men l2a7lam l khotwat."),
  );
  main.innerHTML = `<section class="banner">${art}<div class="intro"><div class="eyebrow">${I("CalendarDays")}${cap(fmt(view ? today() : date))}</div><h1>${titles[view]}</h1><div>${subs[view]}</div></div></section><div id="body"></div>`;
  if (!view) journal();
  else if (view === 4) journey();
  else if (!Object.keys(entries).length && !(view === 2 && manuscript))
    $("#body").innerHTML =
      `<section class="card empty">${I(["", "ChartNoAxesCombined", "BookOpen", "FileHeart"][view])}<h2>${t("Tout commence par une page", "Bda b awal saf7a")}</h2><p>${t("Enregistre une première journée pour retrouver ici tes " + ["", "tendances", "souvenirs", "notes pour la séance"][view] + ".", "Kteb 3la nharek bach yban hna.")}</p>${btn("nav0", t("Écrire dans mon journal", "Nkteb 3la nhari"), "Feather", "primary")}</section>`;
  else report();
}
let manuscript = null;
const metricName = (k) =>
  ({
    sleep: t("Sommeil", "N3as"),
    energy: t("Énergie", "Ta9a"),
    stress: t("Stress", "Stress"),
  })[k];
const emotionName = (s) =>
  dar
    ? [
        "Fer7a",
        "Ra7a",
        "Fakhr",
        "Imtinan",
        "7ozn",
        "Khouf",
        "Ghadab",
        "We7da",
        "I7bat",
        "Amal",
      ][emotions.indexOf(s)]
    : s;
const states = () => ({
  active: t("En cours", "Mazal"),
  stuck: t("Bloqué", "M3ettel"),
  done: t("Atteint", "Wselt"),
});
const status = (e) => states()[e.status || "active"];
const allRows = () =>
  Object.keys(entries)
    .sort()
    .map((date) => ({ ...entries[date], date }));
const objectives = () => groups(allRows(), "goal");
const val = (k, x) =>
  x.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) +
  (k === "sleep" ? " h" : " / 5");
function daily(e) {
  return `<div class="vitals">${metrics.map((k) => `<label>${metricName(k)}${k === "sleep" ? `<input type="number" step="0.25" min="0" max="24" id="sleep" placeholder="${t("Heures", "Sway3")}" value="${e?.sleep ?? ""}">` : `<select id="${k}"><option value="">— / 5</option>${[1, 2, 3, 4, 5].map((i) => `<option value="${i}" ${e?.[k] === i ? "selected" : ""}>${i} / 5</option>`).join("")}</select>`}</label>`).join("")}</div>`;
}
function emotionBar(e) {
  return `<div class="chips emotions">${emotions.map((v) => `<label><input type="checkbox" value="${v}" ${e?.emotions?.includes(v) ? "checked" : ""}>${emotionName(v)}</label>`).join("")}</div>`;
}
function goalInput(e) {
  const list = objectives().filter((g) => g.last.date <= date);
  return `${list.length ? `<label class="picker">${t("Reprendre un objectif", "Kemmel hadaf")}<select id="existing"><option value="">${t("Choisir dans mon parcours", "Khtar hadaf")}</option>${list.map((g, i) => `<option value="${i}">${E(g.title.slice(0, 90))}</option>`).join("")}</select></label>` : ""}
 <label class="field"><span>${I("Compass")}${labels()[2]}</span><textarea rows="1" dir="auto" maxlength="16000" id="goal" placeholder="${t("Par exemple, reprendre le dessin", "Matalan, nrje3 nrssem")}">${E(e?.goal)}</textarea></label>
 <div class="steps"><label>${t("Où j’en suis", "Fin wselt")}<select id="status">${Object.entries(
   states(),
 )
   .map(
     ([k, v]) =>
       `<option value="${k}" ${e?.status === k ? "selected" : ""}>${v}</option>`,
   )
   .join(
     "",
   )}</select></label><label>${t("Mon prochain pas", "Khotwa jaya")}<input id="next" maxlength="300" dir="auto" value="${E(e?.next)}" placeholder="${t("Dessiner 10 minutes", "Nrsem 10 d9aye9")}"></label></div>`;
}
function readExtra() {
  return {
    sleep: $("#sleep").value === "" ? null : Number($("#sleep").value),
    energy: Number($("#energy").value) || null,
    stress: Number($("#stress").value) || null,
    emotions: all(".emotions :checked").map((n) => n.value),
    next: $("#next").value.trim(),
    status: $("#status").value,
    memory: $("#memory").value.trim(),
  };
}
function fillGoal(i) {
  const g = objectives().filter((g) => g.last.date <= date)[i];
  if (!g) return;
  $("#goals").open = true;
  $("#goal").value = g.title;
  $("#status").value = g.last.status || "active";
  $("#next").value = g.last.next || "";
  dirty = true;
  $("#goal").focus();
}
function journey() {
  const gs = objectives(),
    n = gs.filter((g) => g.last.status === "done").length;
  $("#body").innerHTML =
    `<div class="layout"><div class="stack"><div class="card"><div class="row"><h2>${t("Mon parcours", "Massari")}</h2>${btn("newGoal", t("Objectif du jour", "Hadaf lyoma"), "PenLine", "primary")}</div>
 <p>${t("Choisis un objectif par jour. Reprends son nom dans une autre page pour y ajouter une étape.", "3awed khtar nafs lhadaf f daftarek bach ttbbe3 tatawor dyalk.")}</p>
 <div class="counts">${Object.entries(states())
   .map(
     ([k, v]) =>
       `<div><strong>${gs.filter((g) => (g.last.status || "active") === k).length}</strong>${v}</div>`,
   )
   .join("")}</div></div>
 ${gs
   .map(
     (
       g,
       i,
     ) => `<section class="card track"><div class="row"><span class="badge ${g.last.status || "active"}">${status(g.last)}</span><small>${g.items.length} · ${fmt(g.last.date)}</small></div>
 <h2 dir="auto">${E(g.title)}</h2>
 ${[
   ["next", t("Prochain pas", "Khotwa jaya")],
   ["strength", labels()[3]],
   ["block", labels()[4]],
 ]
   .map(([k, v]) =>
     g.last[k]
       ? `<p><b>${v}</b><span dir="auto">${E(g.last[k])}</span></p>`
       : "",
   )
   .join("")}
 <details><summary>${t("Voir le chemin parcouru", "Chouf lmassar")}${I("ChevronDown")}</summary>${g.items
   .slice()
   .reverse()
   .map(
     (e) =>
       `<button data-a="date" class="history" data-day="${e.date}">${face(e.mood)}<span>${fmt(e.date)} · ${status(e)}<small>${E(e.next || e.block || e.strength)}</small></span>${I("ChevronRight")}</button>`,
   )
   .join("")}</details>
 <div class="wrap" data-goal="${i}">${btn("continueGoal", t("Suivre aujourd’hui", "Tbbe3 lyoma"), "ArrowRight", "primary")}${g.last.status !== "done" ? btn("reminder", t("Planifier", "Planifi"), "CalendarDays") : ""}</div></section>`,
   )
   .join("")}</div>
 <aside><div class="inspire">${sprig}<b>${I("Sparkles")}${t("Un pas à la fois", "Khotwa b khotwa")}</b><p>${n ? t(n + " objectif(s) atteint(s). Qu’est-ce qui t’a aidé à avancer ?", "Ach li 3awnek twsel ?") : t("Quelle petite action peux-tu faire en dix minutes ?", "Ach t9der dir f 10 d9aye9 ?")}</p></div>
 ${repeats(allRows())}</aside></div>`;
}
function repeats(rows) {
  return ["strength", "block"]
    .map((k, i) => {
      const values = recurring(rows, k);
      return values.length
        ? `<section class="card mini"><h3>${I(i ? "Leaf" : "Sun")}${i ? t("Mes obstacles", "L3awa2i9") : t("Mes forces", "No9at 9owti")}</h3>${values.map((g) => `<div class="row stat"><span dir="auto">${E(g.title)}</span><small>×${g.items.length}</small></div>`).join("")}</section>`
        : "";
    })
    .join("");
}
function interviewer() {
  const q = dar
    ? [
        "Khtar nhar",
        "Fin kberti ? Ach ba9i f balek men had lblassa ?",
        "Chkon bdel lik 7yatek ? 7ki 3la wa7ed lmow9if.",
        "Achmen 9arar bdel tri9ek ?",
        "Achmen 7aja s3iba fotti ? Ach 3awnek ?",
        "Chno bghiti yb9a f bal nass 3lik ?",
      ]
    : [
        "Sans question",
        "Enfance · Quel lieu de ton enfance peux-tu encore décrire les yeux fermés ?",
        "Rencontre · Qui a changé ta façon de voir le monde ? Raconte une scène précise.",
        "Tournant · Quel choix a changé la suite de ton histoire ?",
        "Épreuve · Qui ou quoi t’a aidé à traverser ce moment ?",
        "Héritage · Que voudrais-tu transmettre à ceux qui te liront ?",
      ];
  modal(
    t("Un souvenir à raconter", "Dikra bghit n7kiha"),
    `<p>${t("Choisis la date de ta page et une question si tu veux. Tu pourras compléter une page déjà écrite.", "Khtar nhar o sou2al bach tbda.")}</p><form id="interview"><input aria-label="Date" type="date" min="1000-01-01" max="${today()}" value="${date}" required><select aria-label="Question" id="question">${q.map((p, i) => `<option value="${i}">${p}</option>`).join("")}</select><p id="questionText"></p><button class="primary">${t("Ouvrir cette page", "7ell saf7a")}</button></form>`,
  );
  $("#question").onchange = () =>
    ($("#questionText").textContent = $("#question").selectedIndex
      ? $("#question").selectedOptions[0].textContent
      : "");
}

function comparisons(rows) {
  const ms = measures(rows).filter(Boolean);
  const feelings = recurring(rows, "emotions");
  const gs = groups(rows, "goal");
  const g = gs.find((g) => g.last.status !== "done");
  const { high, low } = patterns(rows);
  const prompt = g
    ? g.last.next
      ? t(
          "Pour « " +
            g.title +
            " », tu avais prévu « " +
            g.last.next +
            " ». Quel créneau peux-tu lui réserver ?",
          "F « " + g.title + " », imta t9der dir « " + g.last.next + " » ?",
        )
      : g.last.block
        ? t(
            "Tu as noté « " +
              g.last.block +
              " » pour « " +
              g.title +
              " ». Quelle version plus simple de cet objectif pourrais-tu essayer ?",
            "Ach t9der tbessel f « " + g.title + " » ?",
          )
        : t(
            "Découpe « " +
              g.title +
              " » en une action que tu peux tenter demain.",
            "9sem « " + g.title + " » l khotwa sghira t9der dirha ghdda.",
          )
    : high
      ? t(
          "Repense à une journée avec le thème « " +
            tagName(high.tag) +
            " ». Quel moment précis aimerais-tu reproduire ?",
          "Ach bghiti t3awed men « " + tagName(high.tag) + " » ?",
        )
      : low
        ? t(
            "Compare deux journées autour du thème « " +
              tagName(low.tag) +
              " ». Qu’est-ce qui a fait la différence ?",
            "Ach kaybdel nharek m3a « " + tagName(low.tag) + " » ?",
          )
        : t(
            "Note un moment qui te donne de l’énergie et un autre qui t’en prend. Que changerais-tu demain ?",
            "Kteb ach kay3tik ta9a o ach kay3iyik. Ach t9der tbdel ghdda ?",
          );
  return `<div class="counts">${ms.map((m) => `<div>${metricName(m.k)}<strong>${val(m.k, m.avg)}</strong><small>${m.n} ${t("jour(s)", "iyam")}</small></div>`).join("")}</div>
 ${ms
   .filter((m) => m.above != null)
   .map(
     (m) =>
       `<p><b>${metricName(m.k)}</b>${t("Humeur moyenne à partir de", "L7ala mn")} ${val(m.k, m.avg)} · ${val("mood", m.above)} (${m.h} j.)<br>${t("En dessous", "Ta7t")} · ${val("mood", m.below)} (${m.l} j.)</p>`,
   )
   .join("")}
 ${ms.length ? `<small>${t("Comparaison autour de ta moyenne exacte si chaque groupe compte au moins deux jours. Les jours sans mesure sont exclus. Un lien ne prouve pas une cause.", "Kan9arno mlli ykono jouj iyam ola kter f kol groupe. Hadchi ma kay3nich belli hada howa sabab.")}</small>` : ""}
 ${feelings.length ? `<h3>${t("Émotions les plus notées", "L2a7asis li kayt3awdo")}</h3>${feelings.map((g) => `<div class="emotionStat"><span>${emotionName(g.title)}</span><i><em style="width:${(100 * g.items.length) / rows.length}%"></em></i>${g.items.length} j.</div>`).join("")}` : ""}
 <div class="note"><b>${I("Lightbulb")}${t("Une piste à explorer", "Fikra tjerebha")}</b><p dir="auto">${E(prompt)}</p>${btn("nav4", t("Voir mes objectifs", "Chouf ahdafi"), "ArrowRight", "plain")}</div>`;
}
const extraKeys = ["emotions", "sleep", "energy", "stress", "next", "memory"];
const extraLabels = () => [
  t("Émotions choisies", "L2a7asis"),
  ...metrics.map(metricName),
  t("Prochain pas", "Khotwa jaya"),
  t("Titre du souvenir", "Smiya dyal dikra"),
];
function extraText(e, k) {
  if (k === "emotions") return e.emotions?.map(emotionName).join(", ");
  if (metrics.includes(k)) return e[k] == null ? "" : val(k, e[k]);
  return e[k];
}
function contextForAI(rows) {
  const { high, low } = patterns(rows);
  const evidence = {
    days: rows.length,
    associations: [high, low].filter(Boolean),
    metrics: measures(rows).filter(Boolean),
    goals: groups(rows, "goal")
      .slice(0, 3)
      .map((g) => [
        g.title.slice(0, 100),
        status(g.last),
        g.last.next?.slice(0, 100),
      ]),
    strengths: recurring(rows, "strength").map((g) => g.title.slice(0, 65)),
    obstacles: recurring(rows, "block").map((g) => g.title.slice(0, 65)),
  };
  return (
    JSON.stringify(evidence).slice(0, 1700) +
    "\n" +
    rows
      .slice(-3)
      .map((e) =>
        [e.date, e.story.slice(0, 120), e.feel.slice(0, 100), e.emotions].join(
          " · ",
        ),
      )
      .join("\n")
  );
}
function bookSettings() {
  return `<label>${t("Titre du livre", "Smiya dyal lktab")}<input id="bookTitle" maxlength="120" placeholder="${t("Mon histoire", "9issati")}" dir="auto"></label><label>${t("Signature", "Taw9i3")}<input id="by" maxlength="80" placeholder="${t("Prénom ou pseudonyme", "Smiytek")}" dir="auto"></label>
 <label>${t("Un chapitre par…", "Fasl l kol…")}<select id="groupBy"><option value="month">${t("Mois", "Chher")}</option><option value="year">${t("Année", "3am")}</option><option value="day">${t("Journée", "Nhar")}</option></select></label>
 <label class="opt"><input type="checkbox" id="favorites">${t("Souvenirs titrés uniquement", "Ghir dikrayat b smiya")}</label>`;
}
function cover(title, by) {
  return `<div class="cover">${logo}<strong dir="auto">${E(title)}</strong><div dir="auto">${E(by)}</div>${sprig}</div>`;
}
function bookInfo() {
  return {
    title: $("#bookTitle").value.trim() || t("Mon histoire", "9issati"),
    by: $("#by").value.trim(),
    text: $("#draft").value,
  };
}
function openManuscript() {
  if (!manuscript || !confirmLeave()) return;
  cancelAI();
  dirty = false;
  $("#bookTitle").value = manuscript.title;
  $("#by").value = manuscript.by;
  $(".output").innerHTML =
    `<h2>${t("Mon manuscrit", "Ktabi")}</h2><p>Cette copie est indépendante des pages du journal. Les filtres permettent de créer un nouvel aperçu. Pour effacer une information, pense aussi à la retirer du manuscrit.</p>${editor(true, manuscript.title, manuscript.by, manuscript.text, aiButton())}`;
  wireEditor(true);
}
function editor(book, title, by, draft, ai = "") {
  return `${book ? cover(title, by) : ""}<textarea dir="auto" id="draft" aria-label="Aperçu modifiable" rows="15">${E(draft)}</textarea><p class="hint">${book ? t("Enregistre tes retouches avant de quitter.", "7fed tbdelat 9bel matkhrej.") : t("Cet aperçu est temporaire.", "Hadchi mo2a9at.")} ${t("Les exports sont en clair.", "Les exports bla chiffrement.")}</p><div class="wrap">${book ? btn("keep", t("Enregistrer le livre", "7fed lktab"), "Save", "primary") : ""}${btn("print", "PDF / Imprimer", "Printer", book ? "outline" : "primary")}${btn("text", "Texte", "Download")}${book ? ai : ""}</div>`;
}
function wireEditor(book) {
  $("#draft").oninput = () => (dirty = true);
  if (book)
    for (const id of ["bookTitle", "by"])
      $("#" + id).oninput = () => {
        if (!$("#draft")) return;
        const b = bookInfo();
        $(".cover").outerHTML = cover(b.title, b.by);
        dirty = true;
      };
}
function formatPages(rows, opts, book, style) {
  const sections = [];
  let last = "",
    count = 0;
  for (const e of rows) {
    const text = [];
    if (opts.includes("mood"))
      text.push(moodName(e.mood) + " (" + (e.mood + 1) + "/5)");
    if (opts.includes("tags") && e.tags.length)
      text.push(e.tags.map(tagName).join(", "));
    for (const [j, key] of fields.entries())
      if (opts.includes(key) && e[key])
        text.push(
          (book && j < 2 ? "" : labels()[j] + " — ") +
            e[key] +
            (key === "goal" && e.status ? " (" + status(e) + ")" : ""),
        );
    for (const [j, key] of extraKeys.entries())
      if (
        opts.includes(key) &&
        !(book && key === "memory") &&
        extraText(e, key)
      )
        text.push(extraLabels()[j] + " — " + extraText(e, key));
    const memory = book && opts.includes("memory") ? e.memory : "";
    if (!text.length && !memory) continue;
    const d = cap(fmt(e.date));
    let heading = d;
    if (book) {
      const grouping = $("#groupBy").value;
      const chapter =
        grouping === "year"
          ? e.date.slice(0, 4)
          : grouping === "month"
            ? cap(fmt(e.date, { month: "long", year: "numeric" }))
            : d;
      if (chapter !== last) {
        last = chapter;
        sections.push(t("Chapitre ", "Fasl ") + ++count + " · " + chapter);
      }
      heading = [
        d,
        "✧  " + d + "  ✧",
        e.date,
        d + "\n\n" + t("À toi qui me reliras,", "Lik nta li ghadi t9rani,"),
      ][style];
      if (grouping === "day" && !style) heading = "";
      if (memory) heading += "\n" + memory;
    }
    sections.push(
      (heading + "\n" + text.join(book && style !== 2 ? "\n\n" : "\n")).trim(),
    );
  }
  return sections.filter(Boolean);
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
 ${daily(e)}
 <div class="line"></div>${field(0, "PenLine", 4)}
 <label class="memory">${I("BookHeart")}<input maxlength="110" id="memory" dir="auto" placeholder="${t("Donner un titre à ce souvenir pour mon livre", "Smi had dikra l ktabi")}" value="${E(e?.memory)}"></label>
 ${field(1, "Heart")}${emotionBar(e)}
 <div class="field"><span>${I("Tags")}${t("Les thèmes de ta journée", "Ach kan f nharek")}</span><div class="chips">${tags.map((v) => `<label><input type="checkbox" value="${v}" ${e?.tags.includes(v) ? "checked" : ""}>${tagName(v)}</label>`).join("")}</div></div>
 <details id="goals" ${e?.goal || e?.strength || e?.block ? "open" : ""}><summary>${I("Compass")}${t("Objectif, force et obstacle", "Lhadaf, l9owa o l3a2i9")}${I("ChevronDown")}</summary>${goalInput(e)}${field(3, "Sun", 1)}${field(4, "Leaf", 1)}</details>
 <div class="footer">${e ? small("delete", "Trash2", "Supprimer la journée") : ""}<span>${I("LockKeyhole")}${t("Journal privé", "Daftar khass")}</span>${btn("save", e ? t("Mettre à jour", "7fed tbdelat") : t("Enregistrer", "7fed"), "Check", "primary")}</div>
 </section><aside><section class="card" id="calendar"></section><section class="card mini access">${btn("remember", t("Raconter un souvenir", "7ki dikra"), "BookHeart", "plain")}${btn("search", t("Rechercher une page", "9elleb f daftari"), "Search", "plain")}</section>
 <section class="inspire">${sprig}<div class="row"><b>${I("Sparkles")}${t("Question du jour", "Sou2al lyoma")}</b>${small("shuffle", "RefreshCw", "Autre question")}</div><p id="prompt">${prompts()[promptIndex]}</p>${btn("use", t("Répondre", "Njaweb"), "ArrowRight", "plain")}</section>
</aside></div>`;
  calendar();
  if ($("#existing"))
    $("#existing").onchange = (event) => fillGoal(event.target.value);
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
  if (!$("#sleep").reportValidity()) return;
  if (
    !$("#goal").value.trim() &&
    ($("#next").value.trim() || $("#status").value !== "active")
  ) {
    $("#goals").open = true;
    $("#goal").focus();
    toast(t("Donne un nom à ton objectif.", "Semmi lhadaf dyalk."));
    return;
  }
  return {
    mood: Number(checked.value),
    ...readExtra(),
    tags: all(".chips:not(.emotions) :checked").map((n) => n.value),
    ...Object.fromEntries(fields.map((k) => [k, $("#" + k).value.trim()])),
  };
}
async function commit(
  data,
  key = secret,
  book = manuscript,
  savingBook = false,
) {
  const token = revision;
  const encoded = await seal(data, key, book);
  if (token !== revision) return;
  if (localStorage.getItem(storageKey) !== snapshot) throw Error("conflict");
  localStorage.setItem(storageKey, encoded);
  entries = data;
  manuscript = book;
  secret = key;
  snapshot = encoded;
  dirty = false;
  dialog.close();
  render();
  toast(
    savingBook
      ? t("Manuscrit enregistré et chiffré", "Ktabek t7fed")
      : t("Journal enregistré et chiffré", "Daftarek t7fed"),
  );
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
        : name.endsWith(".ics")
          ? "text/calendar;charset=utf-8"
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
            ...extraKeys.map((k) => extraText(entries[d], k)),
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
 ${view === 2 && manuscript ? `<div class="row">${btn("resume", t("Ouvrir mon manuscrit", "7ell ktabi"), "BookOpen", "plain")}${small("dropBook", "Trash2", "Supprimer le manuscrit")}</div>` : ""}
 <div class="period">${[7, 30, 0].map((n) => `<button data-a="period" data-days="${n}">${n ? n + t(" jours", " iyam") : t("Tout", "Kolchi")}</button>`).join("")}</div>
 <label>Du<input id="start" type="date" value="${dates[0] || today()}" max="${today()}"></label><label>Au<input id="end" type="date" value="${dates.at(-1) || today()}" max="${today()}"></label>
 ${view === 2 ? `${bookSettings()}<label>Style du récit<select id="style">${styles.map((s) => "<option>" + s + "</option>").join("")}</select></label><label>Inspiration littéraire (IA)<input id="author" maxlength="80" placeholder="Nom d’un auteur, facultatif"></label>` : ""}
 ${view > 1 ? [t("Humeur", "L7ala"), t("Thèmes", "Mawadi3"), ...labels(), ...extraLabels()].map((s, i) => `<label class="opt"><input type="checkbox" value="${["mood", "tags", ...fields, ...extraKeys][i]}" ${view === 3 ? (i < 2 ? "checked" : "") : i === 2 || i === 3 || i === 12 ? "checked" : ""}>${s}</label>`).join("") : ""}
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
    if (["author", "bookTitle", "by"].includes(e.target.id)) return;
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
  if (view === 2 && manuscript && !Object.keys(entries).length)
    openManuscript();
}
function selection() {
  const keys = all(".opt input.include:checked")
    .map((n) => n.value)
    .filter(
      (d) =>
        d >= $("#start").value &&
        d <= $("#end").value &&
        entries[d] &&
        (!$("#favorites")?.checked || entries[d].memory),
    )
    .reverse();
  return keys.map((d) => ({ ...entries[d], date: d }));
}
function update() {
  all(".settings input,.settings select").forEach(
    (n) => (n.dataset.old = n.value),
  );
  const rows = selection(),
    out = $(".output"),
    opts = all(".opt input:checked:not(.include):not(#favorites)").map(
      (n) => n.value,
    );
  if (!rows.length || (!opts.length && view > 1)) {
    out.innerHTML =
      "<p>Choisis au moins une journée et une information à inclure.</p>";
    return;
  }
  const { avg, stats, high, low } = patterns(rows);
  const ai = aiButton();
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
 ${comparisons(rows)}<h3>${t("Thèmes récurrents", "Ach kayt3awed")}</h3>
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
 <label class="picker">${t("Question pour l’IA", "Sou2al l IA")}<select id="focus"><option value="patterns">${t("Quels liens remarquer ?", "Ach kayt3awed ?")}</option><option value="goal">${t("Comment avancer sur mon objectif ?", "Kifach nwsel l hadafi ?")}</option><option value="strength">${t("Quelles forces puis-je réutiliser ?", "Kifach nstafed mn no9at 9owti ?")}</option></select></label><br><br>${ai}<div id="reflection" dir="auto"></div>`;
  } else {
    const book = view === 2,
      style = book ? $("#style").selectedIndex : 0;
    const title = book
      ? $("#bookTitle").value.trim() || t("Mon histoire", "9issati")
      : t("Mes notes pour la séance", "No9at dyali l jalsa");
    const sections = formatPages(rows, opts, book, style);
    if (!sections.length) {
      out.innerHTML = "<p>Les champs sélectionnés sont vides.</p>";
      return;
    }
    const draft =
      (book
        ? ""
        : title +
          "\n\n" +
          measures(rows)
            .filter((m) => m && opts.includes(m.k))
            .map(
              (m) =>
                metricName(m.k) +
                " · " +
                val(m.k, m.avg) +
                " (" +
                m.n +
                " j.)\n",
            )
            .join("")) +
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
 ${editor(book, title, book ? $("#by").value.trim() : "", draft, ai)}`;
    wireEditor(book);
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
      : "L’IA recevra une synthèse de la sélection et des extraits des trois dernières pages choisies.";
  modal(
    "IA sur cet appareil",
    `<p>${scope} Le modèle Qwen 2.5 (1,5 milliard de paramètres) demande environ 1 Go de téléchargement au premier usage et un GPU compatible. Le texte reste dans ce navigateur.</p><p>Le résultat peut contenir des erreurs. Relis-le. Aucune évaluation médicale.</p>${btn("generate", "Continuer", "Sparkles", "primary")}`,
  );
}
function generate() {
  dialog.close();
  const book = view === 2,
    rows = selection();
  const data = book ? $("#draft").value : contextForAI(rows);
  if (!data.trim()) return toast("Ajoute du texte avant de commencer.");
  const instruction =
    (book
      ? "Rewrite the selected diary as a short faithful first person memoir. Style: " +
        $("#style").value +
        ". Literary inspiration (name only, no quotes): " +
        ($("#author").value.trim() || "none") +
        ". Preserve dates, chapter numbers, headings, voice and facts. Only output the story."
      : {
          patterns:
            "Describe one theme and mood association using the supplied group sizes only if supported.",
          goal: "Focus on a stated goal and its obstacle. Suggest a concrete step of less than ten minutes.",
          strength:
            "Name one strength the writer identified. Suggest how to reuse it.",
        }[$("#focus").value] +
        " Cite a short example from the journal if available. If evidence is insufficient, say so. Ask one thoughtful question. Keep it brief.") +
    (dar ? " Respond in Moroccan Darija." : " Réponds uniquement en français.");
  const progress = $("#progress");
  const finish = () => {
    aiRun = false;
    $("[data-a=ai]").disabled = false;
    if (book) $("#draft").readOnly = false;
    if ($("#focus")) $("#focus").disabled = false;
  };
  const fail = () => {
    finish();
    cancelAI();
    progress.textContent =
      "IA indisponible. Vérifie la connexion et la compatibilité WebGPU. Ton texte a été conservé.";
  };
  worker = new Worker("./worker.js", { type: "module" });
  worker.onerror = fail;
  const parts = book ? passages(data, 1400) : [data];
  let index = 0,
    results = [];
  const next = () => worker.postMessage({ instruction, content: parts[index] });
  const show = (s) =>
    (progress.innerHTML = s + " · " + btn("cancelAI", "Annuler", "", "plain"));
  worker.onmessage = ({ data: r }) => {
    if (r.failed || ("result" in r && !r.result?.trim())) return fail();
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
      $("#draft").dataset.before = $("#draft").value;
      $("#draft").value = results.join("\n\n");
      dirty = true;
    } else $("#reflection").textContent = results.join("\n\n");
    progress.textContent =
      "Texte généré par IA à vérifier. " +
      (parts.length > 1 ? "Chaque passage a été traité séparément." : "");
    if (book)
      progress.insertAdjacentHTML(
        "beforeend",
        btn("undoAI", "Revenir au texte précédent", "RefreshCw", "plain"),
      );
  };
  aiRun = true;
  $("[data-a=ai]").disabled = true;
  if (book) $("#draft").readOnly = true;
  if ($("#focus")) $("#focus").disabled = true;
  show("Préparation…");
  next();
}
let timer;
function lock() {
  revision++;
  cancelAI();
  secret = null;
  manuscript = null;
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
    if (form.id === "interview") {
      const q = $("#questionText").textContent;
      if (a.value !== date || view !== 0) {
        if (!confirmLeave()) return;
        dirty = false;
        change(0, a.value);
      } else dialog.close();
      if (q) {
        $("#story").value += ($("#story").value ? "\n\n" : "") + q + "\n";
        dirty = true;
      }
      $("#story").focus();
      return;
    }
    if (form.id === "schedule") {
      download(eventFile(a.value), "moment.ics");
      dialog.close();
      return;
    }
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
        await commit(vaultData.entries, vaultData.secret, vaultData.manuscript);
      } else {
        secret = vaultData.secret;
        entries = vaultData.entries;
        manuscript = vaultData.manuscript;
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
      case "remember":
        interviewer();
        break;
      case "newGoal":
      case "continueGoal": {
        if (view !== 4) return;
        const i = el.closest("[data-goal]")?.dataset.goal;
        const different =
          entries[today()]?.goal &&
          i != null &&
          objectives()[i].title !== entries[today()].goal;
        if (
          different &&
          !confirm(
            t(
              "Une journée contient un seul objectif. Remplacer celui du jour dans le brouillon ?",
              "Bghiti tbdel hadaf lyoma ?",
            ),
          )
        )
          return;
        change(0, today());
        $("#goals").open = true;
        if (i != null && (different || !entries[today()]?.goal)) fillGoal(i);
        $("#goal").focus();
        break;
      }
      case "reminder": {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        modal(
          t("Planifier un moment", "Khtar nhar"),
          `<p>${t("Importe le fichier dans ton calendrier. Il contient la date et le titre « Un moment pour moi ». Ton objectif reste dans le journal.", "Zid fichier l calendrier. Lhadaf dyalk kayb9a f daftarek.")}</p><form id="schedule"><input type="date" min="${today()}" value="${day(d)}" required><button class="primary">${I("Download")} Calendrier (.ics)</button></form>`,
        );
        break;
      }
      case "keep": {
        if (aiRun) return;
        if (
          manuscript &&
          !confirm("Remplacer le manuscrit enregistré par cet aperçu ?")
        )
          return;
        await commit(entries, secret, bookInfo(), true);
        if (manuscript) openManuscript();
        break;
      }
      case "resume":
        openManuscript();
        break;
      case "dropBook":
        if (
          confirm(
            "Supprimer uniquement le manuscrit enregistré ? Les pages du journal restent intactes.",
          ) &&
          confirmLeave()
        ) {
          cancelAI();
          await commit(entries, secret, null);
        }
        break;
      case "undoAI":
        if ($("#draft").dataset.before) {
          $("#draft").value = $("#draft").dataset.before;
          dirty = true;
          el.remove();
        }
        break;
      case "period": {
        if (!confirmLeave()) return;
        dirty = false;
        cancelAI();
        const last = Object.keys(entries).sort().at(-1) || today();
        const d = at(last);
        d.setDate(d.getDate() - Number(el.dataset.days) + 1);
        $("#start").value = +el.dataset.days
          ? day(d)
          : Object.keys(entries).sort()[0] || today();
        $("#end").value = last;
        update();
        break;
      }

      case "lang": {
        const draft =
          !view && !locked()
            ? {
                fields: fields.map((k) => $("#" + k).value),
                other: Object.fromEntries(
                  [...metrics, "memory", "next", "status"].map((k) => [
                    k,
                    $("#" + k).value,
                  ]),
                ),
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
          for (const [k, v] of Object.entries(draft.other))
            $("#" + k).value = v;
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
          confirm(
            "Supprimer cette journée du journal local ? Le manuscrit et les sauvegardes restent inchangés.",
          )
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
        if (view === 2) {
          const b = bookInfo();
          $("#print").innerHTML =
            cover(b.title, b.by) +
            b.text
              .split(/\n(?=(?:Chapitre|Fasl) \d+ · )/)
              .map((x) => '<article dir="auto">' + E(x.trim()) + "</article>")
              .join("");
        } else $("#print").textContent = $("#draft").value;
        window.print();
        $("#print").textContent = "";
        break;
      case "text":
        download(
          view === 2
            ? [bookInfo().title, bookInfo().by, $("#draft").value]
                .filter(Boolean)
                .join("\n\n")
            : $("#draft").value,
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
        if ($("#focus")) $("#focus").disabled = false;
        break;
    }
  });
};
render();

function aiButton() {
  return (
    btn(
      "ai",
      view === 1
        ? t("Réflexion avec l’IA", "Nsi7a b IA")
        : t("Écrire avec l’IA", "Kteb b IA"),
      "Sparkles",
      "primary",
    ) + '<div id="progress" role="status"></div>'
  );
}

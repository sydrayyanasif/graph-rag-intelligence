"use strict";
const $ = (id) => document.getElementById(id),
  sum = (a) => a.reduce((a, b) => a + b, 0),
  fmt = (x) => x.toFixed(3);
addEventListener(
  "error",
  (e) => ($("error").textContent = e.message || "Unable to load resource"),
);
addEventListener(
  "unhandledrejection",
  (e) => ($("error").textContent = String(e.reason)),
);
function save(name, url) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
function csv(name, arr) {
  const keys = Object.keys(arr[0]),
    url = URL.createObjectURL(
      new Blob(
        [
          [
            keys.join(","),
            ...arr.map((r) => keys.map((k) => r[k]).join(",")),
          ].join("\n"),
        ],
        { type: "text/csv" },
      ),
    );
  save(name + ".csv", url);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
let docs,
  keys,
  focusId,
  previous = [],
  latest = [];
function tokens(text, char) {
  const s = text.toLowerCase();
  if (!char) return s.match(/\b\w\w+\b/g) || [];
  return s
    .trim()
    .split(/\s+/)
    .flatMap((w) => {
      w = " " + w + " ";
      let a = [];
      for (let n = 3; n <= 5; n++) {
        for (let j = 0; j <= w.length - n; j++) a.push(w.slice(j, j + n));
        if (n >= w.length) break;
      }
      return a;
    });
}
function similarities(q, char) {
  const corpus = keys.map((k) => tokens(docs[k].text, char)),
    idf = new Map();
  for (const terms of corpus)
    for (const t of new Set(terms)) idf.set(t, (idf.get(t) || 0) + 1);
  function vec(terms) {
    const v = new Map();
    for (const t of terms)
      if (idf.has(t))
        v.set(
          t,
          (v.get(t) || 0) + 1 + Math.log((1 + keys.length) / (1 + idf.get(t))),
        );
    const norm = Math.hypot(...v.values()) || 1;
    for (const [t, vv] of v) v.set(t, vv / norm);
    return v;
  }
  const query = vec(tokens(q, char));
  return corpus.map((a) =>
    sum([...vec(a)].map(([k, v]) => v * (query.get(k) || 0))),
  );
}

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function focusDoc(id) {
  focusId = id;
  const d = docs[id];
  $("detail").replaceChildren(
    element("strong", id + " · "),
    document.createTextNode(d.text),
  );
  for (const b of $("list").children)
    b.setAttribute("aria-pressed", b.dataset.id === id);
  graph();
}
function graph() {
  const sample = docs === data.docs;
  const positions = keys.map((k, i) =>
    sample
      ? [
          [113, 63],
          [373, 63],
          [113, 163],
          [373, 163],
          [113, 263],
          [373, 263],
          [113, 363],
          [373, 363],
        ][i]
      : [i % 2 ? 373 : 113, 52 + 90 * Math.floor(i / 2)],
  );
  let svg =
    '<svg viewBox="0 0 486 ' +
    (sample ? 425 : Math.ceil(keys.length / 2) * 90 + 25) +
    '" role="group" aria-label="Document links"><defs><marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#498674"/></marker></defs>';
  keys.forEach((key, i) => {
    for (const link of docs[key].links) {
      const [x, y] = positions[i],
        [a, b] = positions[keys.indexOf(link)],
        dx = a - x,
        dy = b - y;
      const u = Math.min(89 / Math.abs(dx), 28 / Math.abs(dy));
      svg +=
        '<path d="M' +
        (x + u * dx) +
        " " +
        (y + u * dy) +
        " L" +
        (a - u * dx) +
        " " +
        (b - u * dy) +
        '" stroke="#498674" stroke-width="2" marker-end="url(#tip)"/>';
    }
  });
  keys.forEach((key, i) => {
    const [x, y] = positions[i],
      active = key === focusId,
      rank = latest.findIndex((h) => h.key === key);
    svg +=
      '<g tabindex="0" role="button" aria-label="' +
      key +
      '" transform="translate(' +
      x +
      "," +
      y +
      ')"><rect x="-86" y="-27" width="172" height="54" rx="13" stroke="#729d8c" fill="' +
      (active ? "#146b53" : rank >= 0 ? "#b4e6ce" : "#fffefa") +
      '"/><text y="6" fill="' +
      (active ? "white" : "#113b30") +
      '" font-size="18" text-anchor="middle">' +
      (rank >= 0 ? rank + 1 + " · " : "") +
      key.slice(0, 12) +
      "</text></g>";
  });
  $("map").innerHTML = svg + "</svg>";
  $("map")
    .querySelectorAll("g")
    .forEach((node, i) => {
      node.onclick = () => focusDoc(keys[i]);
      node.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") node.onclick();
      };
    });
}
function draw() {
  const q = $("q").value.trim(),
    m = $("method").value,
    k = +$("k").value;
  if (!q) return;
  const w = similarities(q, false),
    c = similarities(q, true),
    base = w.map((v, i) => (m === "word" ? v : 0.65 * v + 0.35 * c[i])),
    scores = base.slice();
  if (m === "graph")
    keys.forEach((key, i) =>
      docs[key].links.forEach(
        (t) => (scores[keys.indexOf(t)] += 0.85 * base[i]),
      ),
    );
  latest = keys
    .map((key, i) => ({ key, direct: base[i], score: scores[i] }))
    .filter((r) => r.score > 0.03)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
  $("panel").replaceChildren(element("h3", q));
  latest.forEach(({ key, direct, score }, i) => {
    const block = element("article", ""),
      button = element("button", "[" + (i + 1) + "] " + key + " ↗");
    button.onclick = () => focusDoc(key);
    block.append(
      button,
      document.createTextNode("\n" + docs[key].text),
      element(
        "small",
        "Match " +
          fmt(direct) +
          "   +   Link " +
          fmt(score - direct) +
          "   =   " +
          fmt(score),
      ),
    );
    $("panel").append(block);
  });
  if (!latest.length)
    $("panel").append(
      element("p", "No matching evidence. Try a term from a document."),
    );
  $("panel").scrollTop = 0;
  focusDoc(latest[0]?.key || keys[0]);
}
function query(q) {
  if (!q.trim()) return;
  previous = [q, ...previous.filter((t) => t !== q)].slice(0, 6);
  $("history").replaceChildren();
  previous.slice(1).forEach((t) => {
    let b = element("button", "↺ " + t.slice(0, 36));
    b.onclick = () => query(t);
    $("history").append(b);
  });
  $("q").value = q;
  draw();
}
function init(collection) {
  docs = collection;
  keys = Object.keys(docs);
  previous = [];
  $("error").textContent = "";
  $("list").replaceChildren();
  $("queries").replaceChildren();
  $("number").textContent =
    keys.length +
    (docs === data.docs ? " fictional documents" : " local documents");
  keys.forEach((key) => {
    const b = element("button", "▤  " + key);
    b.dataset.id = key;
    b.onclick = () => focusDoc(key);
    $("list").append(b);
  });
  const examples =
    docs === data.docs
      ? data.cases.slice(0, 3).map((a) => a[0])
      : keys.slice(0, 3).map((k) => docs[k].text.slice(0, 50));
  for (const q of examples) {
    let b = element("button", q);
    b.type = "button";
    b.onclick = () => query(q);
    $("queries").append(b);
  }
  query(examples[docs === data.docs ? 1 : 0]);
}
$("ask").onsubmit = (e) => {
  e.preventDefault();
  query($("q").value);
};
$("k").onchange = $("method").onchange = draw;
$("add").onclick = () => $("files").click();
$("reset").onclick = () => init(data.docs);
$("files").onchange = async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (!files.length) return;
  const collection = Object.create(null);
  try {
    for (const f of files) {
      const key = f.name.replace(/\.(txt|md)$/i, "");
      if (
        !/^[a-zA-Z0-9_-]{1,36}$/.test(key) ||
        files.length > 10 ||
        f.size > 25000 ||
        collection[key]
      )
        throw Error(
          "Use 1–10 unique TXT or MD files up to 25 KB each. Use short names with letters, digits, dashes or underscores.",
        );
      const text = (await f.text()).trim();
      if (!text) throw Error("Choose nonempty documents.");
      collection[key] = { text, links: [] };
    }
    for (const [key, d] of Object.entries(collection))
      d.links = [
        ...new Set(
          [...d.text.matchAll(/\[\[([\w-]+)\]\]/g)]
            .map((a) => a[1])
            .filter((k) => k !== key && collection[k]),
        ),
      ];
    init(collection);
  } catch (err) {
    $("error").textContent = err.message;
  }
};
init(data.docs);

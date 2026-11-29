// UI regression check (BD2): invalid input must hide the previous Gantt chart.
// Usage: node tests/ui_check.js [base_url]      (server must be running; needs `npm i jsdom`)
const { JSDOM } = require("jsdom");
const BASE = process.argv[2] || "http://127.0.0.1:8000";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (name, ok) => { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) failed++; };
(async () => {
  const dom = await JSDOM.fromURL(BASE + "/", { runScripts: "dangerously", resources: "usable", pretendToBeVisual: true,
    beforeParse(w) { w.fetch = (u, o) => fetch(new URL(u, BASE), o); w.__xss = 0; } });
  const w = dom.window, d = w.document;
  await sleep(800);
  const set = (row, field, v) => { const i = d.querySelectorAll("#ptable tbody tr")[row].querySelector(`[data-f=${field}]`); i.value = v; i.dispatchEvent(new w.Event("input", { bubbles: true })); };
  const run = async () => { d.getElementById("run").click(); await sleep(500); };
  const shown = () => !d.getElementById("out").hidden;
  const errors = () => d.getElementById("errors").style.display !== "none";

  check("D3 loaded", typeof w.d3 !== "undefined");
  await run();
  check("valid run shows Gantt chart", shown() && !errors());
  check("Gantt has 5 segments (Priority, textbook tasks)", d.querySelectorAll("#gantt g.seg").length === 5);
  set(0, "burst", "0"); // edit after a result -> stale result must disappear
  check("editing input hides the old result", !shown());
  await run();
  check("invalid input shows error and no chart", errors() && !shown());
  set(0, "burst", "20"); set(0, "priority", "11");
  await run();
  check("out-of-range priority shows error and no chart", errors() && !shown());
  set(0, "priority", "4");
  await run();
  check("fixed input runs again and clears the error", shown() && !errors());

  // --- БД2 аудитаас нэмсэн шалгалтууд ---
  const lg = d.getElementById("legend");
  check("colour legend stays visible next to the chart", shown() && !!lg && !lg.closest("[hidden]"));
  set(0, "name", "<img src=x onerror=__xss=1>");          // 27 тэмдэгт (нэрийн дээд хязгаар 30)
  await run();
  check("process name is rendered as text (no HTML injection)", shown() && !d.querySelector("#out img") && !w.__xss);
  const sel = d.getElementById("preset"); sel.value = "Лекц FCFS: 24, 3, 3"; sel.dispatchEvent(new w.Event("change"));
  d.querySelectorAll("#ptable tbody tr")[1].querySelector("button.del").click();   // P2 устгана
  d.getElementById("add").click();
  const names = [...d.querySelectorAll("#ptable tbody tr [data-f=name]")].map(i => i.value);
  check("new row gets a unique default name after deleting a row", new Set(names).size === names.length);
  w.close();
  console.log(failed ? `${failed} check(s) failed` : "all UI checks passed");
  process.exit(failed ? 1 : 0);
})();

// Renders every Desk screen in a bare sandbox – no DOM library, just enough stubs that the view
// functions (which only build HTML strings) can run. Catches a view that throws, an unclosed
// template literal, and a section that silently stops rendering.
//
// desk.js is one big { … } block, so the checks are spliced inside it: that is the only way to
// reach M, E, tab, calD and the async functions (an async declaration in a block does not hoist out).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const src = fs.readFileSync(new URL("../../client/public/legacy/desk.js", import.meta.url), "utf8");

const el = () => new Proxy(function () {}, {
  get(t, k) {
    if (k === "value" || k === "textContent" || k === "innerHTML") return "";
    if (k === "dataset") return new Proxy({}, { get: () => "" });
    if (k === "classList") return { add() {}, remove() {}, toggle() {}, contains: () => false };
    if (k === "hidden") return true;
    if (k === "length") return 0;
    if (k === Symbol.iterator) return [][Symbol.iterator].bind([]);
    return el();
  },
  set: () => true,
  apply: () => el(),
});

function renderAll() {
  const ctx = {
    document: { querySelector: () => el(), querySelectorAll: () => [], addEventListener() {}, body: el(), activeElement: null, documentElement: el(), createElement: () => el(), getElementById: () => el(), hidden: true },
    window: { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { hash: "", href: "" }, history: { replaceState() {} },
    navigator: { clipboard: {}, userAgent: "node" },
    claude: { use: async () => { throw new Error("no claude in the sandbox"); } },
    setTimeout, clearTimeout, setInterval: () => 0, console, Date, Math, JSON, Intl, Proxy,
    fetch: async () => { throw new Error("offline"); }, requestAnimationFrame: (f) => f(),
  };
  ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);

  const checks = `
  M.push(
    {id:"a",no:1,title:"Recover from Explore – audit fee",area:"Money",amt:40000,out:false,book:"Minenii",with:"Piyush",kind:"call",status:"open",date:T,contact:"Explore",p:"P1",notes:"",updated:T},
    {id:"b",no:2,title:"Pay Himanshu – site advance",area:"Money",amt:25000,out:true,book:"",with:"Piyush",kind:"call",status:"open",date:T,contact:"Himanshu",p:"P2",notes:"",updated:T},
    {id:"c",no:3,title:"Sudhir – GST return",area:"Sudhir",with:"Praveen",kind:"effort",status:"open",sent:false,date:T,p:"P1",notes:"",updated:T},
    {id:"d",no:4,title:"Call Rajnish",area:"EPC",with:"Piyush",kind:"call",status:"open",wait:"Rajnish",date:T,p:"P2",notes:"",updated:T},
    /* an older money task: no out, no amt – direction and figure still come off the title */
    {id:"e",no:5,title:"Pay ₹12,000 to the vendor",area:"Money",with:"Piyush",kind:"call",status:"open",date:T,p:"P2",notes:"",updated:T},
    /* work on Piyush that is not money – the Today lists are built from these two */
    {id:"h",no:8,title:"EPC – review the appeal draft",area:"EPC",with:"Piyush",kind:"effort",status:"open",date:T,p:"P1",notes:"",updated:T},
    {id:"i",no:9,title:"Call Sudhir about the GST notice",area:"Sudhir",with:"Piyush",kind:"call",status:"open",date:T,p:"P2",notes:"",updated:T},
    /* beyond today: proof that "All-time pending" reaches further than the Today lists */
    {id:"f",no:6,title:"Advance tax – Q3 working",area:"EPC",with:"Piyush",kind:"effort",status:"open",date:addD(T,20),p:"P2",notes:"",updated:T},
    {id:"j",no:10,title:"Ryan – 26AS reconciliation",area:"Ryan",with:"Sachin",kind:"effort",status:"open",sent:true,date:addD(T,15),p:"P2",notes:"",updated:T},
    {id:"g",no:7,title:"Filed the EPC appeal",area:"EPC",with:"Piyush",kind:"effort",status:"done",date:T,p:"P2",notes:"",updated:T}
  );
  /* someone Piyush added himself: only those can be taken off the team again */
  CFG.people=["Rohit Verma"];TEAM.push("Rohit Verma");
  E.push({id:"e1",title:"KST hearing",date:T,time:"11:00",type:"Hearing",area:"EPC",where:"Bulandshahr",notes:""});

  const threw=[],html={};
  const views={vToday,vMe,vBlocks,vCal,vPipe,vGlance,vDues,vSetup};
  /* Glance: every lens renders */
  const gl={};for(const k of ["calls","efforts","hold","tasks","money"]){glO=k;try{gl[k]=vGlance()}catch(e){threw.push("glance "+k+": "+e.message)}}glO="calls";
  for(const k in views){try{html[k]=views[k]()}catch(e){threw.push(k+": "+e.message)}}
  html.vBlock=(()=>{try{return vBlock(["Minenii","biz"])}catch(e){threw.push("vBlock: "+e.message);return ""}})();
  tab="calendar";calD=T;
  for(const m of ["task","rem","money"]){try{addSheet(m)}catch(e){threw.push("addSheet("+m+"): "+e.message)}}
  const money=M.filter(m=>open(m)&&/^money$/i.test(String(m.area||"").trim()));
  /* the Today filter must reach every task on you, and each slice must stay inside the whole */
  const onMe=mine().filter(m=>!m.wait&&!m.hold);
  const slices={};
  for(const f of ["all","call","effort","wait","ahead","pending"]){todayF=f;slices[f]=vToday()}
  todayF="all";
  const counts={onMe:onMe.length,call:onMe.filter(m=>kindOf(m)==="call").length,effort:onMe.filter(m=>kindOf(m)!=="call").length,
    pending:W().filter(open).length,dueToday:onMe.filter(m=>m.date===T).length,
    pendingMine:W().filter(m=>open(m)&&!isTeam(m)).length,pendingTeam:W().filter(m=>open(m)&&isTeam(m)).length};
  /* message wording comes from one place: change it and every message changes */
  const before=waLink("Praveen",[M.find(x=>x.id==="c")]).txt;
  CFG.tpl={open:"quick one.",sign:"Thanks."};
  const after=waLink("Praveen",[M.find(x=>x.id==="c")]).txt;
  CFG.tpl=null;
  globalThis.__R={threw,html,slices,counts,gl,before,after,tabs:TABS.slice(),page:PAGE,
    out:mSum(money.filter(isOut)),rec:mSum(money.filter(m=>!isOut(m)))};
  `;
  const cut = src.lastIndexOf("}");
  new vm.Script(src.slice(0, cut) + "\n" + checks + "\n}").runInContext(ctx);
  return ctx.__R;
}

const R = renderAll();

test("every Desk screen renders without throwing", () => {
  assert.equal([...R.threw].join(" | "), "", "a view threw");
  for (const [k, h] of Object.entries(R.html)) assert.ok(h.length > 300, k + " rendered almost nothing (" + h.length + " chars)");
});

test("All Today is today's work, whole: one list with nothing hidden behind urgency", () => {
  const h = R.slices.all;
  // one row per task, no slicing. Count only the "on you" list — the team section below it
  // renders rows of its own.
  const rows = (t) => ((t.split('<div class="tsec t">')[0]).match(/class="mr /g) || []).length;
  // A P1 and a P2 both fall on today. Splitting the list by urgency used to drop the P2 off the
  // screen entirely, which is the one thing Today must not do: it is the list of what to do today.
  for (const t of ["EPC – review the appeal draft", "Call Sudhir about the GST notice"]) assert.ok(h.includes(t), t + " is missing from All Today");
  assert.equal(rows(h), R.counts.dueToday, "All Today shows every task dated today and nothing else");
  assert.ok(!h.includes("Advance tax"), "a task dated weeks out is not today's work");
  assert.ok(!/>Then</.test(h), "All Today is one list, not an urgent list and a leftover one");
  assert.equal(rows(R.slices.call), R.counts.call, "Calls shows all the calls");
  assert.equal(rows(R.slices.effort), R.counts.effort, "Effort shows all the effort");
  assert.equal(R.counts.call + R.counts.effort, R.counts.onMe, "the two filters partition the list");
  // urgency splits the one list; category never does
  assert.match(h, />Do first</, "the urgent ones lead");
  assert.ok(!h.includes("<span>Calls</span>") && !h.includes("<span>Effort</span>"), "calls and effort are filters, not sections");
  for (const f of ["all", "call", "effort", "wait", "ahead"]) assert.ok(R.slices[f].includes('data-tf="' + f + '"'), f + " chip");
});

test("Do first is his own work only; the team has its own block underneath", () => {
  const doFirst = (t) => t.split(">Do first<")[1].split('<div class="tsec')[0];
  const teamBlock = (t) => t.split('<div class="tsec t">')[1] || "";
  // "Sudhir – GST return" is Praveen's. It is today's and it is P1, but it is not Piyush's to do,
  // so it belongs under "With the team" and nowhere else.
  assert.ok(!doFirst(R.slices.all).includes("Sudhir – GST return"), "a team member's task is in Do first");
  assert.match(teamBlock(R.slices.all), /Sudhir – GST return/, "today's team work is missing from the team block");
  assert.ok(!teamBlock(R.slices.all).includes("26AS reconciliation"), "a team task dated weeks out still clutters Today");
  assert.ok(!doFirst(R.slices.pending).includes("Sudhir – GST return"), "All-time's Do first must be his own work too");
  assert.match(teamBlock(R.slices.pending), /26AS reconciliation/, "All-time's team block must stay the whole list");
});

test("Money tasks live on the Calendar, Glance's money lens and Due dates, nowhere else", () => {
  const money = ["Recover from Explore", "Pay Himanshu", "Pay ₹12,000"];
  for (const [k, h] of Object.entries(R.html))
    if (k !== "vCal" && k !== "vGlance" && k !== "vDues") for (const t of money) assert.ok(!h.includes(t), t + " shows on " + k);
  for (const [f, h] of Object.entries(R.slices)) for (const t of money) assert.ok(!h.includes(t), t + " shows in Today · " + f);
  assert.match(R.html.vCal, /Explore/, "the Calendar no longer carries the day's money");
});

test("All-time is two blocks: every open task of his own, then the whole team list", () => {
  const rows = (t) => ((t.split('<div class="tsec t">')[0]).match(/class="mr /g) || []).length;
  const teamRows = (t) => ((t.split('<div class="tsec t">')[1] || "").match(/class="mr /g) || []).length;
  assert.ok(R.slices.pending.includes('data-tf="pending"'), "the chip is there");
  assert.ok(R.counts.pendingMine > R.counts.dueToday, "fixture proves nothing: everything of his own is already due today");
  assert.ok(R.counts.pendingTeam > 0, "fixture proves nothing: there is no team work to separate out");
  assert.equal(rows(R.slices.pending), R.counts.pendingMine, "his own block must hold every open task of his, today's and later");
  assert.equal(teamRows(R.slices.pending), R.counts.pendingTeam, "the team block must hold the whole team list");
  // nothing open falls between the two blocks
  assert.equal(R.counts.pendingMine + R.counts.pendingTeam, R.counts.pending, "an open task belongs to one block or the other");
});

test("A task row is never clipped", () => {
  const css = fs.readFileSync(new URL("../../client/public/legacy/desk.css", import.meta.url), "utf8");
  const mr = css.match(/^.mr{[^}]*}/m)[0];
  assert.ok(mr.includes("min-height:46px"), "rows grow to their content: " + mr);
  assert.ok(!/[^-]height:46px/.test(mr) && !mr.includes("overflow:hidden"), "no fixed height or clipped overflow: " + mr);
  const mb = css.match(/^.mb{[^}]*}/m)[0];
  assert.ok(!mb.includes("line-clamp"), "the title is not clamped by default: " + mb);
  assert.match(css, /.fl .mb,.bsc .mb{[^}]*line-clamp:2/, "the Board's dense windows still clamp on purpose");
});

test("Message wording comes from one place and drives every message", () => {
  assert.match(R.before, /hope you're doing well/);
  assert.match(R.after, /quick one./);
  assert.match(R.after, /Thanks.$/);
  assert.ok(!R.after.includes("hope you're doing well"), "the old line is gone from the real message");
});

test("Calendar shows tasks, reminders and money for the chosen day", () => {
  const h = R.html.vCal;
  assert.match(h, />Tasks · 4</, "the day's four non-money tasks");
  assert.match(h, />Reminders · 1</, "the day's reminder");
  assert.match(h, /Money · 3 · ₹77K/, "the day's money, with its total");
  for (const m of ["task", "rem", "money"]) assert.ok(h.includes('data-addmode="' + m + '"'), "+ button for " + m);
});

test("Tasks offers shrink all / expand all", () => {
  for (const a of ["shrink", "expand"]) assert.ok(R.html.vBlocks.includes('data-ccall="' + a + '"'), a + " all on Tasks");
});

test("Backing out of a block is offered as ← All clients", () => {
  assert.match(R.html.vBlock, /data-blk="">← All clients</);
});

test("Money still splits by direction", () => {
  assert.equal(R.rec, 40000, "to recover");
  assert.equal(R.out, 37000, "to pay out: out:true 25,000 plus the older “Pay ₹12,000” title");
});

test("Piyush Desk has six nav screens (plus Glance and Setup in the top bar), each with a title and a plain explanation", () => {
  assert.equal(JSON.stringify(R.tabs), JSON.stringify(["today", "me", "blocks", "calendar", "pipe", "dues"]));
  const names = R.tabs.map((t) => R.page[t][0]);
  assert.equal(JSON.stringify(names), JSON.stringify(["Today", "Me", "Tasks", "Calendar", "Knowledge", "Due dates"]));
  for (const t of R.tabs) assert.ok(R.page[t][1].length > 20 && R.page[t][2].length > 40, t + " needs a line and a tip");
  const body = fs.readFileSync(new URL("../../client/public/legacy/desk-body.html", import.meta.url), "utf8");
  const navTabs = [...body.matchAll(/data-tab="(\w+)"/g)].map((m) => m[1]);
  assert.equal(JSON.stringify(navTabs), JSON.stringify(R.tabs), "the navigation lists the six screens in order");
  for (const gone of ["people", "money"]) assert.ok(!body.includes('id="v-' + gone + '"'), gone + " screen is back");
});

test("Setup opens from the top bar and edits the team, the wording and the areas in place", () => {
  const body = fs.readFileSync(new URL("../../client/public/legacy/desk-body.html", import.meta.url), "utf8");
  assert.match(body, /id="hsetup"/, "Setup button is missing from the top bar");
  assert.match(body, /id="v-setup"/, "Setup section is missing");
  assert.ok(!body.includes('data-tab="setup"'), "Setup is a top-bar screen, not a seventh nav tab");
  assert.equal(JSON.stringify(R.page.setup && R.page.setup.length), "3", "Setup needs a title, a line and a tip");
  const h = R.html.vSetup;
  // a number against a name is the whole point of the screen: no number, no WhatsApp
  for (const n of ["Praveen", "Sachin", "Rohit Verma"]) assert.ok(h.includes('data-ph="' + n + '"'), n + " has no number field");
  assert.match(h, /data-cad="Praveen|2" aria-pressed="true"/, "the chase cadence does not show its current value");
  // only someone Piyush added himself can be taken off the team again
  assert.ok(h.includes('data-delperson="Rohit Verma"'), "an added person cannot be removed");
  assert.ok(!h.includes('data-delperson="Praveen"'), "a built-in name offers a remove that would not stick");
  // every one of the six message lines is editable, and shows the default it falls back to
  for (const k of ["greet", "open", "ask1", "askN", "sign", "chase"]) assert.ok(h.includes('data-tpl="' + k + '"'), k + " is not editable");
  assert.ok(h.includes('id="st_savetpl"') && h.includes('id="st_tplreset"'), "the wording cannot be saved or reset");
  // areas: every one listed, with the count that blocks its removal
  for (const a of ["Money", "EPC", "Personal"]) assert.ok(h.includes('data-delarea="' + a + '"'), a + " is missing from the areas");
  assert.ok(h.includes('id="st_addperson"') && h.includes('id="st_addarea"') && h.includes('id="saveMy"'), "a form button is missing");
});

test("Glance opens from the top bar, and every lens renders with links only to screens that exist", () => {
  const body = fs.readFileSync(new URL("../../client/public/legacy/desk-body.html", import.meta.url), "utf8");
  assert.match(body, /id="hglance"/, "Glance button is missing from the top bar");
  assert.match(body, /id="v-glance"/, "Glance section is missing");
  for (const k of ["calls", "efforts", "hold", "tasks", "money"]) {
    assert.ok(R.gl[k] && R.gl[k].length > 50, k + " lens is empty");
    for (const m of R.gl[k].matchAll(/data-tab="(w+)"/g)) assert.ok(["today", "me", "blocks", "calendar", "pipe", "dues"].includes(m[1]), k + " links to removed screen " + m[1]);
  }
  assert.match(R.gl.money, /Explore/, "money lens lost the recoveries");
  assert.match(R.gl.calls, /data-gl="calls" aria-pressed="true"/, "calls lens is the default");
});

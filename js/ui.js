// Shared page bits: header, saved progress, question rendering.

const store = {
  get(k, d) { try { const v = localStorage.getItem("act261_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("act261_" + k, JSON.stringify(v)); } catch (e) {} }
};

// Weak spots: { type: { misses, lastMissed } }  shared by all three tools
const weak = {
  all() { return store.get("weak", {}); },
  miss(type) { const w = weak.all(); w[type] = { misses: (w[type]?.misses || 0) + 1, last: Date.now() }; store.set("weak", w); },
  clear(type) { const w = weak.all(); delete w[type]; store.set("weak", w); },
  top() { const w = weak.all(); const k = Object.keys(w); k.sort((a, b) => w[b].misses - w[a].misses); return k; }
};

function header(active) {
  const links = [["index.html", "Home"], ["practice.html", "Practice"], ["drill.html", "Mistake drill"], ["mock.html", "Mock test"]];
  document.body.insertAdjacentHTML("afterbegin",
    `<header class="site"><div class="wrap"><a class="brand" href="index.html">ACT 261 <span>Exam 4</span> Prep</a><nav>` +
    links.map(([h, t]) => `<a href="${h}" class="${h === active ? "on" : ""}">${t}</a>`).join("") +
    `</nav></div></header>`);
  document.body.insertAdjacentHTML("beforeend",
    `<footer>Built by Kyle Kavon for BMIS 235 · Tax numbers: ${TAX.year} federal, single filer · Always check against your ACT 261 slides</footer>`);
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// Draws a question into el. onCheck(result, userInput) is called on submit.
// opts.feedback = show right/wrong + steps right away (false for mock test)
function renderQ(el, q, onCheck, opts = { feedback: true }) {
  const id = "q" + Math.random().toString(36).slice(2, 8);
  let input;
  if (q.kind === "mc") {
    input = `<div class="choices">` + q.choices.map((c, i) =>
      `<label><input type="radio" name="${id}" value="${i}">${esc(c)}</label>`).join("") + `</div>`;
  } else {
    const hint = q.unit === "$" ? "e.g. 12450 or -300" : q.unit === "%" ? "percent, e.g. 12.5" : q.unit;
    input = `<div class="answer-row"><input class="ans" inputmode="decimal" placeholder="${hint}" aria-label="Your answer"></div>`;
  }
  el.innerHTML = `<div class="chip">${esc(q.topic)}</div><div class="qlabel">${esc(q.label)}</div>
    <div class="qprompt">${q.prompt}</div>${input}
    ${opts.feedback ? `<div class="answer-row" style="margin-top:12px"><button class="check">Check</button></div>` : ""}
    <div class="fbbox"></div>`;

  const read = () => {
    if (q.kind === "mc") { const r = el.querySelector(`input[name=${id}]:checked`); return r ? q.choices[+r.value] : null; }
    return el.querySelector("input.ans").value;
  };
  const submit = () => {
    const val = read();
    if (val == null || val === "") { if (opts.feedback) el.querySelector(".fbbox").innerHTML = `<div class="fb bad">Put in an answer first.</div>`; return; }
    const res = checkAnswer(q, val);
    if (res.invalid) { el.querySelector(".fbbox").innerHTML = `<div class="fb bad">Just type a number (you can use $ , % or a minus sign).</div>`; return; }
    if (opts.feedback) {
      el.querySelectorAll("input, button.check").forEach(x => x.disabled = true);
      el.querySelector(".fbbox").innerHTML = feedbackHTML(q, res, val);
    }
    onCheck && onCheck(res, val);
  };
  if (opts.feedback) {
    el.querySelector("button.check").onclick = submit;
    const box = el.querySelector("input.ans");
    if (box) { box.addEventListener("keydown", e => { if (e.key === "Enter") submit(); }); box.focus(); }
  }
  return { read, submit };
}

function feedbackHTML(q, res, val) {
  const steps = `<ol class="steps">${q.steps.map(s => `<li>${s}</li>`).join("")}</ol>`;
  if (res.correct) return `<div class="fb good"><b>Correct.</b> ${esc(fmtAnswer(q))}<details><summary>See the steps</summary>${steps}</details></div>`;
  return `<div class="fb bad"><b>Not quite.</b> You said ${esc(val)}, answer is <b>${esc(fmtAnswer(q))}</b>.
    ${res.trap ? `<div class="trap"><b>Here's what probably happened:</b> ${esc(res.trap)}</div>` : ""}
    ${KEY_IDEAS[q.type] ? `<div class="trap" style="border-left-color:var(--navy)"><b>The big idea:</b> ${esc(KEY_IDEAS[q.type])}</div>` : ""}
    <div style="color:var(--ink);margin-top:8px"><b>How to do it, step by step:</b></div>${steps}
    <div style="color:var(--ink);margin-top:8px;font-size:14px">Try it again on paper before you hit the next problem.</div></div>`;
}

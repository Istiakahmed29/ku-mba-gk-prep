(function(){
"use strict";
const D = window.GK_DATA;
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s==null?"":s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LETTERS = ["A","B","C","D"];
const TAG_LABEL = {recent:"সাম্প্রতিক", classic:"Classic", predicted:"সম্ভাব্য", past:"KU past topic", capsule:"Capsule"};

/* ---------- progress storage ---------- */
const LS_KEY = "ku-mba-gk-progress-v1";
function loadProg(){
  try{ return JSON.parse(localStorage.getItem(LS_KEY)) || {attempts:{}, mocks:[]}; }
  catch(e){ return {attempts:{}, mocks:[]}; }
}
function saveProg(p){ try{ localStorage.setItem(LS_KEY, JSON.stringify(p)); }catch(e){} }
let prog = loadProg();
function recordAttempt(q, correct){
  const a = prog.attempts[q.id] || {n:0, ok:0, last:false, cat:q.cat};
  a.n++; if(correct) a.ok++; a.last = correct; a.cat = q.cat;
  prog.attempts[q.id] = a; saveProg(prog);
}
function wrongIds(){ return Object.keys(prog.attempts).filter(id => !prog.attempts[id].last); }

/* ---------- navigation ---------- */
function show(view){
  $$(".view").forEach(v => v.classList.add("hidden"));
  const el = $("#view-"+view); if(el) el.classList.remove("hidden");
  $$(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.nav===view));
  window.scrollTo({top:0, behavior:"smooth"});
  if(view==="progress") renderProgress();
  if(view==="quiz") renderQuizSetup();
}
document.addEventListener("click", e => {
  const nav = e.target.closest("[data-nav]");
  if(nav){ show(nav.dataset.nav); return; }
  const mock = e.target.closest("[data-mock]");
  if(mock){ startMock(mock.dataset.mock); return; }
  const qm = e.target.closest("[data-quizmode]");
  if(qm){ startQuiz(qm.dataset.quizmode); return; }
});
$("#homeStarBtn").addEventListener("click", () => startQuiz("star"));

/* ---------- home ---------- */
$("#heroStats").innerHTML =
  `<div class="stat"><b>${D.meta.readCount}</b>Notes Q&amp;A</div>` +
  `<div class="stat"><b>${D.meta.quizCount}</b>Quiz MCQ</div>` +
  `<div class="stat"><b>${D.meta.starCount}</b>★ Important</div>` +
  `<div class="stat"><b>${D.meta.trickyCount}</b>🧩 Tricky</div>` +
  `<div class="stat"><b>8</b>Category</div>`;
(function(){
  const now = new Date();
  const bad = new Date("2027-01-03T10:00:00+06:00");
  const days = Math.ceil((bad - now)/86400000);
  $("#countdown").textContent = days > 0 ? `BAD পরীক্ষার আর ${days} দিন বাকি।` : "";
})();

/* ---------- read ---------- */
let readCat = "all";
function tagBadge(t){ return `<span class="badge b-${t}">${TAG_LABEL[t]||t}</span>`; }
function renderReadCats(){
  const all = [{id:"all", bn:"সব category"}].concat(D.cats);
  $("#readCats").innerHTML = all.map(c =>
    `<button class="chip ${readCat===c.id?"active":""}" data-rcat="${c.id}">${esc(c.bn)}</button>`).join("");
  $$("#readCats .chip").forEach(b => b.addEventListener("click", () => { readCat = b.dataset.rcat; renderReadCats(); renderRead(); }));
}
function renderRead(){
  const q = $("#readSearch").value.trim().toLowerCase();
  const starOnly = $("#readStar").checked;
  const hide = $("#readHide").checked;
  let list = D.read.filter(it =>
    (readCat==="all" || it.cat===readCat) &&
    (!starOnly || it.star) &&
    (!q || (it.q+" "+it.a+" "+it.expl).toLowerCase().includes(q)));
  $("#readCount").textContent = `${list.length}টা প্রশ্ন-উত্তর দেখাচ্ছে (মোট ${D.read.length})`;
  $("#readList").innerHTML = list.map(it => `
    <div class="qa ${hide?"hide-ans":""}" data-id="${it.id}">
      <div>${it.star?'<span class="badge b-star">★ Important</span>':""}${tagBadge(it.tag)}<span class="badge b-cat">${esc(it.catBn)}</span></div>
      <p class="q">${esc(it.q)}</p>
      <p class="a">উত্তর: <b>${esc(it.a)}</b></p>
      ${it.expl?`<p class="expl">${esc(it.expl)}</p>`:""}
      ${it.verify?`<p class="verify">⚠ ${esc(it.verify)}</p>`:""}
    </div>`).join("") || '<p class="note">কিছু পাওয়া যায়নি — search বদলে দেখো।</p>';
  if(hide){
    $$("#readList .qa").forEach(el => el.addEventListener("click", () => el.classList.toggle("hide-ans")));
  }
}
["readSearch","readStar","readHide"].forEach(id => $("#"+id).addEventListener("input", renderRead));
renderReadCats(); renderRead();

/* ---------- quiz ---------- */
function shuffle(arr){ const a = arr.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function renderQuizSetup(){
  $("#qcAll").textContent = `${D.quiz.length}টা প্রশ্ন`;
  $("#qcStar").textContent = `${D.quiz.filter(x=>x.star).length}টা সবচেয়ে সম্ভাবনাময়`;
  $("#qcTricky").textContent = `${D.quiz.filter(x=>x.tricky).length}টা ফাঁদ-ওয়ালা প্রশ্ন`;
  const w = wrongIds().length;
  $("#qcWrong").textContent = w ? `${w}টা ভুল জমে আছে` : "এখনো ভুল নেই — আগে practice করো";
  $("#quizCats").innerHTML = D.cats.map(c => {
    const n = D.quiz.filter(x=>x.cat===c.id).length;
    return `<button class="chip" data-qcat="${c.id}">${esc(c.bn)} (${n})</button>`;
  }).join("");
  $$("#quizCats .chip").forEach(b => b.addEventListener("click", () => startQuiz("cat:"+b.dataset.qcat)));
}
let quiz = null;
function startQuiz(mode){
  show("quiz");
  let pool;
  if(mode==="all") pool = D.quiz;
  else if(mode==="star") pool = D.quiz.filter(x=>x.star);
  else if(mode==="tricky") pool = D.quiz.filter(x=>x.tricky);
  else if(mode==="wrong"){ const w = new Set(wrongIds()); pool = D.quiz.filter(x=>w.has(x.id)); }
  else if(mode.startsWith("cat:")) pool = D.quiz.filter(x=>x.cat===mode.slice(4));
  else pool = D.quiz;
  if(!pool.length){ alert("এই mode-এ এখন প্রশ্ন নেই। আগে কিছু practice করো।"); return; }
  quiz = {list: shuffle(pool), i:0, correct:0, answered:false};
  $("#quizSetup").classList.add("hidden");
  $("#quizDone").classList.add("hidden");
  $("#quizPlay").classList.remove("hidden");
  renderQuizQ();
}
function renderQuizQ(){
  const q = quiz.list[quiz.i];
  quiz.answered = false;
  $("#quizProgressText").textContent = `প্রশ্ন ${quiz.i+1} / ${quiz.list.length}`;
  $("#quizScoreText").textContent = `সঠিক: ${quiz.correct}`;
  $("#quizBar").style.width = (quiz.i/quiz.list.length*100)+"%";
  $("#qTags").innerHTML = (q.star?'<span class="badge b-star">★ Important</span>':"") +
    (q.tricky?'<span class="badge b-tricky">🧩 Tricky</span>':"") + tagBadge(q.tag) +
    `<span class="badge b-cat">${esc(q.catBn)}</span>`;
  $("#qText").textContent = q.q;
  $("#qOpts").innerHTML = q.opts.map((o,i) =>
    `<button class="opt" data-i="${i}"><span class="letter">${LETTERS[i]}</span>${esc(o)}</button>`).join("");
  $("#qFeedback").className = "hidden"; $("#qFeedback").innerHTML = "";
  $("#qNext").classList.add("hidden");
  $$("#qOpts .opt").forEach(b => b.addEventListener("click", () => answerQuiz(parseInt(b.dataset.i,10))));
}
function answerQuiz(i){
  if(quiz.answered) return;
  quiz.answered = true;
  const q = quiz.list[quiz.i];
  const ok = i === q.ans;
  if(ok) quiz.correct++;
  recordAttempt(q, ok);
  $$("#qOpts .opt").forEach(b => {
    b.disabled = true;
    const bi = parseInt(b.dataset.i,10);
    if(bi === q.ans) b.classList.add("correct");
    else if(bi === i) b.classList.add("wrong");
  });
  const fb = $("#qFeedback");
  fb.className = ok ? "ok" : "no";
  fb.innerHTML = ok
    ? `<b>হ্যাঁ, সঠিক আছে! 🎉</b><br>সঠিক উত্তর: <b>${esc(q.opts[q.ans])}</b>${q.expl?`<br><span class="note">${esc(q.expl)}</span>`:""}`
    : `<b>ভুল হয়েছে।</b> তুমি দিয়েছ: ${esc(q.opts[i])}<br>সঠিক উত্তর: <b>${esc(q.opts[q.ans])}</b>${q.expl?`<br><span class="note">${esc(q.expl)}</span>`:""}<br><span class="note">এই প্রশ্নটা তোমার ভুলের তালিকায় যোগ হলো — পরে আবার practice করতে পারবে।</span>`;
  $("#quizScoreText").textContent = `সঠিক: ${quiz.correct}`;
  $("#qNext").classList.remove("hidden");
  $("#qNext").textContent = quiz.i+1 >= quiz.list.length ? "Result দেখো →" : "পরের প্রশ্ন →";
}
$("#qNext").addEventListener("click", () => {
  quiz.i++;
  if(quiz.i >= quiz.list.length) finishQuiz();
  else renderQuizQ();
});
$("#qQuit").addEventListener("click", finishQuiz);
function finishQuiz(){
  $("#quizPlay").classList.add("hidden");
  const total = quiz.i + (quiz.answered?1:0);
  const done = Math.min(total, quiz.list.length);
  const pct = done ? Math.round(quiz.correct/done*100) : 0;
  $("#quizDone").classList.remove("hidden");
  $("#quizDone").innerHTML = `
    <p class="score-big">${quiz.correct} / ${done}</p>
    <p style="text-align:center">Accuracy: <b>${pct}%</b> · ভুল জমে আছে: <b>${wrongIds().length}টা</b></p>
    <div class="quiz-actions" style="justify-content:center">
      <button class="btn primary" id="qdWrong">↩ ভুলগুলো আবার practice</button>
      <button class="btn" id="qdHome">Quiz menu</button>
      <button class="btn" data-mock="bad">BAD Mock দাও</button>
    </div>`;
  $("#qdWrong").addEventListener("click", () => startQuiz("wrong"));
  $("#qdHome").addEventListener("click", () => { $("#quizDone").classList.add("hidden"); $("#quizSetup").classList.remove("hidden"); renderQuizSetup(); });
}

/* ---------- mock ---------- */
const MOCK_PLAN = {
  bad: {title:"BAD Mock — Recent Knowledge (Business & Economy)", n:10, plan:[["business",5],["recent-bd",3],["mgmt",1],["recent-world",1]]},
  hrm: {title:"HRM Mock — General Knowledge", n:15, plan:[["business",5],["recent-bd",4],["recent-world",2],["bd-static",2],["mgmt",1],["sports",1]]}
};
let mock = null, mockTimerInt = null;
function startMock(kind){
  show("mock");
  const cfg = MOCK_PLAN[kind];
  let list = [];
  cfg.plan.forEach(([cat,n]) => { list = list.concat(shuffle(D.quiz.filter(x=>x.cat===cat)).slice(0,n)); });
  list = shuffle(list).slice(0, cfg.n);
  mock = {kind, cfg, list, i:0, answers:[], started:Date.now()};
  $("#mockSetup").classList.add("hidden");
  $("#mockDone").classList.add("hidden");
  $("#mockPlay").classList.remove("hidden");
  clearInterval(mockTimerInt);
  mockTimerInt = setInterval(() => {
    const s = Math.floor((Date.now()-mock.started)/1000);
    $("#mockTimer").textContent = `⏱ ${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
  }, 500);
  renderMockQ();
}
function renderMockQ(){
  const q = mock.list[mock.i];
  $("#mockProgressText").textContent = `${mock.cfg.title} · প্রশ্ন ${mock.i+1} / ${mock.list.length}`;
  $("#mockBar").style.width = (mock.i/mock.list.length*100)+"%";
  $("#mText").textContent = q.q;
  $("#mOpts").innerHTML = q.opts.map((o,i) =>
    `<button class="opt" data-i="${i}"><span class="letter">${LETTERS[i]}</span>${esc(o)}</button>`).join("");
  $$("#mOpts .opt").forEach(b => b.addEventListener("click", () => {
    $$("#mOpts .opt").forEach(x => x.classList.remove("correct"));
    b.classList.add("correct");
    mock.answers[mock.i] = parseInt(b.dataset.i,10);
  }));
  $("#mNext").textContent = mock.i+1 >= mock.list.length ? "Submit করো ✓" : "পরের প্রশ্ন →";
}
$("#mNext").addEventListener("click", () => {
  if(mock.answers[mock.i] === undefined){ if(!confirm("এই প্রশ্নের উত্তর দাওনি। তবু এগোবে?")) return; }
  mock.i++;
  if(mock.i >= mock.list.length) finishMock();
  else renderMockQ();
});
$("#mQuit").addEventListener("click", () => {
  if(confirm("Mock ছেড়ে দেবে? Score save হবে না।")){
    clearInterval(mockTimerInt);
    $("#mockPlay").classList.add("hidden");
    $("#mockSetup").classList.remove("hidden");
  }
});
function finishMock(){
  clearInterval(mockTimerInt);
  const secs = Math.floor((Date.now()-mock.started)/1000);
  let correct = 0;
  mock.list.forEach((q,i) => { const ok = mock.answers[i]===q.ans; if(ok) correct++; recordAttempt(q, ok); });
  prog.mocks.push({kind:mock.kind, score:correct, total:mock.list.length, secs, at:new Date().toISOString()});
  saveProg(prog);
  $("#mockPlay").classList.add("hidden");
  const pct = Math.round(correct/mock.list.length*100);
  const verdict = pct>=80 ? "দারুণ! এই ধারাটা ধরে রাখো।" : pct>=50 ? "ভালো হচ্ছে — ভুলগুলো review করে আবার mock দাও।" : "ভুলের category গুলো notes থেকে আবার পড়ে তারপর mock দাও।";
  $("#mockDone").classList.remove("hidden");
  $("#mockDone").innerHTML = `
    <div class="card">
      <p class="score-big">${correct} / ${mock.list.length}</p>
      <p style="text-align:center">${mock.cfg.title} · ${pct}% · সময় ${Math.floor(secs/60)} মিনিট ${secs%60} সেকেন্ড<br>${verdict}</p>
      <div class="quiz-actions" style="justify-content:center">
        <button class="btn primary" data-mock="${mock.kind}">আবার mock দাও</button>
        <button class="btn" id="mdWrong">↩ ভুলগুলো practice</button>
        <button class="btn" data-nav="read">Notes পড়ো</button>
      </div>
    </div>
    <h3>Review — সব প্রশ্ন</h3>` +
    mock.list.map((q,i) => {
      const ok = mock.answers[i]===q.ans;
      return `<div class="review-item">
        <p class="q"><b>${i+1}. ${esc(q.q)}</b> ${ok?"✅":"❌"}</p>
        ${ok?"":`<p class="yours">তোমার উত্তর: ${mock.answers[i]===undefined?"(দাওনি)":esc(q.opts[mock.answers[i]])}</p>`}
        <p class="right">সঠিক উত্তর: ${esc(q.opts[q.ans])}</p>
        ${q.expl?`<p class="note">${esc(q.expl)}</p>`:""}
      </div>`;
    }).join("");
  $("#mdWrong").addEventListener("click", () => startQuiz("wrong"));
}

/* ---------- progress ---------- */
function renderProgress(){
  const ids = Object.keys(prog.attempts);
  const totalAtt = ids.reduce((s,id)=>s+prog.attempts[id].n,0);
  const totalOk = ids.reduce((s,id)=>s+prog.attempts[id].ok,0);
  const acc = totalAtt ? Math.round(totalOk/totalAtt*100) : 0;
  const catRows = D.cats.map(c => {
    const qs = D.quiz.filter(x=>x.cat===c.id);
    const att = qs.filter(x=>prog.attempts[x.id]);
    const okc = att.filter(x=>prog.attempts[x.id].last).length;
    const pct = att.length ? Math.round(okc/att.length*100) : 0;
    return `<div class="catbar"><span class="lbl">${esc(c.bn)}</span><span class="bar"><div style="width:${pct}%"></div></span><span class="val">${att.length?okc+"/"+att.length+" · "+pct+"%":"শুরু হয়নি"}</span></div>`;
  }).join("");
  const mockRows = prog.mocks.slice().reverse().slice(0,10).map(m =>
    `<tr><td>${m.kind.toUpperCase()}</td><td>${m.score}/${m.total}</td><td>${Math.floor(m.secs/60)}m ${m.secs%60}s</td><td>${new Date(m.at).toLocaleDateString("bn-BD")}</td></tr>`).join("");
  $("#progressBody").innerHTML = `
    <div class="hero-stats" style="color:var(--ink)">
      <div class="stat" style="background:var(--accent-soft);border-color:var(--line)"><b>${ids.length}</b>প্রশ্ন attempt</div>
      <div class="stat" style="background:var(--accent-soft);border-color:var(--line)"><b>${acc}%</b>Overall accuracy</div>
      <div class="stat" style="background:var(--accent-soft);border-color:var(--line)"><b>${wrongIds().length}</b>ভুল জমে আছে</div>
      <div class="stat" style="background:var(--accent-soft);border-color:var(--line)"><b>${prog.mocks.length}</b>Mock দেওয়া</div>
    </div>
    <div class="card"><h3>Category অনুযায়ী অবস্থা</h3>${catRows}
    <p class="note">যে category-তে % কম, notes-এর সেই অংশটা আবার পড়ে quiz দাও।</p></div>
    <div class="card"><h3>Mock history</h3>${mockRows?`<div class="table-wrap"><table><tr><th>Mock</th><th>Score</th><th>সময়</th><th>তারিখ</th></tr>${mockRows}</table></div>`:'<p class="note">এখনো mock দাওনি।</p>'}</div>`;
}
$("#resetProgress").addEventListener("click", () => {
  if(confirm("সব progress মুছে যাবে। নিশ্চিত?")){ prog = {attempts:{}, mocks:[]}; saveProg(prog); renderProgress(); }
});

/* ---------- print area ---------- */
$("#printArea").innerHTML = "<h2>KU MBA GK Notes — সব প্রশ্ন-উত্তর</h2>" + D.read.map(it =>
  `<div class="qa"><p class="q">${it.star?"★ ":""}${esc(it.q)}</p><p class="a">উত্তর: <b>${esc(it.a)}</b></p>${it.expl?`<p class="expl">${esc(it.expl)}</p>`:""}</div>`).join("");

/* ---------- PDF download (assembled in browser from base64 parts) ---------- */
(function(){
  const link = document.querySelector('a[href="notes.pdf"]');
  if(!link) return;
  link.addEventListener("click", async e => {
    e.preventDefault();
    const old = link.textContent;
    link.textContent = "⏳ PDF তৈরি হচ্ছে…";
    try{
      let b64 = "";
      for(let i=1;i<=8;i++){
        const r = await fetch("notes.pdf.b64.part"+i);
        if(!r.ok) throw new Error("part "+i);
        b64 += (await r.text()).replace(/\s+/g,"");
      }
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], {type:"application/pdf"}));
      const a = document.createElement("a");
      a.href = url; a.download = "ku-mba-gk-notes.pdf";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 4000);
      link.textContent = "✅ PDF download হয়েছে — আবার চাইলে click করো";
    }catch(err){
      link.textContent = old;
      alert("PDF তৈরি করা যায়নি। Notes অংশ থেকে print করে নাও, অথবা পরে আবার চেষ্টা করো।");
    }
  });
})();

show("home");
})();

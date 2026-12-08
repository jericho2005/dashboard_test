// ---- Data ----
const meds = [
  {id:1, name:"Amoxicillin 500mg", dose:"1 capsule", stock:42, max:60, times:[{d:0,h:8},{d:0,h:20},{d:2,h:8},{d:4,h:8},{d:5,h:20}]},
  {id:2, name:"Metformin 850mg", dose:"1 tablet", stock:6, max:60, times:[{d:1,h:7},{d:3,h:19},{d:6,h:7}]},
  {id:3, name:"Vitamin D3", dose:"1 softgel", stock:28, max:30, times:[{d:3,h:12},{d:5,h:12}]},
  {id:4, name:"Losartan 50mg", dose:"1 tablet", stock:5, max:30, times:[{d:2,h:21}]}
];
const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const stockPeriods = {
  Today:{pct:100, bars:[100,100,100,100,100,100,100]},
  Week:{pct:88, bars:[100,98,95,93,91,90,88]},
  Year:{pct:64, bars:[90,82,75,80,70,66,72,60,68,58,62,64]}
};
const taken = new Set(); // "medId-day-hour"
let month = new Date();
let period = "Today";

// ---- Helpers ----
const $ = (s, el=document) => el.querySelector(s);
const pad = n => String(n).padStart(2,"0");
const fmtTime = h => `${h%12||12}:00 ${h<12?"AM":"PM"}`;
const mondayIndex = d => (d.getDay()+6)%7;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("show"),2200)}

function nextDose(){
  const now = new Date(), out = [];
  meds.forEach(m=>m.times.forEach(t=>{
    for(let w=0;w<2;w++){
      const dt = new Date(now); 
      dt.setDate(now.getDate() + ((t.d - mondayIndex(now) + 7) % 7) + w*7);
      dt.setHours(t.h,0,0,0);
      if(dt>now) out.push({m,dt});
    }
  }));
  return out.sort((a,b)=>a.dt-b.dt)[0];
}

// ---- Views ----
function dashboard(){
  const n = nextDose();
  const lowMeds = meds.filter(m=>m.stock/m.max<=.2);
  return `
  <div class="stack">
    <section class="card hero" aria-label="Patient">
      <div class="avatar" aria-hidden="true">J</div>
      <div class="who"><h1 style="margin:0">Jericho</h1><small>Patient since March 2026</small></div>
      <button class="icon-btn" id="refresh" title="Refresh">Refresh</button>
      <div class="next">
        <div><small>Your next medicine</small><strong>${n.m.name}</strong></div>
        <div class="when"><small>${n.dt.toLocaleDateString("en-US",{weekday:"long"})}</small>${n.dt.toLocaleDateString("en-US",{month:"short",day:"numeric"})}<br>${fmtTime(n.dt.getHours())}</div>
      </div>
    </section>

    <section class="card" aria-label="Medicine schedule">
      <div class="sched-head">
        <h2>Medicine schedule</h2>
        <div class="month">
          <button id="prev" aria-label="Previous month">‹</button>
          <strong id="mlabel" style="min-width:110px;text-align:center"></strong>
          <button id="next" aria-label="Next month">›</button>
        </div>
      </div>
      <div class="hours"><span></span><div><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div></div>
      <div class="grid" id="grid"></div>
      <div class="legend"><span><i style="background:var(--red)"></i>Upcoming</span><span><i style="background:var(--brown)"></i>Taken (click a block to mark)</span></div>
    </section>

    <div class="bottom">
      <section class="card" aria-label="Stock">
        <div class="stock">
          <div class="ring" id="ring"><span id="pct"></span></div>
          <div style="flex:1;min-width:180px">
            <div class="tabs" role="group" aria-label="Stock period">
              ${Object.keys(stockPeriods).map(p=>`<button aria-pressed="${p===period}" data-p="${p}">${p}</button>`).join("")}
            </div>
            <div class="bars" id="bars"></div>
          </div>
        </div>
        <small style="color:var(--brown-mid)">Total stock across all medicines</small>
      </section>
      <section class="card warn" aria-label="Low stock warning">
        <strong>${lowMeds.length} low on stock</strong>
        <ul>${lowMeds.map(m=>`<li>${m.name}: ${m.stock} left</li>`).join("")}</ul>
      </section>
      <button class="export" id="export">Export reports</button>
    </div>
  </div>`;
}



// ---- Rendering ----
function render(){
  $("#view").innerHTML = dashboard();
  bindDashboard();
}

function drawGrid(){
  $("#mlabel").textContent = month.toLocaleDateString("en-US",{month:"long",year:"numeric"});
  $("#grid").innerHTML = days.map((d,i)=>{
    const blocks = meds.flatMap(m=>m.times.filter(t=>t.d===i).map(t=>{
      const key=`${m.id}-${i}-${t.h}`, left=t.h/24*100;
      return `<button class="dose ${taken.has(key)?"taken":"pending"}" data-k="${key}" style="left:${left}%;width:${Math.max(14,100/6)}%" title="${m.name} · ${fmtTime(t.h)}">${m.name.split(" ")[0]}</button>`;
    })).join("");
    return `<div class="day">${d}</div><div class="track">${blocks}</div>`;
  }).join("");
  $("#grid").querySelectorAll(".dose").forEach(b=>b.onclick=()=>{
    const k=b.dataset.k; taken.has(k)?taken.delete(k):taken.add(k);
    drawGrid(); toast(taken.has(k)?"Dose marked as taken":"Dose set back to upcoming");
  });
}
function drawStock(){
  const s=stockPeriods[period];
  $("#ring").style.setProp

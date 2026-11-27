
const SUPABASE_URL = "https://mfsnbcfaohbgwnaoanbr.supabase.co";
const SUPABASE_KEY = "sb_publishable_IxSiMbkp5r3atG6Kr-EVkQ_oFxS0Czs";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);

let currentUser = null;
let active = null;
let tick = null;
let cloudJobs = [];
let cloudBids = [];
let cloudTimes = [];

function money(n) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD"
  }).format(n || 0);
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;",
    '"':"&quot;", "'":"&#39;"
  }[c]));
}

function show(tab) {
  document.querySelectorAll(".page").forEach(p =>
    p.classList.toggle("active", p.id === tab)
  );
  document.querySelectorAll(".tab").forEach(b =>
    b.classList.toggle("selected", b.dataset.tab === tab)
  );
}

document.querySelectorAll("[data-tab]").forEach(b =>
  b.onclick = () => show(b.dataset.tab)
);
document.querySelectorAll("[data-go]").forEach(b =>
  b.onclick = () => show(b.dataset.go)
);

function setStatus(message) {
  $("syncStatus").textContent = message;
}

async function loadCloud() {
  setStatus("Syncing…");

  const [jobs, bids, times] = await Promise.all([
    db.from("jobs").select("*").order("created_at", {ascending:false}),
    db.from("bids").select("*").order("created_at", {ascending:false}),
    db.from("time_entries").select("*").order("created_at", {ascending:false})
  ]);

  const error = jobs.error || bids.error || times.error;
  if (error) {
    setStatus("Sync error");
    alert("Couldn't load your business records: " + error.message);
    return;
  }

  cloudJobs = jobs.data || [];
  cloudBids = bids.data || [];
  cloudTimes = times.data || [];
  refresh();
  setStatus("Cloud synced");
}

function refresh() {
  const activeJobs = cloudJobs.filter(j =>
    !["Completed", "Paid"].includes(j.status)
  );

  $("statJobs").textContent = activeJobs.length;
  $("statBids").textContent = cloudBids.length;

  const totalHours = cloudTimes.reduce((s,t) => s + Number(t.hours || 0), 0);
  $("statHours").textContent = totalHours.toFixed(1);
  $("snapHours").textContent = totalHours.toFixed(1);
  $("statExpenses").textContent = "$0.00";

  $("snapBids").textContent = money(
    cloudBids.reduce((s,b) => s + Number(b.total || 0), 0)
  );

  $("bidList").className = "stack" + (cloudBids.length ? "" : " empty");
  $("bidList").innerHTML = cloudBids.length
    ? cloudBids.map(b => `
      <div class="item">
        <div class="item-top">
          <strong>${esc(b.name)}</strong>
          <span class="pill">${money(b.total)}</span>
        </div>
        <p>Cost ${money(b.cost)} · ${b.margin}% target margin</p>
      </div>`).join("")
    : "No cloud bids yet.";

  $("jobList").className = "stack" + (cloudJobs.length ? "" : " empty");
  $("jobList").innerHTML = cloudJobs.length
    ? cloudJobs.map(j => `
      <div class="item">
        <div class="item-top">
          <strong>${esc(j.name)}</strong>
          <span class="pill">${esc(j.status)}</span>
        </div>
        <p>${esc(j.address || "No address added")}</p>
        <p>${esc(j.notes || "")}</p>
      </div>`).join("")
    : "No cloud jobs yet.";

  $("timeList").className = "stack" + (cloudTimes.length ? "" : " empty");
  $("timeList").innerHTML = cloudTimes.length
    ? cloudTimes.map(t => `
      <div class="item">
        <div class="item-top">
          <strong>${esc(t.job_name)}</strong>
          <span class="pill">${Number(t.hours || 0).toFixed(2)} hrs</span>
        </div>
        <p>${new Date(t.started_at).toLocaleString()} – ${
          t.ended_at ? new Date(t.ended_at).toLocaleTimeString() : "In progress"
        }</p>
      </div>`).join("")
    : "No cloud time entries yet.";

  $("clockJob").innerHTML =
    '<option value="">Select a job</option>' +
    cloudJobs.map(j =>
      `<option value="${esc(j.id)}">${esc(j.name)}</option>`
    ).join("");
}

async function signIn() {
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;

  if (!email || !password) {
    $("authMessage").textContent = "Enter your email and password.";
    return;
  }

  $("signInBtn").disabled = true;
  $("authMessage").textContent = "Signing in…";

  const { data, error } = await db.auth.signInWithPassword({
    email, password
  });

  $("signInBtn").disabled = false;

  if (error) {
    $("authMessage").textContent = error.message;
    return;
  }

  currentUser = data.user;
  await enterApp();
}

async function enterApp() {
  $("authScreen").style.display = "none";
  $("app").style.display = "block";
  $("tabbar").style.display = "flex";
  $("signOutBtn").style.display = "block";
  await loadCloud();
}

$("signInBtn").onclick = signIn;
$("authPassword").addEventListener("keydown", e => {
  if (e.key === "Enter") signIn();
});

$("signOutBtn").onclick = async () => {
  await db.auth.signOut();
  location.reload();
};

function calc() {
  const cost = ["labor","materials","equipment","other"]
    .reduce((s,id) => s + (Number($(id).value) || 0), 0);
  const margin = Number($("margin").value);
  $("marginLabel").textContent = margin + "%";
  $("bidCost").textContent = "Total cost: " + money(cost);
  const total = cost / (1 - margin / 100);
  $("bidTotal").textContent = money(total);
  return {cost, margin, total};
}

["labor","materials","equipment","other","margin"].forEach(id =>
  $(id).addEventListener("input", calc)
);
calc();

$("bidForm").onsubmit = async e => {
  e.preventDefault();
  const estimate = calc();

  const { error } = await db.from("bids").insert({
    name: $("bidName").value.trim(),
    cost: estimate.cost,
    margin: estimate.margin,
    total: estimate.total,
    status: "Open"
  });

  if (error) {
    alert("Couldn't save bid: " + error.message);
    return;
  }

  e.target.reset();
  ["labor","materials","equipment","other"].forEach(id => $(id).value = 0);
  $("margin").value = 25;
  calc();
  await loadCloud();
  alert("Bid saved to the cloud.");
};

$("jobForm").onsubmit = async e => {
  e.preventDefault();

  const { error } = await db.from("jobs").insert({
    name: $("jobName").value.trim(),
    address: $("jobAddress").value.trim(),
    status: $("jobStatus").value,
    notes: $("jobNotes").value.trim()
  });

  if (error) {
    alert("Couldn't save job: " + error.message);
    return;
  }

  e.target.reset();
  await loadCloud();
  alert("Job saved to the cloud.");
};

$("clockBtn").onclick = async () => {
  if (!active) {
    const jobId = $("clockJob").value;
    const job = cloudJobs.find(j => j.id === jobId);

    if (!job) {
      alert("Choose a job first.");
      return;
    }

    active = {jobId, jobName:job.name, start:new Date().toISOString()};
    $("clockStatus").textContent = "CLOCKED IN · " + job.name;
    $("clockBtn").textContent = "Clock out";
    tick = setInterval(updateTimer, 1000);
    updateTimer();
    return;
  }

  const end = new Date();
  const start = new Date(active.start);
  const hours = (end - start) / 3600000;

  const { error } = await db.from("time_entries").insert({
    job_id: active.jobId,
    job_name: active.jobName,
    started_at: active.start,
    ended_at: end.toISOString(),
    hours
  });

  if (error) {
    alert("Couldn't save time entry: " + error.message);
    return;
  }

  active = null;
  clearInterval(tick);
  $("clockStatus").textContent = "NOT CLOCKED IN";
  $("timer").textContent = "00:00:00";
  $("clockBtn").textContent = "Clock in";
  await loadCloud();
};

function updateTimer() {
  if (!active) return;
  const seconds = Math.floor((Date.now() - new Date(active.start)) / 1000);
  const h = String(Math.floor(seconds / 3600)).padStart(2,"0");
  const m = String(Math.floor(seconds % 3600 / 60)).padStart(2,"0");
  const s = String(seconds % 60).padStart(2,"0");
  $("timer").textContent = `${h}:${m}:${s}`;
}

function assistant(q) {
  const text = q.toLowerCase();
  const hours = cloudTimes.reduce((s,t) => s + Number(t.hours || 0), 0);
  const bidTotal = cloudBids.reduce((s,b) => s + Number(b.total || 0), 0);

  if (text.includes("bid"))
    return `You have ${cloudBids.length} saved bids worth ${money(bidTotal)} combined.`;
  if (text.includes("hour") || text.includes("time"))
    return `You have logged ${hours.toFixed(2)} hours across ${cloudTimes.length} entries.`;
  if (text.includes("job"))
    return `You have ${cloudJobs.length} jobs saved, with ${cloudJobs.filter(j => !["Completed","Paid"].includes(j.status)).length} still active.`;

  return `Business snapshot: ${cloudJobs.length} jobs, ${cloudBids.length} bids worth ${money(bidTotal)}, and ${hours.toFixed(2)} recorded hours.`;
}

function send(q) {
  if (!q.trim()) return;
  const user = document.createElement("div");
  user.className = "bubble user";
  user.textContent = q;
  $("chat").append(user);

  const reply = document.createElement("div");
  reply.className = "bubble bot";
  reply.textContent = assistant(q);
  $("chat").append(reply);
  $("chat").scrollTop = $("chat").scrollHeight;
}

$("chatForm").onsubmit = e => {
  e.preventDefault();
  send($("chatInput").value);
  $("chatInput").value = "";
};

document.querySelectorAll(".prompt").forEach(b =>
  b.onclick = () => send(b.textContent)
);

async function start() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    $("authMessage").textContent = error.message;
    return;
  }

  if (data.session) {
    currentUser = data.session.user;
    await enterApp();
  }
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => {})
  );
}

start();

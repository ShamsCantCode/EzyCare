/* EzyCare — frontend prototype. All account and sample data is in memory and resets on refresh. */

const DISTRICTS = ["Bagerhat","Bandarban","Barguna","Barishal","Bhola","Bogura","Brahmanbaria","Chandpur","Chapainawabganj","Chattogram","Chuadanga","Cumilla","Cox's Bazar","Dhaka","Dinajpur","Faridpur","Feni","Gaibandha","Gazipur","Gopalganj","Habiganj","Jamalpur","Jashore","Jhalokathi","Jhenaidah","Joypurhat","Khagrachhari","Khulna","Kishoreganj","Kurigram","Kushtia","Lakshmipur","Lalmonirhat","Madaripur","Magura","Manikganj","Meherpur","Moulvibazar","Munshiganj","Mymensingh","Naogaon","Narail","Narayanganj","Narsingdi","Natore","Netrokona","Nilphamari","Noakhali","Pabna","Panchagarh","Patuakhali","Pirojpur","Rajbari","Rajshahi","Rangamati","Rangpur","Satkhira","Shariatpur","Sherpur","Sirajganj","Sunamganj","Sylhet","Tangail","Thakurgaon"];

// Accounts created through Sign up (in memory only; resets on refresh).
const users = [];

const state = { role:null, user:null, resetPhone:null };
// Brief undo window prevents accidental dose confirmations.
const pendingDoseChecks = new Map();
const DOSE_CONFIRM_DELAY = 8000;
const $ = id => document.getElementById(id);
const PHONE_RE = /^01[3-9]\d{8}$/;
const PASS_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const DEFAULT_AVATAR = $("photo-prev").src;
let photoURL = "";

/* ---------- helpers ---------- */
function show(id){
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  window.scrollTo(0,0);
}
function toast(msg){
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 2600);
}
function setErr(id, msg){
  const field = $(id).closest(".field");
  field.classList.toggle("invalid", !!msg);
  field.querySelector(".err").textContent = msg || "";
  return !msg;
}
function check(rules){
  let ok = true, firstBad = null;
  rules.forEach(([id, msg]) => { if(!setErr(id, msg)){ ok = false; firstBad = firstBad || id; } });
  if(firstBad) $(firstBad).focus();
  return ok;
}
const need = (id, label) => $(id).value.trim() ? "" : `Please enter ${label}.`;
const phoneMsg = id => !$(id).value.trim() ? "Please enter your phone number."
  : PHONE_RE.test($(id).value.trim()) ? "" : "Enter an 11-digit mobile number, like 01712345678.";
const passMsg = id => !$(id).value ? "Please enter a password."
  : PASS_RE.test($(id).value) ? "" : "Use at least 8 characters, including a capital letter, a small letter and a number.";
const label = r => r === "caregiver" ? "Caregiver" : "Patient";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));


// Small, self-contained Lucide-style SVG set. Keeping the SVGs local means
// the interface does not depend on an external icon CDN or extra project files.
const ICON_PATHS = {
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  stethoscope:'<path d="M6 3v6a6 6 0 0 0 12 0V3"/><path d="M4 3h4M16 3h4M12 15v2a3 3 0 0 0 6 0v-1"/><circle cx="20" cy="14" r="2"/>',
  'file-text':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  pill:'<path d="M7 17a5 5 0 0 1 0-10h10a5 5 0 0 1 0 10H7Z"/><path d="m8.5 8.5 7 7"/>',
  user:'<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  x:'<path d="m18 6-12 12M6 6l12 12"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  pencil:'<path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6M10 11v5m4-5v5"/>',
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.7L7.7 9.5a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 1.7-.6l2.8.5a2 2 0 0 1 1.7 1.8Z"/>',
  calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  back:'<path d="m15 18-6-6 6-6M9 12h12"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  'log-out':'<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
  upload:'<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  'chevron-down':'<path d="m6 9 6 6 6-6"/>'
};
function iconSvg(name, size=20){
  return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS["file-text"]}</svg>`;
}

const fmtTime = t => { let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; return `${(h % 12) || 12}:${String(m).padStart(2,"0")} ${ap}`; };
const ageOf = dob => Math.max(0, Math.floor((Date.now() - new Date(dob)) / 31557600000));

/* ---------- boot ---------- */
$("districts").innerHTML = DISTRICTS.map(d => `<option value="${d}">`).join("");
function updatePasswordChecklist(){
  const value=$("su-pass").value;
  const rules={length:value.length>=8,upper:/[A-Z]/.test(value),lower:/[a-z]/.test(value),number:/\d/.test(value)};
  document.querySelectorAll("[data-password-rule]").forEach(item=>{
    const valid=!!rules[item.dataset.passwordRule];
    item.classList.toggle("valid",valid);
    item.querySelector(".rule-mark").textContent=valid?"✓":"○";
  });
}
$("su-pass").addEventListener("input",updatePasswordChecklist);
$("su-pass").addEventListener("input",()=>{if($("su-pass2").value) setErr("su-pass2",$("su-pass2").value===$("su-pass").value?"":"Passwords do not match.");});
$("su-pass2").addEventListener("input",()=>{if($("su-pass2").value) setErr("su-pass2",$("su-pass2").value===$("su-pass").value?"":"Passwords do not match.");});

setTimeout(() => show("role"), 2200);

/* ---------- navigation ---------- */
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => show(b.dataset.go)));
document.querySelectorAll(".role-card").forEach(b => b.addEventListener("click", () => {
  state.role = b.dataset.role;
  $("signin-role").textContent = `Signing in as a ${label(state.role).toLowerCase()}.`;
  show("signin");
}));
$("go-signup").addEventListener("click", () => openSignup());
$("go-forgot").addEventListener("click", () => { resetForgot(); show("forgot"); });

document.querySelectorAll("[data-eye]").forEach(b => b.addEventListener("click", () => {
  const input = $(b.dataset.eye), hidden = input.type === "password";
  input.type = hidden ? "text" : "password";
  b.textContent = hidden ? "Hide" : "Show";
}));

/* ---------- sign in ---------- */
function signIn(user){
  if(!user){ toast("Choose an account type first."); return; }
  state.user = user;
  renderApp();
  show("home");
}
$("signin-form").addEventListener("submit", e => {
  e.preventDefault();
  if(!check([["si-phone", phoneMsg("si-phone")], ["si-pass", passMsg("si-pass")]])) return;
  const user = users.find(u => u.phone === $("si-phone").value.trim() && u.role === state.role);
  if(!user || user.password !== $("si-pass").value) return setErr("si-pass", "Phone number or password is incorrect.");
  e.target.reset(); signIn(user);
});
$("signout").addEventListener("click", () => { state.user = null; show("role"); });

/* ---------- sign up ---------- */
function openSignup(){
  const cg = state.role === "caregiver";
  $("signup-role").textContent = cg ? "Caregiver account" : "Patient account";
  $("own-title").textContent = cg ? "Your details (caregiver)" : "Your details";
  document.querySelectorAll("[data-cg]").forEach(el => el.hidden = !cg);
  updatePasswordChecklist();
  show("signup");
}
$("su-photo").addEventListener("change", e => {
  const f = e.target.files[0];
  if(photoURL) URL.revokeObjectURL(photoURL);
  photoURL = f ? URL.createObjectURL(f) : "";
  $("photo-prev").src = photoURL || DEFAULT_AVATAR;
});
$("signup-form").addEventListener("submit", e => {
  e.preventDefault();
  const cg = state.role === "caregiver", v = id => $(id).value.trim();
  const dob = $("su-dob").value;
  const rules = [
    ["su-name", need("su-name", "your full name")],
    ["su-phone", phoneMsg("su-phone") || (users.some(u => u.phone === v("su-phone")) ? "This phone number already has an account." : "")],
    ["su-dob", !dob ? "Please select the date of birth." : new Date(dob) > new Date() ? "Date of birth cannot be in the future." : ""],
    ["su-gender", need("su-gender", "a gender")],
    ["su-blood", need("su-blood", "a blood group")],
    ["su-district", !v("su-district") ? "Please enter a district." : DISTRICTS.some(d => d.toLowerCase() === v("su-district").toLowerCase()) ? "" : "Choose a district from the list."],
    ["su-address", need("su-address", "an address")],
    ["su-pass", passMsg("su-pass")],
    ["su-pass2", !$("su-pass2").value ? "Please confirm your password." : $("su-pass2").value === $("su-pass").value ? "" : "Passwords do not match."]
  ];
  if(cg) rules.splice(2, 0, ["su-pname", need("su-pname", "the patient's name")], ["su-rel", need("su-rel", "your relationship")]);
  if(!check(rules)) return;

  const district = DISTRICTS.find(d => d.toLowerCase() === v("su-district").toLowerCase());
  const info = { dob, gender:$("su-gender").value, blood:$("su-blood").value, district, address:v("su-address") };
  const user = { role:state.role, name:v("su-name"), phone:v("su-phone"), password:$("su-pass").value, photo:photoURL };
  if(cg){ user.relationship = $("su-rel").value; user.patient = { name:v("su-pname"), ...info }; }
  else Object.assign(user, info);
  users.push(user);

  e.target.reset(); photoURL = ""; $("photo-prev").src = DEFAULT_AVATAR;
  toast("Account created. Welcome to EzyCare!");
  signIn(user);
});

/* ---------- forgot password (simulated OTP) ---------- */
function resetForgot(){
  ["fp1","fp2","fp3"].forEach((id, i) => { $(id).hidden = i !== 0; $(id).reset(); });
  document.querySelectorAll("#forgot .field").forEach(f => { f.classList.remove("invalid"); f.querySelector(".err").textContent = ""; });
}
$("fp1").addEventListener("submit", e => {
  e.preventDefault();
  if(!check([["fp-phone", phoneMsg("fp-phone")]])) return;
  state.resetPhone = $("fp-phone").value.trim();
  $("fp1").hidden = true; $("fp2").hidden = false; $("fp-otp").focus();
  toast("Verification code sent.");
});
$("fp2").addEventListener("submit", e => {
  e.preventDefault();
  if(!check([["fp-otp", $("fp-otp").value === "123456" ? "" : "That verification code is not correct."]])) return;
  $("fp2").hidden = true; $("fp3").hidden = false; $("fp-new").focus();
});
$("fp3").addEventListener("submit", e => {
  e.preventDefault();
  if(!check([["fp-new", passMsg("fp-new")],
    ["fp-new2", !$("fp-new2").value ? "Please confirm your password." : $("fp-new2").value === $("fp-new").value ? "" : "Passwords do not match."]])) return;
  const user = users.find(u => u.phone === state.resetPhone);
  if(user) user.password = $("fp-new").value;
  toast("Password changed. Please sign in.");
  show("signin");
});

/* ================= App shell & dashboard ================= */
function goView(name){
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
  document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("active", b.dataset.view === name));
  closeMenu(); window.scrollTo(0,0);
  if(name === "doctors") renderDoctors();
  if(name === "history") renderMedicalHistory();
  if(name === "medicines") renderMedicineTracker();
  if(name === "profile") renderProfile();
}
function openMenu(){ $("drawer").classList.add("open"); $("overlay").hidden = false; $("menu-btn").setAttribute("aria-expanded", "true"); }
function closeMenu(){ $("drawer").classList.remove("open"); $("overlay").hidden = true; $("menu-btn").setAttribute("aria-expanded", "false"); }
$("menu-btn").addEventListener("click", openMenu);
$("close-menu").addEventListener("click", closeMenu);
$("overlay").addEventListener("click", closeMenu);
document.addEventListener("keydown", e => { if(e.key === "Escape") closeMenu(); });
document.addEventListener("click", e => { const t = e.target.closest("[data-view]"); if(t) goView(t.dataset.view); });
$("signout").addEventListener("click", closeMenu);

function renderApp(){
  const u = state.user, cg = u.role === "caregiver", p = cg ? u.patient : u;
  $("dr-avatar").src = u.photo || DEFAULT_AVATAR;
  $("dr-name").textContent = u.name;
  $("dr-role").textContent = cg ? `Caregiver for ${p.name}` : "Patient";
  const navItems = [["home","Home"],["doctors","Find a Doctor"],["history","Medical History"],["medicines","Medicine Tracker"],["profile","Profile"]];
  $("nav").innerHTML = navItems.map(([view,label]) => `<button data-view="${view}" class="${view === "home" ? "active" : ""}">${iconSvg(({home:"home",doctors:"stethoscope",history:"file-text",medicines:"pill",profile:"user"})[view],19)}<span>${label}</span></button>`).join("");
  goView("home");

  const medicineOwner = medicalSubject();
  const todayDoses = getTodaysMedicineDoses(medicineOwner);
  // Keep every unticked dose visible, including overdue doses, so users can still
  // record that they took a late dose instead of losing it from the checklist.
  const pendingDoses = todayDoses.filter(d=>d.status !== "taken");
  $("view-home").innerHTML = `<div class="dash">
    ${cg ? `<div class="banner">You are managing the health records of <strong>${esc(p.name)}</strong>.</div>` : ""}
    <div class="card hero">
      <img class="avatar" alt="" src="${u.photo || DEFAULT_AVATAR}">
      <div>
        <p>${cg ? `Welcome, <strong class="caregiver-name">${esc(u.name)}</strong>` : "Welcome back"}</p>
        <h2>${cg ? `Managing health for ${esc(p.name)}` : esc(u.name)}</h2>
        <div class="chips"><span class="chip">Age ${ageOf(p.dob)}</span><span class="chip">${esc(p.gender)}</span><span class="chip">Blood ${esc(p.blood)}</span><span class="chip">${esc(p.district)}</span></div>
      </div>
    </div>
    <div class="card home-medicine-card">
      <div class="sec-head"><div><h3>Today's medicine checklist</h3><p class="medicine-subtitle">Your scheduled doses for today</p></div><button class="link" data-view="medicines">View tracker</button></div>
      ${pendingDoses.length ? `<div class="home-dose-list">${pendingDoses.map(({med,time,status})=>{const key=`${localDate()}|${med.id}|${time}`,pending=pendingDoseChecks.has(key);return `<label class="home-dose-row ${status==='due'?'is-due':''} ${status==='missed'?'is-missed':''} ${pending?'is-pending-taken':''}">
        <span class="home-dose-time">${fmtTime(time)}<small>${pending?'Taken':status==='missed'?'Overdue':status==='due'?'Due now':'Upcoming'}</small></span>
        <span class="home-dose-info"><strong>${esc(med.name)} · ${esc(med.dosage)}</strong><small>${esc(med.meal)}</small></span>
        <input class="dose-check" type="checkbox" ${pending?'checked':''} aria-label="Mark ${esc(med.name)} at ${fmtTime(time)} as taken" data-mark-dose="${esc(med.id)}|${time}">
      </label>`;}).join("")}</div>`
      : `<p class="empty">${todayDoses.length ? "You're all caught up for today." : "No scheduled doses today. Add a medicine in the Medicine Tracker."}</p>`}

    </div>
    <div class="shortcuts">
      <button class="shortcut" data-view="doctors"><span class="role-icon">${iconSvg("stethoscope",25)}</span><span><strong>Find a Doctor</strong><small>Explore doctors and chambers</small></span></button>
      <button class="shortcut" data-view="history"><span class="role-icon">${iconSvg("file-text",25)}</span><span><strong>Medical History</strong><small>Reports and prescriptions</small></span></button>
      <button class="shortcut" data-view="medicines"><span class="role-icon">${iconSvg("pill",25)}</span><span><strong>Medicine Tracker</strong><small>Doses and schedules</small></span></button>
    </div>
  </div>`;
  $("view-home").querySelectorAll("[data-mark-dose]").forEach(box=>box.addEventListener("change",()=>{
    const [id,time]=box.dataset.markDose.split("|");
    const today=localDate(), key=`${today}|${id}|${time}`;
    const med=ensureMedicines(medicineOwner).find(item=>item.id===id);
    if(!med) return;
    if(!box.checked){
      const timer=pendingDoseChecks.get(key);
      if(timer) clearTimeout(timer);
      pendingDoseChecks.delete(key);
      renderApp(); toast("Dose check undone."); return;
    }
    if(pendingDoseChecks.has(key)) return;
    const timer=setTimeout(()=>{
      pendingDoseChecks.delete(key);
      med.logs ||= {}; med.logs[today] ||= {}; med.logs[today][time]="taken";
      if(state.user) renderApp();
      toast("Dose confirmed as taken.");
    },DOSE_CONFIRM_DELAY);
    pendingDoseChecks.set(key,timer);
    renderApp();
  }));
}

/* ================= Medical History (Stage 4) ================= */
// Uploaded files are kept only in this tab's JavaScript memory. Nothing is saved to storage or a database.
function medicalSubject(){
  const u = state.user;
  if(!u) return null;
  return u.role === "caregiver" ? u.patient : u;
}
function formatHistoryDate(value){
  if(!value) return "Date not set";
  return new Date(value + "T00:00:00").toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" });
}
function formatFileSize(bytes){
  if(bytes < 1024) return `${bytes} B`;
  if(bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function renderMedicalHistory(){
  const root = $("view-history");
  if(!root || !state.user) return;
  const subject = medicalSubject();
  if(!Array.isArray(subject.medicalFiles)) subject.medicalFiles = [];
  const records = [...subject.medicalFiles].sort((a,b) => b.date.localeCompare(a.date));
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  root.innerHTML = `<div class="history-page">
    <section class="history-upload-card">
      <div class="section-heading-row"><div><h2>Medical History</h2><p>Keep prescriptions, test reports and other health documents together.</p></div><button type="button" class="btn primary history-add-toggle" id="history-add-toggle" aria-expanded="false">+ Add document</button></div>
      <form class="history-upload-form" id="history-upload-form" novalidate hidden>
        <div class="history-file-row">
          <label class="history-file-picker" for="history-file">${iconSvg("upload",17)} Choose file</label>
          <input class="history-file-input" id="history-file" type="file" aria-label="Choose a medical document">
          <span class="history-file-name" id="history-file-name">No file selected</span>
        </div>
        <div class="field"><label for="history-date">Document date</label><input id="history-date" type="date" required value="${today}"></div>
        <button class="btn primary" type="submit">Add document</button>
      </form>
    </section>
    <section class="history-list-card">
      <div class="sec-head"><h3>Documents</h3><span class="doctor-count">${records.length} ${records.length === 1 ? "file" : "files"}</span></div>
      <div class="history-records" id="history-records">
        ${records.length ? records.map(item => `<article class="history-record">
          <div class="history-file-icon" aria-hidden="true">${iconSvg(item.file.type.startsWith("image/") ? "image" : "file-text",22)}</div>
          <div class="history-record-info"><strong>${esc(item.file.name)}</strong><small>${formatHistoryDate(item.date)} · ${formatFileSize(item.file.size)}</small></div>
          <div class="history-record-actions"><a href="${item.url}" target="_blank" rel="noopener">Open</a><button type="button" class="icon-delete" data-history-remove="${item.id}" aria-label="Delete ${esc(item.file.name)}" title="Delete">${iconSvg("trash",18)}</button></div>
        </article>`).join("") : `<div class="history-empty">No documents yet.</div>`}
      </div>
    </section>
  </div>`;

  const form = $("history-upload-form");
  const addToggle = $("history-add-toggle");
  addToggle.addEventListener("click", () => {
    const opening = form.hidden;
    form.hidden = !opening;
    addToggle.setAttribute("aria-expanded", String(opening));
    addToggle.innerHTML = opening ? `× Close` : `+ Add document`;
  });
  const fileInput = $("history-file");
  fileInput.addEventListener("change", () => {
    $("history-file-name").textContent = fileInput.files[0] ? fileInput.files[0].name : "No file selected";
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const file = fileInput.files[0];
    const date = $("history-date").value;
    if(!file){ toast("Please choose a file first."); fileInput.focus(); return; }
    if(!date){ toast("Please select the document date."); $("history-date").focus(); return; }
    subject.medicalFiles.push({ id:`file-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, file, date, url:URL.createObjectURL(file) });
    renderMedicalHistory();
    toast("Document added.");
  });
  root.querySelectorAll("[data-history-remove]").forEach(button => button.addEventListener("click", () => {
    const index = subject.medicalFiles.findIndex(item => item.id === button.dataset.historyRemove);
    if(index < 0 || !window.confirm("Delete this document? This cannot be undone.")) return;
    URL.revokeObjectURL(subject.medicalFiles[index].url);
    subject.medicalFiles.splice(index, 1);
    renderMedicalHistory();
    toast("Document deleted.");
  }));
}

/* ================= Profile settings ================= */
let profilePhotoURL = "";
function renderProfile(){
  const root=$("view-profile"), u=state.user;
  if(!root || !u) return;
  const person=u.role==="caregiver"?u.patient:u;
  const editing=root.dataset.editing==="true";
  const infoRow=(label,value)=>`<div class="profile-info-row"><span>${label}</span><strong>${esc(value||"Not provided")}</strong></div>`;
  root.innerHTML=`<div class="profile-page">
    <section class="profile-card profile-main-card">
      <div class="profile-page-head"><div><h2>Profile</h2><p>Personal information and account details.</p></div><button type="button" class="btn primary profile-edit-toggle" id="profile-edit-toggle" aria-label="${editing?"Cancel editing":"Edit profile"}">${editing?`${iconSvg("x",16)}<span> Cancel</span>`:`${iconSvg("pencil",16)}<span> Edit</span>`}</button></div>
      ${editing?`<form id="profile-form" novalidate>
        <div class="photo-row"><img id="profile-photo-preview" class="avatar big" alt="Profile photo" src="${u.photo||DEFAULT_AVATAR}"><label class="btn soft small" for="profile-photo">Change photo</label><input id="profile-photo" type="file" accept="image/*" hidden></div>
        <div class="field"><label for="profile-name">${u.role==="caregiver"?"Caregiver name":"Full name"}</label><input id="profile-name" value="${esc(u.name)}" required maxlength="80"></div>
        <div class="field"><label for="profile-phone">Phone number</label><input id="profile-phone" type="tel" inputmode="numeric" value="${esc(u.phone)}" required></div>
        <div class="profile-subheading">${u.role==="caregiver"?"Patient information":"Personal details"}</div>
        <div class="grid2"><div class="field"><label for="profile-dob">Date of birth</label><input id="profile-dob" type="date" value="${esc(person.dob||"")}"></div><div class="field"><label for="profile-gender">Gender</label><select id="profile-gender"><option value="">Select…</option>${["Male","Female","Other"].map(v=>`<option ${person.gender===v?"selected":""}>${v}</option>`).join("")}</select></div></div>
        <div class="grid2"><div class="field"><label for="profile-blood">Blood group</label><select id="profile-blood"><option value="">Select…</option>${["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(v=>`<option ${person.blood===v?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label for="profile-district">District</label><input id="profile-district" list="profile-districts" value="${esc(person.district||"")}"><datalist id="profile-districts">${DISTRICTS.map(d=>`<option value="${d}">`).join("")}</datalist></div></div>
        <div class="field"><label for="profile-address">Address</label><textarea id="profile-address" rows="2">${esc(person.address||"")}</textarea></div>
        <button class="btn primary" type="submit">Save changes</button>
      </form>`:`<div class="photo-row profile-view-photo"><img class="avatar big" alt="Profile photo" src="${u.photo||DEFAULT_AVATAR}"></div>
        <div class="profile-subheading">${u.role==="caregiver"?"Caregiver information":"Personal information"}</div>
        ${infoRow("Full name",u.name)}${infoRow("Phone number",u.phone)}
        ${u.role==="caregiver"?`<div class="profile-subheading">Patient information</div>${infoRow("Patient name",person.name)}`:""}
        ${infoRow("Date of birth",person.dob?new Date(person.dob+"T00:00:00").toLocaleDateString("en-GB"):"")}${infoRow("Gender",person.gender)}${infoRow("Blood group",person.blood)}${infoRow("District",person.district)}${infoRow("Address",person.address)}
      `}
    </section>
    ${editing?`<section class="profile-card"><h3>Change password</h3><form id="profile-password-form" novalidate>
      <div class="field"><label for="current-password">Current password</label><div class="pw"><input id="current-password" type="password" autocomplete="current-password"><button type="button" class="eye" data-eye="current-password">Show</button></div></div>
      <div class="field"><label for="profile-new-password">New password</label><div class="pw"><input id="profile-new-password" type="password" autocomplete="new-password"><button type="button" class="eye" data-eye="profile-new-password">Show</button></div></div>
      <div class="field"><label for="profile-confirm-password">Confirm new password</label><div class="pw"><input id="profile-confirm-password" type="password" autocomplete="new-password"><button type="button" class="eye" data-eye="profile-confirm-password">Show</button></div></div>
      <button class="btn primary" type="submit">Update password</button>
    </form></section>`:""}
    ${!editing?'<button type="button" class="btn soft profile-signout" id="profile-signout">Sign out</button>':""}
  </div>`;
  $("profile-edit-toggle").addEventListener("click",()=>{root.dataset.editing=editing?"false":"true";renderProfile();});
  if(editing){document.querySelectorAll("#profile-password-form [data-eye]").forEach(button=>button.addEventListener("click",()=>{const input=$(button.dataset.eye),hidden=input.type==="password";input.type=hidden?"text":"password";button.textContent=hidden?"Hide":"Show";}));}
  if(!editing){$("profile-signout")?.addEventListener("click",()=>{state.user=null;show("role");});return;}
  $("profile-photo").addEventListener("change",e=>{
    const file=e.target.files[0];if(!file)return;
    if(profilePhotoURL)URL.revokeObjectURL(profilePhotoURL);
    profilePhotoURL=URL.createObjectURL(file);$("profile-photo-preview").src=profilePhotoURL;
  });
  $("profile-form").addEventListener("submit",e=>{
    e.preventDefault();
    const name=$("profile-name").value.trim(),phone=$("profile-phone").value.trim(),district=$("profile-district").value.trim();
    if(!name||!PHONE_RE.test(phone)){toast("Enter a name and a valid 11-digit phone number.");return;}
    if(users.some(other=>other!==u&&other.phone===phone)){toast("That phone number is already used by another account.");return;}
    if(district&&!DISTRICTS.some(d=>d.toLowerCase()===district.toLowerCase())){toast("Choose a valid district from the list.");return;}
    u.name=name;u.phone=phone;person.dob=$("profile-dob").value;person.gender=$("profile-gender").value;person.blood=$("profile-blood").value;
    person.district=DISTRICTS.find(d=>d.toLowerCase()===district.toLowerCase())||"";person.address=$("profile-address").value.trim();
    if(profilePhotoURL){if(u.photo&&u.photo.startsWith("blob:"))URL.revokeObjectURL(u.photo);u.photo=profilePhotoURL;profilePhotoURL="";}
    $("dr-avatar").src=u.photo||DEFAULT_AVATAR;$("dr-name").textContent=u.name;root.dataset.editing="false";toast("Profile updated.");renderApp();goView("profile");
  });
  $("profile-password-form").addEventListener("submit",e=>{
    e.preventDefault();
    const current=$("current-password").value,next=$("profile-new-password").value,confirm=$("profile-confirm-password").value;
    if(current!==u.password){toast("Your current password is incorrect.");$("current-password").focus();return;}
    if(!PASS_RE.test(next)){toast("Use at least 8 characters, including upper- and lowercase letters and a number.");$("profile-new-password").focus();return;}
    if(next!==confirm){toast("New passwords do not match.");$("profile-confirm-password").focus();return;}
    if(next===current){toast("Choose a password different from your current one.");return;}
    u.password=next;e.target.reset();toast("Password updated successfully.");
  });
}

/* ================= Medicine Tracker (Stage 5) ================= */
// Medicines and dose logs live in memory only and reset when the page is refreshed.
let editingMedicineId = null;
let medicineRenderedDate = null;
const localDate = (date = new Date()) => {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0,10);
};
const medicineOwner = () => medicalSubject();
function ensureMedicines(owner){
  if(!owner) return [];
  if(!Array.isArray(owner.medicines)) {
    const legacy = state.user && Array.isArray(state.user.doses) ? state.user.doses : [];
    owner.medicines = legacy.map((d,i) => ({
      id:`med-demo-${i}-${owner.name.replace(/\W/g,'').toLowerCase()}`,
      name:d.name, dosage:d.dosage, frequency:1, times:[d.time], meal:d.meal || "No specific instruction",
      startDate:localDate(), duration:30, logs:{}
    }));
  }
  return owner.medicines;
}
function medicineIsActive(med, date){
  if(date < med.startDate) return false;
  if(med.duration && date > addDays(med.startDate, Number(med.duration)-1)) return false;
  return true;
}
function addDays(dateString, days){
  const d = new Date(dateString + "T12:00:00"); d.setDate(d.getDate()+days);
  return localDate(d);
}
function getDoseStatus(med, date, time, now=new Date()){
  if(med.logs?.[date]?.[time] === "taken") return "taken";
  const scheduled = new Date(`${date}T${time}:00`);
  const graceEnds = new Date(scheduled.getTime() + 60*60*1000);
  if(now >= graceEnds) return "missed";
  if(now >= scheduled) return "due";
  return "upcoming";
}
function getTodaysMedicineDoses(owner){
  const today=localDate(), now=new Date(), meds=ensureMedicines(owner), items=[];
  meds.forEach(med=>{
    if(!medicineIsActive(med,today)) return;
    (med.times||[]).forEach(time=>items.push({med,time,status:getDoseStatus(med,today,time,now)}));
  });
  return items.sort((a,b)=>a.time.localeCompare(b.time));
}
function medicineDateLabel(date){
  return new Date(date+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
}
function renderMedicineTracker(){
  const root=$("view-medicines"), owner=medicineOwner();
  if(!root || !owner) return;
  const meds=ensureMedicines(owner), today=localDate();
  medicineRenderedDate=today;
  const sorted=[...meds].sort((a,b)=>a.name.localeCompare(b.name));
  const activeToday=sorted.filter(m=>medicineIsActive(m,today));
  const allToday=activeToday.flatMap(m=>(m.times||[]).map(time=>({med:m,time,status:getDoseStatus(m,today,time)}))).sort((a,b)=>a.time.localeCompare(b.time));
  root.innerHTML=`<div class="medicine-page">
    <section class="medicine-form-card">
      <div class="section-heading-row medicine-heading-row"><div><h2>Medicine Tracker</h2><p>Manage medicine schedules and daily doses.</p></div></div>
      <div class="medicine-heading-action">${editingMedicineId ? '<button type="button" class="link" id="medicine-cancel-edit">Cancel</button>' : '<button type="button" class="btn primary medicine-add-toggle" id="medicine-add-toggle" aria-expanded="false">+ Add medicine</button>'}</div>
      <form id="medicine-form" class="medicine-form" novalidate ${editingMedicineId ? "" : "hidden"}>
        <div class="field"><label for="med-name">Medicine name</label><input id="med-name" required maxlength="80" placeholder="e.g. Metformin"></div>
        <div class="field"><label for="med-dosage">Dosage</label><input id="med-dosage" required maxlength="40" placeholder="e.g. 500 mg"></div>
        <div class="medicine-grid">
          <div class="field"><label for="med-frequency">Doses per day</label><select id="med-frequency"><option value="1">Once daily</option><option value="2">Twice daily</option><option value="3">Three times daily</option><option value="4">Four times daily</option></select></div>
          <div class="field"><label for="med-meal">Meal instruction</label><select id="med-meal"><option>As directed</option><option>Before meal</option><option>With meal</option><option>After meal</option><option>No specific instruction</option></select></div>
        </div>
        <div class="field"><label>Daily dose times</label><div class="medicine-time-grid" id="medicine-time-grid"></div><small class="medicine-hint">Choose the time for each scheduled dose.</small></div>
        <div class="medicine-grid">
          <div class="field"><label for="med-start">Start date</label><input id="med-start" type="date" required value="${today}"></div>
          <div class="field"><label for="med-duration">Duration (days)</label><input id="med-duration" type="number" min="1" max="3650" required value="30"></div>
        </div>
        <button class="btn primary" type="submit">${editingMedicineId ? "Save changes" : "Add medicine"}</button>
      </form>
    </section>
    <section class="medicine-today-card">
      <div class="sec-head"><div><h3>Today's doses</h3><p class="medicine-subtitle">${medicineDateLabel(today)}</p></div><span class="medicine-count">${allToday.length} ${allToday.length===1?"dose":"doses"}</span></div>
      <div class="medicine-dose-list">${allToday.length ? allToday.map(({med,time,status})=>`<article class="medicine-dose ${status==='taken'?'is-taken':status==='missed'?'is-missed':''}" data-med-id="${esc(med.id)}" data-dose-time="${time}">
        <div class="medicine-dose-time">${fmtTime(time)}</div><div class="medicine-dose-info"><strong>${esc(med.name)} · ${esc(med.dosage)}</strong><small>${esc(med.meal)}</small></div>
        <div class="medicine-dose-actions"><span class="dose-status ${status}">${status==='taken'?'Taken':status==='missed'?'Overdue · not checked':status==='due'?'Due now':'Upcoming'}</span></div>
      </article>`).join("") : '<div class="medicine-empty">No scheduled doses for today. Add a medicine or check its start date and duration.</div>'}</div>
    </section>
    <section class="medicine-list-card"><div class="sec-head"><h3>My medicines</h3><span class="medicine-count">${meds.length} ${meds.length===1?"medicine":"medicines"}</span></div>
      <div class="medicine-list">${sorted.length ? sorted.map(med=>`<article class="medicine-item">
        <div class="medicine-item-main"><div class="medicine-pill">${iconSvg("pill",22)}</div><div class="medicine-item-info"><strong>${esc(med.name)}</strong><span>${esc(med.dosage)} · ${med.frequency} ${Number(med.frequency)===1?"dose":"doses"} daily</span><small>${(med.times||[]).map(fmtTime).join(" · ")} · ${esc(med.meal)}</small><small>${medicineDateLabel(med.startDate)} – ${medicineDateLabel(addDays(med.startDate,Number(med.duration)-1))} (${med.duration} days)</small></div></div>
        <div class="medicine-item-actions"><button type="button" data-medicine-edit="${esc(med.id)}">${iconSvg("pencil",16)} Edit</button><button type="button" class="delete icon-delete" data-medicine-delete="${esc(med.id)}" aria-label="Delete ${esc(med.name)}" title="Delete">${iconSvg("trash",18)}</button></div>
      </article>`).join("") : '<div class="medicine-empty">No medicines added yet. Use the form above to add the first one.</div>'}</div>
    </section>
  </div>`;
  const frequency=$("med-frequency");
  const addMedicineToggle=$("medicine-add-toggle");
  addMedicineToggle?.addEventListener("click",()=>{
    const form=$("medicine-form"), opening=form.hidden;
    form.hidden=!opening;
    addMedicineToggle.setAttribute("aria-expanded",String(opening));
    addMedicineToggle.innerHTML=opening?`× Close`:`+ Add medicine`;
  });
  function drawTimes(values){
    const count=Number(frequency.value), defaults=["08:00","13:00","18:00","21:00"];
    $("medicine-time-grid").innerHTML=Array.from({length:count},(_,i)=>`<div class="field"><label for="med-time-${i}">Dose ${i+1}</label><input type="time" id="med-time-${i}" required value="${values?.[i] || defaults[i]}"></div>`).join("");
  }
  drawTimes();
  frequency.addEventListener("change",()=>drawTimes());
  if(editingMedicineId){
    const med=meds.find(m=>m.id===editingMedicineId);
    if(med){
      $("med-name").value=med.name; $("med-dosage").value=med.dosage; frequency.value=String(med.frequency);
      $("med-meal").value=med.meal; $("med-start").value=med.startDate; $("med-duration").value=med.duration;
      drawTimes(med.times);
    }
  }
  $("medicine-form").addEventListener("submit",e=>{
    e.preventDefault();
    const name=$("med-name").value.trim(), dosage=$("med-dosage").value.trim(), count=Number(frequency.value);
    const times=Array.from({length:count},(_,i)=>$("med-time-"+i).value);
    if(!name||!dosage||!$("med-start").value||!$("med-duration").value||times.some(t=>!t)){toast("Please complete all medicine details.");return;}
    if(new Set(times).size!==times.length){toast("Please choose a different time for each daily dose.");return;}
    const duration=Number($("med-duration").value);
    if(!Number.isInteger(duration)||duration<1||duration>3650){toast("Duration must be between 1 and 3650 days.");return;}
    const payload={name,dosage,frequency:count,times:times.sort(),meal:$("med-meal").value,startDate:$("med-start").value,duration};
    if(editingMedicineId){const target=meds.find(m=>m.id===editingMedicineId);if(target)Object.assign(target,payload);editingMedicineId=null;toast("Medicine updated.");}
    else{meds.push({id:`med-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,...payload,logs:{}});toast("Medicine added.");}
    renderMedicineTracker(); renderApp();
  });
  $("medicine-cancel-edit")?.addEventListener("click",()=>{editingMedicineId=null;renderMedicineTracker();});
  root.querySelectorAll("[data-medicine-edit]").forEach(btn=>btn.addEventListener("click",()=>{editingMedicineId=btn.dataset.medicineEdit;renderMedicineTracker();window.scrollTo(0,0);}));
  root.querySelectorAll("[data-medicine-delete]").forEach(btn=>btn.addEventListener("click",()=>{
    const index=meds.findIndex(m=>m.id===btn.dataset.medicineDelete);if(index<0)return;
    if(!window.confirm("Delete this medicine? This cannot be undone.")) return;
    meds.splice(index,1);if(editingMedicineId===btn.dataset.medicineDelete)editingMedicineId=null;
    renderMedicineTracker();renderApp();toast("Medicine removed.");
  }));
}

// Re-evaluate dose deadlines while the tab remains open. A dose becomes missed
// automatically once 60 minutes have passed without a home-screen checkmark.
function refreshMedicineDoseStatuses(){
  const owner=medicineOwner();
  if(!owner) return;
  if(medicineRenderedDate!==localDate()){ renderMedicineTracker(); return; }
  const meds=ensureMedicines(owner), today=localDate();
  document.querySelectorAll("#view-medicines .medicine-dose[data-med-id]").forEach(card=>{
    const med=meds.find(item=>item.id===card.dataset.medId);
    if(!med) return;
    const status=getDoseStatus(med,today,card.dataset.doseTime);
    card.classList.toggle("is-taken",status==="taken");
    card.classList.toggle("is-missed",status==="missed");
    const badge=card.querySelector(".dose-status");
    if(badge){
      badge.className=`dose-status ${status}`;
      badge.textContent=status==="taken"?"Taken":status==="missed"?"Overdue · not checked":status==="due"?"Due now":"Upcoming";
    }
  });
}
let medicineClockDate=localDate(), medicineLastRefresh=Date.now();
setInterval(()=>{
  if(!state.user || document.hidden) return;
  const today=localDate(), active=document.querySelector(".view.active")?.id;
  if(today!==medicineClockDate){
    medicineClockDate=today; medicineLastRefresh=Date.now();
    if(active==="view-home") renderApp();
    else if(active==="view-medicines") renderMedicineTracker();
    return;
  }
  if(Date.now()-medicineLastRefresh<30000) return;
  medicineLastRefresh=Date.now();
  if(active==="view-home") renderApp();
  else if(active==="view-medicines") refreshMedicineDoseStatuses();
},5000);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden || !state.user) return;
  const today=localDate(), active=document.querySelector(".view.active")?.id;
  if(today!==medicineClockDate){medicineClockDate=today;if(active==="view-home")renderApp();else if(active==="view-medicines")renderMedicineTracker();return;}
  if(active==="view-home") renderApp();
  else if(active==="view-medicines") refreshMedicineDoseStatuses();
});

/* ================= Find a Doctor (Stage 3) ================= */
// All doctor and chamber information below is fictional sample data for the frontend demo.
const DOCTORS = [
  { id:"d1", name:"Dr. Nusrat Jahan", specialty:"Cardiology", qualifications:"MBBS, MD (Cardiology)", designation:"Consultant Cardiologist", icon:"user", chambers:[
    { name:"Lakeview Care Hospital", address:"House 18, Road 7, Dhanmondi, Dhaka", days:"Saturday, Monday & Wednesday", hours:"5:00 PM – 8:00 PM", fee:"৳1,000" },
    { name:"Uttara Heart & Medical Centre", address:"Sector 7, Uttara, Dhaka", days:"Sunday & Tuesday", hours:"6:00 PM – 9:00 PM", fee:"৳1,200" }
  ]},
  { id:"d2", name:"Dr. Tanvir Ahmed", specialty:"Medicine", qualifications:"MBBS, FCPS (Medicine)", designation:"Associate Professor, Internal Medicine", icon:"user", chambers:[
    { name:"Green Crescent Clinic", address:"Road 4, Banani, Dhaka", days:"Saturday – Thursday", hours:"10:00 AM – 1:00 PM", fee:"৳800" }
  ]},
  { id:"d3", name:"Dr. Farzana Karim", specialty:"Paediatrics", qualifications:"MBBS, DCH, FCPS (Paediatrics)", designation:"Consultant Paediatrician", icon:"user", chambers:[
    { name:"Shishu Care Hospital", address:"O.R. Nizam Road, Chattogram", days:"Saturday, Monday & Wednesday", hours:"4:00 PM – 7:00 PM", fee:"৳700" }
  ]},
  { id:"d4", name:"Dr. Mahmudul Hasan", specialty:"Orthopaedics", qualifications:"MBBS, MS (Orthopaedics)", designation:"Consultant Orthopaedic Surgeon", icon:"user", chambers:[
    { name:"Riverside Medical Centre", address:"Zindabazar, Sylhet", days:"Sunday, Tuesday & Thursday", hours:"3:00 PM – 6:00 PM", fee:"৳900" },
    { name:"City Diagnostic Complex", address:"Ambarkhana, Sylhet", days:"Monday & Wednesday", hours:"7:00 PM – 9:00 PM", fee:"৳1,000" }
  ]},
  { id:"d5", name:"Dr. Samira Sultana", specialty:"Gynaecology", qualifications:"MBBS, FCPS (Gynae & Obs)", designation:"Senior Consultant, Gynaecology", icon:"user", chambers:[
    { name:"Rajshahi Women’s Medical Centre", address:"Laxmipur, Rajshahi", days:"Saturday – Wednesday", hours:"4:00 PM – 8:00 PM", fee:"৳900" }
  ]},
  { id:"d6", name:"Dr. Rezaul Karim", specialty:"Dermatology", qualifications:"MBBS, DDV, FCPS (Dermatology)", designation:"Consultant Dermatologist", icon:"user", chambers:[
    { name:"Metro Skin & Laser Centre", address:"GEC Circle, Chattogram", days:"Saturday, Monday & Thursday", hours:"6:00 PM – 9:00 PM", fee:"৳850" }
  ]}
];
let doctorFiltersReady = false;
let expandedDoctorId = null;

function getVisitingDaySet(days){
  const names=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const short=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const normalized=days.toLowerCase();
  const set=new Set();
  const range=normalized.match(/(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s*[–-]\s*(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/);
  if(range){let i=names.findIndex(n=>n.toLowerCase()===range[1]);const end=names.findIndex(n=>n.toLowerCase()===range[2]);while(true){set.add(short[i]);if(i===end)break;i=(i+1)%7;}}
  else names.forEach((name,i)=>{if(normalized.includes(name.toLowerCase()))set.add(short[i]);});
  return set;
}
function renderDoctors(){
  const root = $("view-doctors");
  if(!root) return;
  if(!doctorFiltersReady){
    const specialties = [...new Set(DOCTORS.map(d => d.specialty))].sort();
    root.innerHTML = `<div class="doctors-page">
      <div class="doctors-intro"><h2>Find a Doctor</h2></div>
      <div class="doctor-filters">
        <input id="doctor-search" type="search" placeholder="Search doctor or specialty…" aria-label="Search doctors">
        <select id="doctor-specialty" aria-label="Filter by specialty"><option value="">All specialties</option>${specialties.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}</select>
        <select id="doctor-district" aria-label="Filter by district"><option value="">All districts</option>${["Dhaka","Chattogram","Sylhet","Rajshahi"].map(d => `<option>${d}</option>`).join("")}</select>
      </div>
      <div class="doctor-results-head"><h3>Available doctors</h3><span class="doctor-count" id="doctor-count"></span></div>
      <div class="doctor-list" id="doctor-list"></div>
    </div>`;
    $("doctor-search").addEventListener("input", updateDoctorResults);
    $("doctor-specialty").addEventListener("change", updateDoctorResults);
    $("doctor-district").addEventListener("change", updateDoctorResults);
    doctorFiltersReady = true;
  }
  updateDoctorResults();
}

function updateDoctorResults(){
  if(!$("doctor-list")) return;
  const query = $("doctor-search").value.trim().toLowerCase();
  const specialty = $("doctor-specialty").value;
  const district = $("doctor-district").value;
  const matches = DOCTORS.filter(d => {
    const text = `${d.name} ${d.specialty} ${d.qualifications} ${d.designation} ${d.chambers.map(c => `${c.name} ${c.address}`).join(" ")}`.toLowerCase();
    const districtMatch = !district || d.chambers.some(c => c.address.toLowerCase().includes(district.toLowerCase()));
    return (!query || text.includes(query)) && (!specialty || d.specialty === specialty) && districtMatch;
  });
  $("doctor-count").textContent = `${matches.length} ${matches.length === 1 ? "doctor" : "doctors"}`;
  $("doctor-list").innerHTML = matches.length ? matches.map(d => `
    <article class="doctor-card">
      <div class="doctor-card-top">
        <div class="doctor-avatar" aria-hidden="true">${iconSvg("user",27)}</div>
        <div class="doctor-identity">
          <h3>${esc(d.name)}</h3>
          <div class="doctor-specialty">${esc(d.specialty)}</div>
          <div class="doctor-designation">${esc(d.designation)}</div>
          <div class="doctor-credentials">${esc(d.qualifications)}</div>
        </div>
      </div>
      <button class="doctor-expand" type="button" data-doctor-toggle="${d.id}" aria-expanded="${expandedDoctorId === d.id}">${expandedDoctorId === d.id ? "Hide details" : "View details"}</button>
      ${expandedDoctorId === d.id ? `<div class="doctor-details"><h4>Chamber details</h4>${d.chambers.map(c => `<section class="chamber-box">
        <h4>${esc(c.name)}</h4><p class="chamber-address">${esc(c.address)}</p>
        <div class="visiting-days" aria-label="Visiting days">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day=>`<span class="visiting-day ${getVisitingDaySet(c.days).has(day)?"available":""}">${day}</span>`).join("")}</div>
        <div class="chamber-meta"><div class="visiting-hours"><strong>Visiting hours</strong><span>${esc(c.hours)}</span></div><div><strong>Consultation fee</strong><span>${esc(c.fee)}</span></div></div>
        <button class="call-book" type="button" disabled>${iconSvg("phone",16)} Call to book</button>
      </section>`).join("")}</div>` : ""}
    </article>`).join("") : `<div class="doctor-empty"><strong>No doctors found</strong>Try a different name, specialty or district.</div>`;
}

document.addEventListener("click", e => {
  const toggle = e.target.closest("[data-doctor-toggle]");
  if(!toggle) return;
  const id = toggle.dataset.doctorToggle;
  expandedDoctorId = expandedDoctorId === id ? null : id;
  updateDoctorResults();
});

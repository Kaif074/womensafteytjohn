import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, onValue, update, query, limitToLast }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ---------- Firebase ----------
const firebaseConfig = {
  apiKey: "AIzaSyDJzNtHuS-eUXdtkSDwiMwMLCjxC_Iv7e4",
  authDomain: "women-safty-21975.firebaseapp.com",
  databaseURL: "https://women-safty-21975-default-rtdb.firebaseio.com",
  projectId: "women-safty-21975",
  storageBucket: "women-safty-21975.firebasestorage.app",
  messagingSenderId: "218678385167",
  appId: "1:218678385167:web:704c8cae94d85b8875a17a"
};
const DEFAULT_COUNTRY_CODE = "91";          // used when a number has only 10 digits

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getDatabase(app);
const LATEST = ref(db, "women_safety/latest");

const $ = (id) => document.getElementById(id);
const SERVICES = ["police", "ambulance", "fire", "contacts"];

// ---------- State ----------
let contacts = [];
try { contacts = JSON.parse(localStorage.getItem("ws_contacts") || "[]"); } catch (e) { contacts = []; }
let myPos = null, firstFix = true;
let lastPressId = null, sosActive = false, sosTime = "";
let alarmCtx = null, alarmTimer = null, timers = [];
let meMarker = null, accCircle = null, sosMarker = null;

// ---------- Toast ----------
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 4000);
}

// ---------- Map ----------
const map = L.map("map").setView([20.5937, 78.9629], 5);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, attribution: "&copy; OpenStreetMap"
}).addTo(map);
const icon = (c) => L.divIcon({
  className: "",
  html: `<div style="width:18px;height:18px;border-radius:50%;background:${c};border:3px solid #fff;box-shadow:0 0 6px rgba(0,0,0,.5)"></div>`,
  iconSize: [18, 18], iconAnchor: [9, 9]
});

function mapsUrl() { return myPos ? `https://www.google.com/maps?q=${myPos.lat},${myPos.lng}` : ""; }

function onPosition(p) {
  myPos = { lat: p.coords.latitude, lng: p.coords.longitude };
  $("lat").textContent = myPos.lat.toFixed(6);
  $("lng").textContent = myPos.lng.toFixed(6);
  $("accBadge").textContent = `GPS ±${Math.round(p.coords.accuracy)} m`;
  $("accBadge").className = "badge green";
  $("mapsLink").href = mapsUrl();
  $("mapsLink").classList.remove("disabled");

  if (!meMarker) meMarker = L.marker(myPos, { icon: icon("#2563eb") }).addTo(map).bindPopup("You are here");
  else meMarker.setLatLng(myPos);
  if (!accCircle) accCircle = L.circle(myPos, { radius: p.coords.accuracy, color: "#2563eb", weight: 1 }).addTo(map);
  else accCircle.setLatLng(myPos).setRadius(p.coords.accuracy);

  if (firstFix) { map.setView(myPos, 17); firstFix = false; }
  if (sosActive) placeSosMarker();
}

function placeSosMarker() {
  if (!myPos) return;
  if (!sosMarker) sosMarker = L.marker(myPos, { icon: icon("#dc2626") }).addTo(map);
  else sosMarker.setLatLng(myPos);
  sosMarker.bindPopup(`🚨 SOS location<br>${sosTime}`);
}

// ---------- Alarm ----------
function startAlarm() {
  if (!alarmCtx) return;
  stopAlarm();
  let hi = true;
  const beep = () => {
    const o = alarmCtx.createOscillator(), g = alarmCtx.createGain();
    o.type = "sawtooth"; o.frequency.value = hi ? 960 : 700; hi = !hi; g.gain.value = 0.18;
    o.connect(g); g.connect(alarmCtx.destination);
    o.start(); o.stop(alarmCtx.currentTime + 0.35);
    if (navigator.vibrate) navigator.vibrate(300);
  };
  beep(); alarmTimer = setInterval(beep, 450);
}
function stopAlarm() { clearInterval(alarmTimer); alarmTimer = null; }

// ---------- WhatsApp ----------
function buildMessage() {
  const loc = myPos ? `📍 My live location: ${mapsUrl()}` : "📍 Location unavailable – please call me immediately.";
  return `🚨 *SOS EMERGENCY* 🚨\nI am in danger and need help urgently!\n${loc}\n🕒 ${sosTime || new Date().toLocaleTimeString()}\n— Sent by SafeGuard Women Safety System`;
}
function normalizeNumber(n) {
  let d = String(n).replace(/\D/g, "");
  if (d.length === 10) d = DEFAULT_COUNTRY_CODE + d;
  return d;
}
function waUrl(number) { return `https://wa.me/${normalizeNumber(number)}?text=${encodeURIComponent(buildMessage())}`; }

function sendWhatsApp(i) {
  const c = contacts[i]; if (!c) return;
  const w = window.open(waUrl(c.number), "_blank");
  if (!w) toast("Pop-up blocked – allow pop-ups for this site, then tap again.");
}
function sendAllWhatsApp() {
  if (!contacts.length) return toast("Add at least one emergency contact first.");
  let blocked = false;
  contacts.forEach((c, i) => setTimeout(() => {
    const w = window.open(waUrl(c.number), "_blank");
    if (!w) blocked = true;
    if (i === contacts.length - 1 && blocked) toast("Some chats were blocked by the browser – tap each WhatsApp button instead.");
  }, i * 700));
}

// ---------- Contacts ----------
function saveContacts() { try { localStorage.setItem("ws_contacts", JSON.stringify(contacts)); } catch (e) {} }
function esc(s) { return s.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }

function renderContacts() {
  $("contactCount").textContent = `${contacts.length} saved`;
  $("contactList").innerHTML = contacts.length
    ? contacts.map((c, i) => `
      <li>
        <div class="c-info"><b>${esc(c.name)}</b><small>+${normalizeNumber(c.number)}</small></div>
        <div class="c-actions">
          <button class="wa" data-wa="${i}">💬 WhatsApp</button>
          <button class="del" data-del="${i}" title="Remove">✕</button>
        </div>
      </li>`).join("")
    : '<li class="empty">No contacts added yet</li>';
}

$("contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("cName").value.trim(), number = $("cNumber").value.trim();
  if (normalizeNumber(number).length < 11) return toast("Enter a valid number (with country code if not Indian).");
  contacts.push({ name, number });
  saveContacts(); renderContacts();
  e.target.reset(); toast(`${name} added as emergency contact.`);
});
$("contactList").addEventListener("click", (e) => {
  const wa = e.target.closest("[data-wa]"), del = e.target.closest("[data-del]");
  if (wa) sendWhatsApp(Number(wa.dataset.wa));
  if (del) { contacts.splice(Number(del.dataset.del), 1); saveContacts(); renderContacts(); }
});
$("sendAllBtn").addEventListener("click", sendAllWhatsApp);

// ---------- SOS dispatch UI ----------
function setService(name, state) {
  const labels = { standby: "Standby", sending: "Sending…", sent: "SOS signal sent ✓" };
  $(`t-${name}`).className = `tile ${state === "standby" ? "" : state}`;
  $(`s-${name}`).textContent = labels[state];
}

function triggerSOS(timeText) {
  sosActive = true; sosTime = timeText;
  $("statusCard").classList.remove("safe");
  $("statusCard").classList.add("alert");
  $("statusIcon").textContent = "🚨";
  $("statusTitle").textContent = "SOS ACTIVATED";
  $("statusText").textContent = "Emergency signal is being sent to police, ambulance, fire brigade and your emergency contacts.";
  $("safeBtn").classList.remove("hidden");
  $("dispatchBadge").textContent = "ACTIVE"; $("dispatchBadge").className = "badge red";
  startAlarm(); placeSosMarker();
  if (myPos) map.setView(myPos, 17);

  // staged dispatch animation
  timers.forEach(clearTimeout); timers = [];
  SERVICES.forEach((s, i) => {
    setService(s, "sending");
    timers.push(setTimeout(() => setService(s, "sent"), 900 + i * 700));
  });

  // try to open WhatsApp chats automatically (browsers may block – buttons are the fallback)
  if (contacts.length) timers.push(setTimeout(sendAllWhatsApp, 600));
  else toast("No emergency contacts saved – add one so they can be alerted.");
}

function clearSOS() {
  sosActive = false; stopAlarm();
  timers.forEach(clearTimeout); timers = [];
  $("statusCard").classList.remove("alert");
  $("statusCard").classList.add("safe");
  $("statusIcon").textContent = "🛡️";
  $("statusTitle").textContent = "You are safe";
  $("statusText").textContent = "Device is online. No SOS has been triggered.";
  $("safeBtn").classList.add("hidden");
  $("dispatchBadge").textContent = "Standby"; $("dispatchBadge").className = "badge";
  SERVICES.forEach((s) => setService(s, "standby"));
}

// ---------- Firebase data ----------
function handleLatest(d) {
  if (!d) return;
  const when = d.pressed_at ? new Date(d.pressed_at).toLocaleString() : "—";
  $("time").textContent = when;
  $("rssi").textContent = d.wifi_rssi != null ? `${d.wifi_rssi} dBm` : "—";

  if (d.pressed === true) {
    const id = String(d.pressed_at);
    if (!sosActive || id !== lastPressId) { lastPressId = id; triggerSOS(when); }
  } else if (sosActive) {
    clearSOS();
    toast(d.status === "CANCELLED" ? "SOS cancelled from the device." : "SOS cleared.");
  }
}

function renderHistory(snap) {
  const items = []; snap.forEach((c) => items.push(c.val())); items.reverse();
  $("history").innerHTML = items.length
    ? items.map((v) => `<li><span>🚨 ${v.pressed_at ? new Date(v.pressed_at).toLocaleString() : "—"}</span><small>${esc(v.device || "")}</small></li>`).join("")
    : '<li class="empty">No history yet</li>';
}

// ---------- Buttons ----------
$("startBtn").addEventListener("click", () => {
  alarmCtx = alarmCtx || new (window.AudioContext || window.webkitAudioContext)();
  alarmCtx.resume();
  if (!navigator.geolocation) return toast("Geolocation is not supported on this device.");
  navigator.geolocation.watchPosition(onPosition,
    (e) => toast("Location error: " + e.message),
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
  $("startBtn").textContent = "✔ Location & alarm enabled";
  $("startBtn").disabled = true;
});

$("safeBtn").addEventListener("click", () => {
  clearSOS();
  update(LATEST, { pressed: false, status: "CANCELLED" }).catch(() => toast("Could not update Firebase."));
});

document.addEventListener("submit", (e) => {
  if (e.target.id !== "firebaseLoginForm") return;
  e.preventDefault();
  const form = e.target;
  const email = $("firebaseEmail").value.trim();
  const passwordInput = $("firebasePassword");
  const submitButton = form.querySelector('button[type="submit"]');
  const message = $("firebaseLoginMessage");
  submitButton.disabled = true;
  message.textContent = "Connecting…";

  signInWithEmailAndPassword(auth, email, passwordInput.value)
    .then(() => {
      passwordInput.value = "";
      $("firebaseLoginCard").classList.add("hidden");
      $("conn").textContent = "Device link: online";
      $("conn").className = "pill ok";
      onValue(LATEST, (s) => handleLatest(s.val()));
      onValue(query(ref(db, "women_safety/history"), limitToLast(5)), renderHistory);
    })
    .catch((error) => {
      $("conn").textContent = "Sign-in failed";
      $("conn").className = "pill bad";
      message.textContent = "Sign-in failed. Check the email, password, and Firebase Authentication settings.";
      console.error("Firebase sign-in failed:", error);
    })
    .finally(() => {
      submitButton.disabled = false;
    });
});

$("testBtn").addEventListener("click", () => {
  if (!alarmCtx) toast("Tip: tap 'Enable location & alarm sound' first for siren + location.");
  triggerSOS(new Date().toLocaleString() + " (test)");
});

// ---------- Init ----------
renderContacts();
SERVICES.forEach((s) => setService(s, "standby"));
$("conn").textContent = "Sign in to connect";
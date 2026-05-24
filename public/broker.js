"use strict";
const { useState, useRef, useEffect, useCallback, useMemo } = React;
// ── DATA ──────────────────────────────────────────────────────────────────────
const FLEET = []
const CLIENTS_INIT = []
const BOOKINGS_INIT = []
const SM = { available: { label: "Available", color: "#00e5a0", bg: "rgba(0,229,160,.12)" }, rented: { label: "Rented", color: "#f5a623", bg: "rgba(245,166,35,.12)" }, maintenance: { label: "In Repair", color: "#e05c5c", bg: "rgba(224,92,92,.12)" } };
// ── PERSISTENCE LAYER ─────────────────────────────────────────────────────────
const STORE = {
    get: (k, d) => { try {
        const v = localStorage.getItem(k);
        return v ? JSON.parse(v) : d;
    }
    catch (e) {
        return d;
    } },
    set: (k, v) => { try {
        localStorage.setItem(k, JSON.stringify(v));
    }
    catch (e) { } },
};
function usePersisted(key, init) {
    const [s, setS] = useState(() => STORE.get(key, typeof init === 'function' ? init() : init));
    const set = useCallback(fn => setS(prev => {
        const next = typeof fn === 'function' ? fn(prev) : fn;
        STORE.set(key, next);
        try {
            const bc = new BroadcastChannel('fc_sync');
            bc.postMessage({ key, next });
            bc.close();
        }
        catch (ex) { }
        return next;
    }), [key]);
    useEffect(() => {
        try {
            const bc = new BroadcastChannel('fc_sync');
            bc.onmessage = e => { if (e.data && e.data.key === key)
                setS(e.data.next); };
            return () => bc.close();
        }
        catch (ex) { }
    }, [key]);
    return [s, set];
}
const FC = {
    patchCar: (id, patch) => { const cars = STORE.get('fc_cars', []); const next = cars.map(c => c.id === id ? Object.assign(Object.assign({}, c), patch) : c); STORE.set('fc_cars', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_cars', next });
        bc.close();
    }
    catch (ex) { } },
    pushHistory: (entry) => { const h = STORE.get('fc_history', []); const next = [entry, ...h.slice(0, 199)]; STORE.set('fc_history', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_history', next });
        bc.close();
    }
    catch (ex) { } },
    updateHistory: (id, patch) => { const h = STORE.get('fc_history', []); const next = h.map(r => r.id === id ? Object.assign(Object.assign({}, r), patch) : r); STORE.set('fc_history', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_history', next });
        bc.close();
    }
    catch (ex) { } },
    pushJob: (job) => { const j = STORE.get('fc_jobs', []); const next = [...j, job]; STORE.set('fc_jobs', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_jobs', next });
        bc.close();
    }
    catch (ex) { } },
    patchJob: (id, patch) => { const j = STORE.get('fc_jobs', []); const next = j.map(x => x.id === id ? Object.assign(Object.assign({}, x), patch) : x); STORE.set('fc_jobs', next); try {
        const bc = new BroadcastChannel('fc_sync');
        bc.postMessage({ key: 'fc_jobs', next });
        bc.close();
    }
    catch (ex) { } },
};
const CSS = `*{box-sizing:border-box}body{margin:0}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#2a2a3a;border-radius:3px}.card{background:#0f1117;border:1px solid #1e1e2e;border-radius:16px;overflow:hidden}.ch{transition:transform .2s,box-shadow .2s}.ch:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.4)}@keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}.slide{animation:slideUp .3s ease}@keyframes fadeIn{from{opacity:0}to{opacity:1}}.fade{animation:fadeIn .25s ease}`;
const INP = { width: "100%", background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: 9, color: "#fff", padding: "10px 13px", fontSize: 13, outline: "none", boxSizing: "border-box" };
const LBL = { color: "#555", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 5 };
function fmt(dt) { if (!dt)
    return "—"; const d = new Date(dt); return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
function dl(dt) { if (!dt)
    return null; return Math.round((new Date(dt.split("T")[0]) - new Date("2026-05-20")) / 86400000); }
function uc(d) { if (d === null)
    return "#555"; if (d < 0)
    return "#e05c5c"; if (d === 0)
    return "#f5a623"; if (d <= 2)
    return "#ffd166"; return "#00e5a0"; }
function money(n) { return "$" + (+n || 0).toLocaleString(); }
function CarSVG({ color, size }) { const s = size || 72; return (React.createElement("svg", { viewBox: "0 0 80 40", width: s, height: s * .5 },
    React.createElement("rect", { x: "8", y: "18", width: "64", height: "16", rx: "4", fill: color }),
    React.createElement("path", { d: "M18 18L26 8L54 8L62 18", fill: color }),
    React.createElement("rect", { x: "28", y: "10", width: "10", height: "8", rx: "2", fill: "rgba(180,220,255,.5)" }),
    React.createElement("rect", { x: "42", y: "10", width: "10", height: "8", rx: "2", fill: "rgba(180,220,255,.5)" }),
    React.createElement("circle", { cx: "22", cy: "34", r: "5", fill: "#111" }),
    React.createElement("circle", { cx: "22", cy: "34", r: "2.5", fill: "#444" }),
    React.createElement("circle", { cx: "58", cy: "34", r: "5", fill: "#111" }),
    React.createElement("circle", { cx: "58", cy: "34", r: "2.5", fill: "#444" }),
    React.createElement("rect", { x: "8", y: "22", width: "6", height: "4", rx: "1", fill: "rgba(255,240,100,.8)" }),
    React.createElement("rect", { x: "66", y: "22", width: "6", height: "4", rx: "1", fill: "rgba(255,80,80,.6)" }))); }
function Tag({ s }) { const m = SM[s]; return React.createElement("span", { style: { background: m.bg, color: m.color, border: "1px solid " + m.color + "44", borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 600 } }, m.label); }
// ── TINDER CLIENT ONBOARDING ──────────────────────────────────────────────────
const CLIENT_STEPS = [
    { id: "name", q: "What's the client's full name?", icon: "👤", field: "name", type: "text", placeholder: "e.g. Marcus Williams", required: true },
    { id: "phone", q: "Best phone number?", icon: "📞", field: "phone", type: "tel", placeholder: "(305) 000-0000", required: true },
    { id: "email", q: "Email address?", icon: "✉️", field: "email", type: "email", placeholder: "client@email.com", required: true },
    { id: "dob", q: "Date of birth?", icon: "🎂", field: "dob", type: "date", placeholder: "", required: true, note: "Required — must be 25+ to rent" },
    { id: "address", q: "Home address?", icon: "📍", field: "address", type: "text", placeholder: "123 Main St, Miami FL 33131", required: true },
    { id: "license", q: "Driver's license number?", icon: "🪪", field: "license", type: "text", placeholder: "FL-DL-0000000", required: true },
    { id: "coverage", q: "Does the client have full coverage insurance?", icon: "🛡", field: "coverage", type: "select", options: [{ v: "full", l: "✅ Yes — Full Coverage" }, { v: "partial", l: "⚠️ Partial / Liability Only" }, { v: "none", l: "❌ No Insurance" }], required: true },
    { id: "insurer", q: "Insurance provider?", icon: "🏢", field: "insurer", type: "text", placeholder: "e.g. State Farm, Geico…", required: false, note: "Optional but recommended" },
    { id: "policyNo", q: "Policy number?", icon: "📄", field: "policyNo", type: "text", placeholder: "e.g. SF-1234567", required: false, note: "Optional but recommended" },
    { id: "notes", q: "Any notes or flags?", icon: "📝", field: "notes", type: "textarea", placeholder: "Special requests, known issues, referral info…", required: false },
];
function TinderClientFlow({ onSave, onClose, onSendLink }) {
    const [step, setStep] = useState(0);
    const [d, setD] = useState({ name: "", phone: "", email: "", dob: "", address: "", license: "", coverage: "", insurer: "", policyNo: "", notes: "", flag: "" });
    const [dir, setDir] = useState("forward");
    const cur = CLIENT_STEPS[step];
    const val = d[cur.field] || "";
    const ok = !cur.required || val.trim().length > 0;
    function next() { if (!ok)
        return; setDir("forward"); if (step < CLIENT_STEPS.length - 1)
        setStep(s => s + 1);
    else
        finish(); }
    function back() { if (step === 0)
        return; setDir("back"); setStep(s => s - 1); }
    function finish() { onSave(Object.assign(Object.assign({}, d), { id: Date.now() })); }
    function set(v) { setD(p => (Object.assign(Object.assign({}, p), { [cur.field]: v }))); }
    const pct = Math.round((step / (CLIENT_STEPS.length - 1)) * 100);
    const coverageColor = d.coverage === "full" ? "#00e5a0" : d.coverage === "partial" ? "#f5a623" : "#e05c5c";
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 400, backdropFilter: "blur(10px)", padding: 16 } },
        React.createElement("div", { style: { width: 420, maxWidth: "95vw", display: "flex", flexDirection: "column", alignItems: "center" } },
            React.createElement("div", { style: { width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 } },
                React.createElement("button", { onClick: back, disabled: step === 0, style: { background: step === 0 ? "transparent" : "rgba(255,255,255,.08)", border: "1px solid " + (step === 0 ? "transparent" : "#2a2a3a"), borderRadius: 8, color: step === 0 ? "transparent" : "#888", width: 36, height: 36, cursor: step === 0 ? "default" : "pointer", fontSize: 14 } }, "\u2190"),
                React.createElement("div", { style: { textAlign: "center" } },
                    React.createElement("div", { style: { color: "#f5a623", fontSize: 9, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, marginBottom: 3 } },
                        "New Client \u00B7 Step ",
                        step + 1,
                        "/",
                        CLIENT_STEPS.length),
                    React.createElement("div", { style: { width: 200, height: 3, background: "rgba(255,255,255,.08)", borderRadius: 2, overflow: "hidden", margin: "0 auto" } },
                        React.createElement("div", { style: { height: "100%", width: pct + "%", background: "linear-gradient(90deg,#f5a623,#e08c00)", transition: "width .3s" } }))),
                React.createElement("button", { onClick: onClose, style: { background: "rgba(255,255,255,.08)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#888", width: 36, height: 36, cursor: "pointer", fontSize: 13 } }, "\u2715")),
            React.createElement("div", { className: "card slide", key: step, style: { width: "100%", padding: "28px 24px", marginBottom: 16 } },
                React.createElement("div", { style: { textAlign: "center", marginBottom: 22 } },
                    React.createElement("div", { style: { fontSize: 44, marginBottom: 10 } }, cur.icon),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 20, fontWeight: 700, lineHeight: 1.3, marginBottom: cur.note ? 6 : 0 } }, cur.q),
                    cur.note && React.createElement("div", { style: { color: "#555", fontSize: 12, marginTop: 4 } }, cur.note)),
                cur.type === "select" && React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 9 } }, cur.options.map(o => (React.createElement("button", { key: o.v, onClick: () => { set(o.v); }, style: { padding: "13px 16px", borderRadius: 12, border: "2px solid " + (d[cur.field] === o.v ? "#f5a623" : "#2a2a3a"), background: d[cur.field] === o.v ? "rgba(245,166,35,.1)" : "rgba(255,255,255,.03)", color: d[cur.field] === o.v ? "#f5a623" : "#888", fontWeight: d[cur.field] === o.v ? 700 : 400, fontSize: 14, cursor: "pointer", textAlign: "left" } }, o.l)))),
                cur.type === "textarea" && React.createElement("textarea", { value: val, onChange: e => set(e.target.value), placeholder: cur.placeholder, rows: 3, style: Object.assign(Object.assign({}, INP), { resize: "vertical", lineHeight: 1.6, fontSize: 14 }), autoFocus: true }),
                cur.type !== "select" && cur.type !== "textarea" && React.createElement("input", { type: cur.type, value: val, onChange: e => set(e.target.value), placeholder: cur.placeholder, style: Object.assign(Object.assign({}, INP), { fontSize: 15, padding: "13px 16px", textAlign: "center" }), autoFocus: true, onKeyDown: e => e.key === "Enter" && next() }),
                cur.id === "coverage" && d.coverage && React.createElement("div", { style: { marginTop: 12, background: coverageColor + "10", border: "1px solid " + coverageColor + "33", borderRadius: 10, padding: "10px 14px", textAlign: "center", color: coverageColor, fontWeight: 700, fontSize: 12 } },
                    d.coverage === "none" && "⚠️ No insurance — add $200 deposit to booking",
                    d.coverage === "partial" && "⚠️ Partial coverage — consider requiring full coverage or deposit",
                    d.coverage === "full" && "✅ Full coverage confirmed — lower risk booking"),
                cur.id === "dob" && d.dob && (() => { const age = Math.floor((new Date() - new Date(d.dob)) / 31557600000); return (React.createElement("div", { style: { marginTop: 10, background: age >= 25 ? "rgba(0,229,160,.06)" : "rgba(224,92,92,.08)", border: "1px solid " + (age >= 25 ? "rgba(0,229,160,.2)" : "rgba(224,92,92,.25)"), borderRadius: 9, padding: "8px 12px", textAlign: "center", color: age >= 25 ? "#00e5a0" : "#e05c5c", fontWeight: 700, fontSize: 12 } }, age >= 25 ? "✅ Age " + age + " — eligible to rent" : "❌ Age " + age + " — minimum age is 25")); })()),
            React.createElement("div", { style: { width: "100%", display: "flex", gap: 9 } }, step === CLIENT_STEPS.length - 1
                ? React.createElement("button", { onClick: finish, style: { flex: 1, background: "linear-gradient(135deg,#f5a623,#e08c00)", border: "none", borderRadius: 12, color: "#000", fontWeight: 800, fontSize: 15, padding: "15px", cursor: "pointer" } }, "Save Client & Continue \u2192")
                : React.createElement("button", { onClick: next, style: { flex: 1, background: ok ? "linear-gradient(135deg,#fff,#ddd)" : "rgba(255,255,255,.06)", border: "none", borderRadius: 12, color: ok ? "#000" : "#333", fontWeight: 800, fontSize: 15, padding: "15px", cursor: ok ? "pointer" : "default" } }, !cur.required && !val ? "Skip →" : "Continue →")),
            React.createElement("button", { onClick: onSendLink, style: { marginTop: 10, background: "none", border: "none", color: "#555", fontSize: 12, cursor: "pointer", textDecoration: "underline" } }, "Or send client a link to fill out their own info \u2192"),
            React.createElement("div", { style: { display: "flex", gap: 5, marginTop: 14 } }, CLIENT_STEPS.map((_, i) => (React.createElement("div", { key: i, style: { width: i === step ? 18 : 6, height: 6, borderRadius: 3, background: i < step ? "#f5a623" : i === step ? "#f5a623" : "#222", transition: "all .2s" } })))))));
}
// ── SELF SERVE LINK MODAL ─────────────────────────────────────────────────────
function SelfServeLinkModal({ onClose, onBack }) {
    const [phone, setPhone] = useState("");
    const [copied, setCopied] = useState(false);
    const [sent, setSent] = useState(false);
    const link = "https://fleetrentals.com/client-intake?broker=alex&ref=" + Date.now();
    function copy() { navigator.clipboard.writeText(link).catch(() => { }); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500, backdropFilter: "blur(10px)", padding: 16 } },
        React.createElement("div", { className: "card", style: { width: 420, maxWidth: "95vw", padding: "24px 22px" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#f5a623", fontSize: 9, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, marginBottom: 2 } }, "Self-Serve"),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 17, fontWeight: 700 } }, "Client Fills Out Their Own Info")),
                React.createElement("button", { onClick: onClose, style: { background: "none", border: "none", color: "#555", fontSize: 20, cursor: "pointer" } }, "\u2715")),
            React.createElement("p", { style: { color: "#888", fontSize: 13, margin: "0 0 16px", lineHeight: 1.6 } }, "Send the client a secure link where they can fill out their name, contact, license, insurance, and sign the consent form on their own device."),
            React.createElement("div", { style: { background: "rgba(245,166,35,.07)", border: "1px solid rgba(245,166,35,.2)", borderRadius: 11, padding: "12px 14px", marginBottom: 14 } },
                React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, marginBottom: 5 } }, "Intake Link"),
                React.createElement("div", { style: { color: "#888", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 8 } }, link),
                React.createElement("button", { onClick: copy, style: { width: "100%", background: copied ? "rgba(0,229,160,.12)" : "rgba(255,255,255,.06)", border: "1px solid " + (copied ? "rgba(0,229,160,.3)" : "#2a2a3a"), borderRadius: 8, color: copied ? "#00e5a0" : "#aaa", fontSize: 12, fontWeight: 600, padding: "8px", cursor: "pointer" } }, copied ? "✓ Link Copied!" : "Copy Link")),
            React.createElement("div", { style: { marginBottom: 14 } },
                React.createElement("label", { style: LBL }, "Or send via SMS"),
                React.createElement("div", { style: { display: "flex", gap: 8 } },
                    React.createElement("input", { value: phone, onChange: e => setPhone(e.target.value), placeholder: "(305) 000-0000", type: "tel", style: Object.assign(Object.assign({}, INP), { flex: 1 }) }),
                    React.createElement("a", { href: "sms:" + phone + "?body=Hi! Please fill out your rental info here: " + link, style: { background: "linear-gradient(135deg,#f5a623,#e08c00)", border: "none", borderRadius: 9, color: "#000", fontWeight: 700, fontSize: 12, padding: "10px 14px", textDecoration: "none", whiteSpace: "nowrap", display: "flex", alignItems: "center" } }, "Send SMS"))),
            React.createElement("div", { style: { marginBottom: 16 } },
                React.createElement("a", { href: "https://wa.me/?text=Hi! Please fill out your rental info here: " + encodeURIComponent(link), target: "_blank", rel: "noreferrer", style: { display: "block", width: "100%", background: "linear-gradient(135deg,#25d366,#128c7e)", border: "none", borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 700, padding: "11px", textAlign: "center", textDecoration: "none", boxSizing: "border-box" } }, "\uD83D\uDCF1 Send via WhatsApp")),
            React.createElement("div", { style: { background: "rgba(255,255,255,.03)", border: "1px solid #1e1e2e", borderRadius: 9, padding: "10px 13px", marginBottom: 14, fontSize: 11, color: "#555", lineHeight: 1.6 } }, "\uD83D\uDCCB The link asks for: full name, phone, email, DOB, address, driver's license, insurance info, and consent to photo ID capture. Info auto-populates when they complete it."),
            React.createElement("button", { onClick: onBack, style: { width: "100%", background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 10, color: "#888", fontWeight: 600, fontSize: 13, padding: "11px", cursor: "pointer" } }, "\u2190 Fill out manually instead"))));
}
// ── BOOKING FLOW ──────────────────────────────────────────────────────────────
function BookingFlow({ car, clients, onSave, onClose }) {
    const [phase, setPhase] = useState("client"); // client | dates | pricing | review
    const [clientMode, setClientMode] = useState(null); // null | "existing" | "new" | "selfserve"
    const [selectedClient, setSelectedClient] = useState(null);
    const [newClient, setNewClient] = useState(null);
    const [showTinder, setShowTinder] = useState(false);
    const [showSelfServe, setShowSelfServe] = useState(false);
    const [dates, setDates] = useState({ start: "", end: "" });
    const [sellPrice, setSellPrice] = useState(car.broRate + 80);
    const [notes, setNotes] = useState("");
    const [deliveryMode, setDeliveryMode] = useState("porter");
    const days = (dates.start && dates.end) ? Math.max(0, Math.round((new Date(dates.end) - new Date(dates.start)) / 86400000)) : 0;
    const cost = car.broRate;
    const margin = (sellPrice - cost) * days;
    const client = selectedClient || newClient;
    const canProceed = { client: !!client, dates: days > 0, pricing: sellPrice > 0, review: true };
    const PHASES = ["client", "dates", "pricing", "review"];
    function next() { const idx = PHASES.indexOf(phase); if (idx < PHASES.length - 1)
        setPhase(PHASES[idx + 1]); }
    function prev() { const idx = PHASES.indexOf(phase); if (idx > 0)
        setPhase(PHASES[idx - 1]); }
    function finish() { onSave({ carId: car.id, carName: car.name, clientId: client.id || Date.now(), clientName: client.name, start: dates.start, end: dates.end, days, sellPrice, cost, margin, status: "active", porterJob: null, notes, newClient: !selectedClient ? newClient : null }); }
    if (showTinder)
        return React.createElement(TinderClientFlow, { onSave: c => { setNewClient(c); setShowTinder(false); setClientMode("new"); }, onClose: () => setShowTinder(false), onSendLink: () => { setShowTinder(false); setShowSelfServe(true); } });
    if (showSelfServe)
        return React.createElement(SelfServeLinkModal, { onClose: () => setShowSelfServe(false), onBack: () => { setShowSelfServe(false); setShowTinder(true); } });
    const phaseIdx = PHASES.indexOf(phase);
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.9)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, backdropFilter: "blur(10px)", padding: 16, overflowY: "auto" } },
        React.createElement("div", { className: "card", style: { width: 520, maxWidth: "95vw", maxHeight: "92vh", overflowY: "auto", padding: "22px 20px" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#f5a623", fontSize: 9, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, marginBottom: 2 } },
                        "New Booking \u00B7 ",
                        car.name),
                    React.createElement("div", { style: { display: "flex", gap: 4 } }, PHASES.map((p, i) => (React.createElement("div", { key: p, style: { display: "flex", alignItems: "center", gap: 4 } },
                        React.createElement("div", { style: { width: 20, height: 20, borderRadius: "50%", background: i < phaseIdx ? "#f5a623" : i === phaseIdx ? "rgba(245,166,35,.2)" : "#1a1a26", border: "1px solid " + (i <= phaseIdx ? "#f5a623" : "#2a2a3a"), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: i < phaseIdx ? "#000" : i === phaseIdx ? "#f5a623" : "#555" } }, i < phaseIdx ? "✓" : i + 1),
                        i < PHASES.length - 1 && React.createElement("div", { style: { width: 20, height: 2, background: i < phaseIdx ? "#f5a623" : "#2a2a3a" } })))))),
                React.createElement("button", { onClick: onClose, style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#888", width: 32, height: 32, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" } }, "\u2715")),
            React.createElement("div", { style: { background: "rgba(255,255,255,.03)", border: "1px solid #1e1e2e", borderRadius: 10, padding: "10px 13px", marginBottom: 14, display: "flex", alignItems: "center", gap: 10 } },
                React.createElement("div", { style: { width: 38, height: 38, borderRadius: 8, background: car.color + "15", display: "flex", alignItems: "center", justifyContent: "center" } },
                    React.createElement(CarSVG, { color: car.color, size: 28 })),
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 13 } }, car.name),
                    React.createElement("div", { style: { color: "#555", fontSize: 11 } },
                        car.year,
                        " \u00B7 ",
                        money(car.broRate),
                        "/day cost")),
                client && React.createElement("div", { style: { marginLeft: "auto", background: "rgba(0,229,160,.08)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 8, padding: "5px 10px" } },
                    React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 11 } }, client.name),
                    React.createElement("div", { style: { color: "#555", fontSize: 9 } }, client.phone))),
            phase === "client" && React.createElement("div", { className: "fade" },
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 18, fontWeight: 700, marginBottom: 4 } }, "Who is this booking for?"),
                React.createElement("div", { style: { color: "#555", fontSize: 12, marginBottom: 16 } }, "Select an existing client or add a new one."),
                clientMode !== "new" && React.createElement("div", null,
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 } }, "Existing Clients"),
                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7, marginBottom: 12 } }, clients.map(cl => {
                        const flagC = { police_inquiry: "#e05c5c", vip: "#f5c518", "": "" }[cl.flag];
                        const coverageC = { full: "#00e5a0", partial: "#f5a623", none: "#e05c5c" }[cl.coverage] || "#555";
                        return (React.createElement("div", { key: cl.id, onClick: () => { setSelectedClient(cl); setClientMode("existing"); }, style: { background: selectedClient && selectedClient.id === cl.id ? "rgba(245,166,35,.08)" : "rgba(255,255,255,.02)", border: "1px solid " + (selectedClient && selectedClient.id === cl.id ? "#f5a623" : "#1e1e2e"), borderRadius: 11, padding: "11px 14px", cursor: "pointer", transition: "all .15s" } },
                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
                                React.createElement("div", { style: { width: 36, height: 36, borderRadius: 9, background: "linear-gradient(135deg,rgba(96,165,250,.15),rgba(59,130,246,.08))", border: "1px solid rgba(96,165,250,.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 } }, "\uD83D\uDC64"),
                                React.createElement("div", { style: { flex: 1 } },
                                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 7, marginBottom: 2 } },
                                        React.createElement("span", { style: { color: "#fff", fontWeight: 700, fontSize: 13 } }, cl.name),
                                        cl.flag && React.createElement("span", { style: { background: flagC + "18", color: flagC, borderRadius: 20, padding: "1px 7px", fontSize: 9, fontWeight: 700 } }, cl.flag === "police_inquiry" ? "⚠️ Police" : "⭐ VIP")),
                                    React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } },
                                        React.createElement("span", { style: { color: "#555", fontSize: 11 } }, cl.phone),
                                        React.createElement("span", { style: { color: coverageC, fontSize: 11, fontWeight: 600 } }, cl.coverage === "full" ? "✅ Full Coverage" : cl.coverage === "partial" ? "⚠️ Partial" : "❌ No Coverage"))),
                                selectedClient && selectedClient.id === cl.id && React.createElement("span", { style: { color: "#f5a623", fontSize: 18, flexShrink: 0 } }, "\u2713")),
                            selectedClient && selectedClient.id === cl.id && cl.flag === "police_inquiry" && React.createElement("div", { style: { marginTop: 8, background: "rgba(224,92,92,.08)", border: "1px solid rgba(224,92,92,.2)", borderRadius: 7, padding: "6px 10px", color: "#e05c5c", fontSize: 11, fontWeight: 600 } }, "\u26A0\uFE0F Police inquiry on file \u2014 verify carefully")));
                    }))),
                newClient && clientMode === "new" && React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 11, padding: "12px 14px", marginBottom: 12 } },
                    React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 12, marginBottom: 6 } }, "\u2705 New client added"),
                    React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 14, marginBottom: 2 } }, newClient.name),
                    React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } },
                        React.createElement("span", { style: { color: "#888", fontSize: 11 } }, newClient.phone),
                        React.createElement("span", { style: { color: "#888", fontSize: 11 } }, newClient.email)),
                    React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 8 } },
                        React.createElement("span", { style: { color: { full: "#00e5a0", partial: "#f5a623", none: "#e05c5c" }[newClient.coverage] || "#555", fontSize: 11, fontWeight: 600 } }, newClient.coverage === "full" ? "✅ Full Coverage" : newClient.coverage === "partial" ? "⚠️ Partial" : "❌ No Coverage"),
                        newClient.license && React.createElement("span", { style: { color: "#555", fontSize: 11 } },
                            "\uD83E\uDEAA ",
                            newClient.license)),
                    React.createElement("button", { onClick: () => { setNewClient(null); setClientMode(null); }, style: { marginTop: 8, background: "none", border: "1px solid #2a2a3a", borderRadius: 7, color: "#888", fontSize: 11, padding: "4px 10px", cursor: "pointer" } }, "Change")),
                React.createElement("div", { style: { display: "flex", gap: 9 } },
                    React.createElement("button", { onClick: () => setShowTinder(true), style: { flex: 1, background: "rgba(245,166,35,.08)", border: "1px solid rgba(245,166,35,.25)", borderRadius: 11, color: "#f5a623", fontWeight: 700, fontSize: 13, padding: "12px", cursor: "pointer" } }, "+ Add New Client"),
                    React.createElement("button", { onClick: () => setShowSelfServe(true), style: { flex: 1, background: "rgba(255,255,255,.04)", border: "1px solid #2a2a3a", borderRadius: 11, color: "#888", fontWeight: 600, fontSize: 13, padding: "12px", cursor: "pointer" } }, "\uD83D\uDCE4 Client Self-Serve"))),
            phase === "dates" && React.createElement("div", { className: "fade" },
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 18, fontWeight: 700, marginBottom: 4 } }, "Rental Dates"),
                React.createElement("div", { style: { color: "#555", fontSize: 12, marginBottom: 16 } }, "Set the pickup and return dates for this booking."),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 } },
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "Start Date"),
                        React.createElement("input", { type: "date", value: dates.start, onChange: e => setDates(p => (Object.assign(Object.assign({}, p), { start: e.target.value }))), style: Object.assign(Object.assign({}, INP), { fontSize: 15, fontWeight: 600 }) })),
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "End Date"),
                        React.createElement("input", { type: "date", value: dates.end, onChange: e => setDates(p => (Object.assign(Object.assign({}, p), { end: e.target.value }))), style: Object.assign(Object.assign({}, INP), { fontSize: 15, fontWeight: 600 }) }))),
                days > 0 && React.createElement("div", { style: { background: "rgba(245,166,35,.07)", border: "1px solid rgba(245,166,35,.2)", borderRadius: 11, padding: "14px 16px", marginBottom: 14 } },
                    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                        React.createElement("div", null,
                            React.createElement("div", { style: { color: "#f5a623", fontFamily: "serif", fontSize: 28, fontWeight: 800, lineHeight: 1 } }, days),
                            React.createElement("div", { style: { color: "#555", fontSize: 10, textTransform: "uppercase", letterSpacing: 1 } }, "days")),
                        React.createElement("div", { style: { textAlign: "right" } },
                            React.createElement("div", { style: { color: "#555", fontSize: 11, marginBottom: 2 } }, "Estimated revenue"),
                            React.createElement("div", { style: { color: "#f5a623", fontFamily: "serif", fontSize: 20, fontWeight: 800 } }, money(sellPrice * days))))),
                React.createElement("div", { style: { marginBottom: 14 } },
                    React.createElement("label", { style: LBL }, "Notes / Instructions"),
                    React.createElement("textarea", { value: notes, onChange: e => setNotes(e.target.value), placeholder: "Internal notes, delivery instructions, special requests\u2026", rows: 2, style: Object.assign(Object.assign({}, INP), { resize: "vertical", lineHeight: 1.6 }) }))),
            phase === "pricing" && React.createElement("div", { className: "fade" },
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 18, fontWeight: 700, marginBottom: 4 } }, "Set Your Price"),
                React.createElement("div", { style: { color: "#555", fontSize: 12, marginBottom: 16 } }, "Client sees your sell price \u2014 not your cost."),
                React.createElement("div", { style: { background: "rgba(255,255,255,.03)", border: "1px solid #1e1e2e", borderRadius: 11, padding: "12px 14px", marginBottom: 14, display: "flex", justifyContent: "space-between" } },
                    React.createElement("span", { style: { color: "#555", fontSize: 12 } }, "Your cost from admin"),
                    React.createElement("span", { style: { color: "#fff", fontWeight: 700 } },
                        money(cost),
                        "/day")),
                React.createElement("div", { style: { marginBottom: 14 } },
                    React.createElement("label", { style: Object.assign(Object.assign({}, LBL), { marginBottom: 8 }) }, "Your Sell Price / Day"),
                    React.createElement("div", { style: { position: "relative", marginBottom: 10 } },
                        React.createElement("span", { style: { position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#f5a623", fontSize: 18, fontWeight: 800, pointerEvents: "none" } }, "$"),
                        React.createElement("input", { type: "number", value: sellPrice, onChange: e => setSellPrice(+e.target.value), style: Object.assign(Object.assign({}, INP), { paddingLeft: 30, fontSize: 22, fontWeight: 800, color: "#f5a623", background: "rgba(245,166,35,.06)", borderColor: "rgba(245,166,35,.3)", padding: "14px 14px 14px 30px" }) })),
                    React.createElement("input", { type: "range", min: cost, max: cost * 3, step: 10, value: sellPrice, onChange: e => setSellPrice(+e.target.value), style: { width: "100%", accentColor: "#f5a623", marginBottom: 4 } }),
                    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 10, color: "#444" } },
                        React.createElement("span", null,
                            money(cost),
                            " (break even)"),
                        React.createElement("span", null,
                            money(cost * 3),
                            " (3\u00D7)"))),
                days > 0 && React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 9, marginBottom: 14 } }, [{ l: "Revenue", v: money(sellPrice * days), c: "#f5a623" }, { l: "Cost", v: money(cost * days), c: "#e05c5c" }, { l: "Margin", v: money((sellPrice - cost) * days), c: "#00e5a0" }].map(s => (React.createElement("div", { key: s.l, style: { background: "#13141f", borderRadius: 9, padding: "10px 12px", textAlign: "center" } },
                    React.createElement("div", { style: { color: s.c, fontFamily: "serif", fontSize: 17, fontWeight: 800, lineHeight: 1, marginBottom: 2 } }, s.v),
                    React.createElement("div", { style: { color: "#444", fontSize: 9, textTransform: "uppercase" } }, s.l)))))),
            phase === "review" && React.createElement("div", { className: "fade" },
                React.createElement("div", { style: { marginBottom: 14, padding: "12px 14px", background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.18)", borderRadius: 10 } },
                React.createElement("div", { style: { fontWeight: 700, fontSize: 11, color: "#00e5a0", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 } }, "Delivery Method"),
                React.createElement("div", { style: { display: "flex", gap: 8 } },
                    [{ v: "porter", l: "\uD83D\uDD11 Porter delivers" }, { v: "self", l: "\uD83D\uDE97 I'll handle it" }].map(function(opt) {
                        return React.createElement("button", { key: opt.v, onClick: function() { setDeliveryMode(opt.v); },
                            style: { flex:1, padding:"9px 8px", borderRadius:9, border:"1.5px solid "+(deliveryMode===opt.v?"#00e5a0":"#2a2a3a"),
                                background:deliveryMode===opt.v?"rgba(0,229,160,.1)":"transparent", cursor:"pointer", fontSize:11,
                                fontWeight:deliveryMode===opt.v?700:400, color:deliveryMode===opt.v?"#00e5a0":"#888" } }, opt.l); }))),
React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 18, fontWeight: 700, marginBottom: 14 } }, "Confirm Booking"),
                React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 9, marginBottom: 14 } }, [{ l: "Vehicle", v: car.name + " · " + car.year }, { l: "Client", v: client.name + (client.coverage ? " · " + (client.coverage === "full" ? "✅ Full Coverage" : client.coverage === "partial" ? "⚠️ Partial" : "❌ No Insurance") : "") }, { l: "Dates", v: dates.start + " → " + dates.end + " (" + days + "d)" }, { l: "Deposit", v: car && car.deposit ? money(car.deposit) : "Not set" }, { l: "Sell Price", v: money(sellPrice) + "/day" }, { l: "Your Margin", v: money(margin) + " total" }, { l: "Revenue", v: money(sellPrice * days) + " total" }].map(r => (React.createElement("div", { key: r.l, style: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#13141f", borderRadius: 9, padding: "10px 13px" } },
                    React.createElement("span", { style: { color: "#555", fontSize: 12 } }, r.l),
                    React.createElement("span", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, r.v))))),
                client && client.coverage === "none" && React.createElement("div", { style: { background: "rgba(224,92,92,.08)", border: "1px solid rgba(224,92,92,.25)", borderRadius: 10, padding: "11px 14px", marginBottom: 12, color: "#e05c5c", fontSize: 12, fontWeight: 600 } }, "\u26A0\uFE0F Client has no insurance \u2014 confirm $200 security deposit is collected before handing keys."),
                client && client.coverage === "partial" && React.createElement("div", { style: { background: "rgba(245,166,35,.07)", border: "1px solid rgba(245,166,35,.2)", borderRadius: 10, padding: "11px 14px", marginBottom: 12, color: "#f5a623", fontSize: 12 } }, "\u26A0\uFE0F Partial coverage \u2014 recommend collecting a deposit and ensuring porter does thorough inspection."),
                client && client.flag === "police_inquiry" && React.createElement("div", { style: { background: "rgba(224,92,92,.08)", border: "1px solid rgba(224,92,92,.25)", borderRadius: 10, padding: "11px 14px", marginBottom: 12, color: "#e05c5c", fontSize: 12, fontWeight: 600 } }, "\uD83D\uDEA8 Police inquiry flag on this client \u2014 confirm with admin before finalizing."),
                notes && React.createElement("div", { style: { background: "rgba(255,255,255,.03)", border: "1px solid #1e1e2e", borderRadius: 9, padding: "9px 12px", marginBottom: 12, color: "#888", fontSize: 11 } },
                    "\uD83D\uDCDD ",
                    notes)),
            React.createElement("div", { style: { display: "flex", gap: 9, marginTop: 4 } },
                phaseIdx > 0 && React.createElement("button", { onClick: prev, style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 11, color: "#888", fontWeight: 600, fontSize: 14, padding: "12px", cursor: "pointer" } }, "\u2190 Back"),
                phase !== "review"
                    ? React.createElement("button", { onClick: next, disabled: !canProceed[phase], style: { flex: 2, background: canProceed[phase] ? "linear-gradient(135deg,#f5a623,#e08c00)" : "rgba(255,255,255,.06)", border: "none", borderRadius: 11, color: canProceed[phase] ? "#000" : "#333", fontWeight: 800, fontSize: 14, padding: "12px", cursor: canProceed[phase] ? "pointer" : "default" } }, "Continue \u2192")
                    : React.createElement("button", { onClick: finish, style: { flex: 2, background: "linear-gradient(135deg,#f5a623,#e08c00)", border: "none", borderRadius: 11, color: "#000", fontWeight: 800, fontSize: 15, padding: "13px", cursor: "pointer" } }, "\u2705 Confirm Booking")))));
}
// ── SEND LINK MODAL ───────────────────────────────────────────────────────────
function SendLinkModal({ car, price, onClose, onPreview }) {
    const [copied, setCopied] = useState(false);
    const [channel, setChannel] = useState("link");
    const link = "https://fleetrentals.com/listing/" + car.id + "?price=" + price + "&ref=broker";
    const sms = "Check out this " + car.name + " available for " + money(price) + "/day! Book here: " + link;
    function copy(text) { navigator.clipboard.writeText(text).catch(() => { }); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, backdropFilter: "blur(8px)", padding: 16 } },
        React.createElement("div", { className: "card", style: { width: 440, maxWidth: "95vw", padding: "22px 20px" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#f5a623", fontSize: 9, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, marginBottom: 2 } }, "Send to Client"),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 17, fontWeight: 700 } }, car.name)),
                React.createElement("button", { onClick: onClose, style: { background: "none", border: "none", color: "#555", fontSize: 20, cursor: "pointer" } }, "\u2715")),
            React.createElement("div", { style: { background: "rgba(245,166,35,.07)", border: "1px solid rgba(245,166,35,.2)", borderRadius: 11, padding: "13px 15px", marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center" } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 } }, "Client sees"),
                    React.createElement("div", { style: { color: "#f5a623", fontFamily: "serif", fontSize: 22, fontWeight: 700 } },
                        money(price),
                        React.createElement("span", { style: { color: "#666", fontSize: 12, fontWeight: 400 } }, "/day"))),
                React.createElement("div", { style: { textAlign: "right" } },
                    React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 } }, "Your margin"),
                    React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 14 } },
                        money(price - car.broRate),
                        "/day"))),
            React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 12 } }, [["link", "🔗 Link"], ["sms", "💬 SMS"], ["whatsapp", "📱 WhatsApp"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setChannel(k), style: { flex: 1, padding: "8px", borderRadius: 9, border: "1px solid " + (channel === k ? "#f5a623" : "#2a2a3a"), background: channel === k ? "rgba(245,166,35,.1)" : "rgba(255,255,255,.03)", color: channel === k ? "#f5a623" : "#555", fontSize: 11, fontWeight: channel === k ? 700 : 400, cursor: "pointer" } }, l)))),
            channel === "link" && React.createElement("div", { style: { background: "#13141f", border: "1px solid #2a2a3a", borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", gap: 8, marginBottom: 10 } },
                React.createElement("span", { style: { color: "#555" } }, "\uD83D\uDD17"),
                React.createElement("span", { style: { color: "#888", fontSize: 11, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, link),
                React.createElement("button", { onClick: () => copy(link), style: { background: copied ? "rgba(0,229,160,.12)" : "rgba(255,255,255,.06)", border: "1px solid " + (copied ? "rgba(0,229,160,.3)" : "#2a2a3a"), borderRadius: 7, color: copied ? "#00e5a0" : "#aaa", fontSize: 11, fontWeight: 600, padding: "4px 10px", cursor: "pointer", whiteSpace: "nowrap" } }, copied ? "✓ Copied!" : "Copy")),
            channel === "sms" && React.createElement("div", null,
                React.createElement("div", { style: { background: "#13141f", border: "1px solid #2a2a3a", borderRadius: 10, padding: "11px 13px", marginBottom: 10, color: "#888", fontSize: 12, lineHeight: 1.6 } }, sms),
                React.createElement("button", { onClick: () => copy(sms), style: { width: "100%", background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 9, color: copied ? "#00e5a0" : "#888", fontSize: 12, fontWeight: 600, padding: "9px", cursor: "pointer" } }, copied ? "✓ Copied!" : "Copy SMS")),
            channel === "whatsapp" && React.createElement("a", { href: "https://wa.me/?text=" + encodeURIComponent(sms), target: "_blank", rel: "noreferrer", style: { display: "block", width: "100%", background: "linear-gradient(135deg,#25d366,#128c7e)", border: "none", borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 700, padding: "12px", textAlign: "center", textDecoration: "none", cursor: "pointer", boxSizing: "border-box" } }, "\uD83D\uDCF1 Open in WhatsApp"),
            React.createElement("div", { style: { display: "flex", gap: 9, marginTop: 10 } },
                React.createElement("button", { onClick: onPreview, style: { flex: 1, background: "rgba(255,255,255,.04)", border: "1px solid #2a2a3a", borderRadius: 10, color: "#888", fontSize: 12, fontWeight: 600, padding: "11px", cursor: "pointer" } }, "\uD83D\uDC41 Preview"),
                React.createElement("button", { onClick: () => copy(link), style: { flex: 2, background: "linear-gradient(135deg,#f5a623,#e08c00)", border: "none", borderRadius: 10, color: "#000", fontSize: 13, fontWeight: 800, padding: "11px", cursor: "pointer" } }, copied ? "✓ Copied!" : "📤 Send Link")))));
}
// ── LISTING PREVIEW ───────────────────────────────────────────────────────────
function ListingPreview({ car, price, onBack }) {
    const [start, setStart] = useState("");
    const [end, setEnd] = useState("");
    const [booked, setBooked] = useState(false);
    const days = (start && end) ? Math.max(0, Math.round((new Date(end) - new Date(start)) / 86400000)) : 0;
    const fee = Math.round(price * days * .12);
    const ph = car.photos && car.photos[0];
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#fff", color: "#111", fontFamily: "inherit" } },
        React.createElement("div", { style: { height: 50, borderBottom: "1px solid #eee", display: "flex", alignItems: "center", padding: "0 20px", position: "sticky", top: 0, background: "#fff", zIndex: 50, gap: 10 } },
            React.createElement("button", { onClick: onBack, style: { background: "none", border: "1px solid #e0e0e0", borderRadius: 8, color: "#333", fontSize: 12, fontWeight: 600, padding: "5px 12px", cursor: "pointer" } }, "\u2190 Back"),
            React.createElement("span", { style: { fontWeight: 600, fontSize: 13 } }, car.name),
            React.createElement("span", { style: { background: "#f5a623", color: "#000", borderRadius: 20, padding: "2px 10px", fontSize: 10, fontWeight: 700 } },
                "Client Preview \u00B7 ",
                money(price),
                "/day")),
        React.createElement("div", { style: { maxWidth: 760, margin: "0 auto", padding: "16px 20px 50px", display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" } },
            React.createElement("div", { style: { flex: 1, minWidth: 220 } },
                React.createElement("div", { style: { height: 200, background: ph ? "#000" : car.color + "10", borderRadius: 14, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 } }, ph ? React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement("div", { style: { transform: "scale(2)" } },
                    React.createElement(CarSVG, { color: car.color, size: 80 }))),
                React.createElement("span", { style: { background: "#111", color: "#fff", borderRadius: 20, padding: "3px 10px", fontSize: 10, fontWeight: 700 } }, car.category),
                React.createElement("h1", { style: { fontFamily: "serif", fontSize: 20, fontWeight: 700, margin: "8px 0 4px" } }, car.name),
                React.createElement("div", { style: { color: "#888", fontSize: 12, marginBottom: 12 } },
                    "\u2B50 4.95 \u00B7 Miami, FL \u00B7 ",
                    car.year),
                car.desc && React.createElement("p", { style: { color: "#555", fontSize: 13, lineHeight: 1.7, marginBottom: 12 } }, car.desc),
                car.features && car.features.length > 0 && React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6 } }, car.features.map(f => React.createElement("span", { key: f, style: { background: "#f5f5f5", color: "#333", borderRadius: 20, padding: "5px 10px", fontSize: 11, border: "1px solid #e8e8e8" } },
                    "\u2713 ",
                    f)))),
            React.createElement("div", { style: { width: 250, flexShrink: 0, position: "sticky", top: 58 } },
                React.createElement("div", { style: { background: "#fff", border: "1px solid #e0e0e0", borderRadius: 14, padding: "16px", boxShadow: "0 6px 24px rgba(0,0,0,.09)" } },
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 22, fontWeight: 700, marginBottom: 10 } },
                        money(price),
                        React.createElement("span", { style: { color: "#888", fontSize: 13, fontWeight: 400 } }, "/day")),
                    React.createElement("div", { style: { border: "1px solid #e0e0e0", borderRadius: 9, overflow: "hidden", marginBottom: 8 } },
                        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr" } },
                            React.createElement("div", { style: { padding: "9px 10px", borderRight: "1px solid #e0e0e0" } },
                                React.createElement("div", { style: { fontSize: 8, fontWeight: 700, textTransform: "uppercase", color: "#888", marginBottom: 2 } }, "Pick-up"),
                                React.createElement("input", { type: "date", value: start, onChange: e => setStart(e.target.value), style: { border: "none", outline: "none", fontSize: 12, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })),
                            React.createElement("div", { style: { padding: "9px 10px" } },
                                React.createElement("div", { style: { fontSize: 8, fontWeight: 700, textTransform: "uppercase", color: "#888", marginBottom: 2 } }, "Return"),
                                React.createElement("input", { type: "date", value: end, onChange: e => setEnd(e.target.value), style: { border: "none", outline: "none", fontSize: 12, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })))),
                    days > 0 && React.createElement("div", { style: { background: "#f8f8f8", borderRadius: 8, padding: "8px", marginBottom: 8, fontSize: 12, color: "#555" } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 2 } },
                            React.createElement("span", null,
                                money(price),
                                "\u00D7",
                                days,
                                "d"),
                            React.createElement("span", null, money(price * days))),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4 } },
                            React.createElement("span", null, "Fee"),
                            React.createElement("span", null, money(fee))),
                        React.createElement("div", { style: { borderTop: "1px solid #e0e0e0", paddingTop: 6, display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 13, color: "#111" } },
                            React.createElement("span", null, "Total"),
                            React.createElement("span", null, money(price * days + fee)))),
                    booked ? React.createElement("div", { style: { background: "#f0fff8", border: "1px solid #00c97044", borderRadius: 8, padding: "10px", textAlign: "center" } },
                        React.createElement("div", { style: { fontSize: 16 } }, "\u2705"),
                        React.createElement("div", { style: { fontWeight: 700, color: "#00a85a", marginTop: 2, fontSize: 12 } }, "Request Submitted!"))
                        : React.createElement("button", { onClick: () => setBooked(true), style: { width: "100%", background: "#111", border: "none", borderRadius: 8, color: "#fff", fontSize: 12, fontWeight: 700, padding: "11px", cursor: "pointer" } }, days > 0 ? "Reserve · " + money(price * days + fee) : "Check Availability"))))));
}
// ── PORTER DISPATCH ───────────────────────────────────────────────────────────
function PorterModal({ car, clients, onDispatch, onClose }) {
    const [type, setType] = useState("dropoff");
    const [clientId, setClientId] = useState("");
    const [address, setAddress] = useState("");
    const [time, setTime] = useState("");
    const [notes, setNotes] = useState("");
    const [deliveryMode, setDeliveryMode] = useState("porter");
    const selClient = clients.find(c => c.id === +clientId);
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, backdropFilter: "blur(8px)", padding: 16 } },
        React.createElement("div", { className: "card", style: { width: 420, maxWidth: "95vw", padding: "22px 20px" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#a78bfa", fontSize: 9, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, marginBottom: 2 } }, "Dispatch Porter"),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, car.name)),
                React.createElement("button", { onClick: onClose, style: { background: "none", border: "none", color: "#555", fontSize: 20, cursor: "pointer" } }, "\u2715")),
            React.createElement("div", { style: { display: "flex", gap: 7, marginBottom: 10 } }, [["dropoff", "📤 Drop Off"], ["pickup", "📥 Pick Up"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setType(k), style: { flex: 1, padding: "9px", borderRadius: 9, border: "1px solid " + (type === k ? "#a78bfa" : "#2a2a3a"), background: type === k ? "rgba(167,139,250,.12)" : "rgba(255,255,255,.03)", color: type === k ? "#a78bfa" : "#555", fontWeight: type === k ? 700 : 400, fontSize: 12, cursor: "pointer" } }, l)))),
            React.createElement("div", { style: { marginBottom: 9 } },
                React.createElement("label", { style: LBL }, "Client"),
                React.createElement("select", { value: clientId, onChange: e => { setClientId(e.target.value); const c = clients.find(x => x.id === +e.target.value); if (c && c.address)
                        setAddress(c.address); }, style: INP },
                    React.createElement("option", { value: "" }, "Select\u2026"),
                    clients.map(c => React.createElement("option", { key: c.id, value: c.id },
                        c.name,
                        " \u00B7 ",
                        c.phone)))),
            React.createElement("div", { style: { marginBottom: 9 } },
                React.createElement("label", { style: LBL }, "Address"),
                React.createElement("input", { value: address, onChange: e => setAddress(e.target.value), placeholder: "Full address\u2026", style: INP })),
            React.createElement("div", { style: { marginBottom: 9 } },
                React.createElement("label", { style: LBL }, "Scheduled Time"),
                React.createElement("input", { type: "datetime-local", value: time, onChange: e => setTime(e.target.value), style: INP })),
            React.createElement("div", { style: { marginBottom: 12 } },
                React.createElement("label", { style: LBL }, "Notes"),
                React.createElement("input", { value: notes, onChange: e => setNotes(e.target.value), placeholder: "Special instructions\u2026", style: INP })),
            React.createElement("div", { style: { background: "rgba(167,139,250,.07)", border: "1px solid rgba(167,139,250,.2)", borderRadius: 8, padding: "9px 12px", marginBottom: 12, display: "flex", justifyContent: "space-between" } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#a78bfa", fontWeight: 700, fontSize: 11 } }, "Porter Fee"),
                    React.createElement("div", { style: { color: "#555", fontSize: 10, marginTop: 1 } }, "Charged to your account")),
                React.createElement("div", { style: { color: "#a78bfa", fontFamily: "serif", fontSize: 18, fontWeight: 800 } }, "$30")),
            React.createElement("div", { style: { display: "flex", gap: 8 } },
                React.createElement("button", { onClick: () => address.trim().length > 3 && onDispatch({ type, clientId: +clientId || null, clientName: selClient ? selClient.name : "", address, time, notes }), style: { flex: 2, background: address.trim().length > 3 ? "linear-gradient(135deg,#a78bfa,#7c3aed)" : "rgba(255,255,255,.06)", border: "none", borderRadius: 10, color: address.trim().length > 3 ? "#fff" : "#333", fontWeight: 800, fontSize: 13, padding: "12px", cursor: address.trim().length > 3 ? "pointer" : "default" } }, "\uD83D\uDD11 Dispatch \u00B7 $30"),
                React.createElement("button", { onClick: onClose, style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 10, color: "#888", fontWeight: 600, fontSize: 13, padding: "12px", cursor: "pointer" } }, "Cancel")))));
}
// ── EXTEND MODAL ──────────────────────────────────────────────────────────────
function ExtendModal({ booking, car, onSave, onClose }) {
    const [newEnd, setNewEnd] = useState(booking.end);
    const newDays = (booking.start && newEnd) ? Math.max(0, Math.round((new Date(newEnd) - new Date(booking.start)) / 86400000)) : 0;
    const extra = newDays - booking.days;
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, backdropFilter: "blur(8px)", padding: 16 } },
        React.createElement("div", { className: "card", style: { width: 380, maxWidth: "95vw", padding: "22px 20px" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#f5a623", fontSize: 9, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, marginBottom: 2 } }, "Extend Rental"),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, car.name)),
                React.createElement("button", { onClick: onClose, style: { background: "none", border: "none", color: "#555", fontSize: 20, cursor: "pointer" } }, "\u2715")),
            React.createElement("div", { style: { background: "#13141f", borderRadius: 9, padding: "10px 13px", marginBottom: 10 } }, [["Renter", booking.clientName], ["Current End", booking.end], ["Rate", money(booking.sellPrice) + "/day"]].map(r => (React.createElement("div", { key: r[0], style: { display: "flex", justifyContent: "space-between", marginBottom: 4 } },
                React.createElement("span", { style: { color: "#555", fontSize: 12 } }, r[0]),
                React.createElement("span", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, r[1]))))),
            React.createElement("div", { style: { marginBottom: 10 } },
                React.createElement("label", { style: LBL }, "New Return Date"),
                React.createElement("input", { type: "date", value: newEnd, onChange: e => setNewEnd(e.target.value), style: INP })),
            extra > 0 && React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.15)", borderRadius: 9, padding: "10px 12px", marginBottom: 10 } },
                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 11, marginBottom: 5 } }, "Extension Preview"),
                [["Extra Days", "+" + extra + "d"], ["Extra Revenue", "+" + money(extra * booking.sellPrice)], ["Extra Margin", "+" + money(extra * (booking.sellPrice - booking.cost))]].map(r => (React.createElement("div", { key: r[0], style: { display: "flex", justifyContent: "space-between", marginBottom: 3 } },
                    React.createElement("span", { style: { color: "#888", fontSize: 11 } }, r[0]),
                    React.createElement("span", { style: { color: "#00e5a0", fontSize: 11, fontWeight: 600 } }, r[1]))))),
            React.createElement("div", { style: { display: "flex", gap: 8 } },
                React.createElement("button", { onClick: () => extra > 0 && onSave(newEnd, newDays), style: { flex: 2, background: extra > 0 ? "linear-gradient(135deg,#f5a623,#e08c00)" : "rgba(255,255,255,.06)", border: "none", borderRadius: 10, color: extra > 0 ? "#000" : "#333", fontWeight: 800, fontSize: 13, padding: "12px", cursor: extra > 0 ? "pointer" : "default" } }, "Confirm"),
                React.createElement("button", { onClick: onClose, style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 10, color: "#888", fontWeight: 600, fontSize: 13, padding: "12px", cursor: "pointer" } }, "Cancel")))));
}
// ── FLEET TAB ─────────────────────────────────────────────────────────────────
function FleetTab({ cars, clients, prices, setPrices, onBook, onDispatch }) {
    const [sendModal, setSendModal] = useState(null);
    const [preview, setPreview] = useState(null);
    const [porterModal, setPorterModal] = useState(null);
    const available = cars.filter(c => c.status === "available");
    if (preview)
        return React.createElement(ListingPreview, { car: preview.car, price: preview.price, onBack: () => setPreview(null) });
    return (React.createElement("div", { style: { padding: "20px 22px" } },
        available.length === 0 && React.createElement("div", { className: "card", style: { padding: "40px", textAlign: "center", color: "#444" } },
            React.createElement("div", { style: { fontSize: 36, marginBottom: 8 } }, "\uD83D\uDEAB"),
            "No vehicles available right now."),
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 14 } }, available.map(car => {
            var _a;
            const myP = (_a = prices[car.id]) !== null && _a !== void 0 ? _a : car.broRate + 80;
            const margin = myP - car.broRate;
            const ph = car.photos && car.photos[0];
            return (React.createElement("div", { key: car.id, className: "card ch" },
                React.createElement("div", { style: { height: ph ? 130 : 4, background: ph ? "#000" : "linear-gradient(90deg," + car.color + "," + car.color + "44)", overflow: "hidden", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" } },
                    ph && React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }),
                    React.createElement("div", { style: { position: "absolute", top: 8, right: 8 } },
                        React.createElement(Tag, { s: car.status }))),
                React.createElement("div", { style: { padding: "14px 16px" } },
                    !ph && React.createElement("div", { style: { background: car.color + "12", borderRadius: 9, padding: "10px", display: "flex", justifyContent: "center", marginBottom: 12 } },
                        React.createElement(CarSVG, { color: car.color, size: 64 })),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 2 } }, car.name),
                    React.createElement("div", { style: { color: "#444", fontSize: 11, marginBottom: 10 } },
                        car.year,
                        " \u00B7 ",
                        car.category),
                    React.createElement("div", { style: { background: "rgba(255,255,255,.03)", border: "1px solid #1e1e2e", borderRadius: 8, padding: "7px 10px", marginBottom: 8, display: "flex", justifyContent: "space-between" } },
                        React.createElement("span", { style: { color: "#444", fontSize: 11 } }, "Your cost"),
                        React.createElement("span", { style: { color: "#555", fontSize: 12, fontWeight: 600 } },
                            money(car.broRate),
                            "/day")),
                    React.createElement("div", { style: { marginBottom: 8 } },
                        React.createElement("label", { style: Object.assign(Object.assign({}, LBL), { marginBottom: 4 }) }, "Sell Price / Day"),
                        React.createElement("div", { style: { position: "relative" } },
                            React.createElement("span", { style: { position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#f5a623", fontSize: 14, fontWeight: 700, pointerEvents: "none" } }, "$"),
                            React.createElement("input", { type: "number", value: myP, onChange: e => setPrices(p => (Object.assign(Object.assign({}, p), { [car.id]: +e.target.value }))), style: Object.assign(Object.assign({}, INP), { paddingLeft: 24, color: "#f5a623", fontWeight: 700, fontSize: 15, background: "rgba(245,166,35,.06)", borderColor: "rgba(245,166,35,.25)" }) }))),
                    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", background: "#13141f", borderRadius: 8, padding: "7px 10px", marginBottom: 10 } },
                        React.createElement("span", { style: { color: "#555", fontSize: 11 } }, "Margin"),
                        React.createElement("span", { style: { color: margin >= 0 ? "#00e5a0" : "#e05c5c", fontWeight: 700, fontSize: 12 } },
                            margin >= 0 ? "+" : "",
                            "$",
                            margin,
                            "/day")),
                    React.createElement("div", { style: { display: "flex", gap: 7, marginBottom: 7 } },
                        React.createElement("button", { onClick: () => setPreview({ car, price: myP }), style: { flex: 1, background: "rgba(255,255,255,.04)", border: "1px solid #2a2a3a", borderRadius: 9, color: "#888", fontSize: 11, fontWeight: 600, padding: "8px", cursor: "pointer" } }, "\uD83D\uDC41 Preview"),
                        React.createElement("button", { onClick: () => setSendModal({ car, price: myP }), style: { flex: 2, background: "linear-gradient(135deg,#f5a623,#e08c00)", border: "none", borderRadius: 9, color: "#000", fontSize: 12, fontWeight: 800, padding: "8px", cursor: "pointer" } }, "\uD83D\uDCE4 Send Link")),
                    React.createElement("div", { style: { display: "flex", gap: 7 } },
                        React.createElement("button", { onClick: () => onBook(car), style: { flex: 1, background: "rgba(0,229,160,.08)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 9, color: "#00e5a0", fontSize: 11, fontWeight: 700, padding: "8px", cursor: "pointer" } }, "+ Book Now"),
                        React.createElement("button", { onClick: () => setPorterModal(car), style: { flex: 1, background: "rgba(167,139,250,.08)", border: "1px solid rgba(167,139,250,.2)", borderRadius: 9, color: "#a78bfa", fontSize: 11, fontWeight: 700, padding: "8px", cursor: "pointer" } }, "\uD83D\uDD11 Porter")))));
        })),
        sendModal && React.createElement(SendLinkModal, { car: sendModal.car, price: sendModal.price, onClose: () => setSendModal(null), onPreview: () => { setPreview({ car: sendModal.car, price: sendModal.price }); setSendModal(null); } }),
        porterModal && React.createElement(PorterModal, { car: porterModal, clients: clients, onDispatch: d => { onDispatch(porterModal, d); setPorterModal(null); }, onClose: () => setPorterModal(null) })));
}
// ── BOOKINGS TAB ──────────────────────────────────────────────────────────────
function BookingsTab({ bookings, setBookings, cars, clients }) {
    const [extModal, setExtModal] = useState(null);
    const [filter, setFilter] = useState("active");
    const filtered = filter === "all" ? bookings : bookings.filter(b => b.status === filter);
    function extend(b, newEnd, newDays) { setBookings(p => p.map(x => x.id === b.id ? Object.assign(Object.assign({}, x), { end: newEnd, days: newDays }) : x)); setExtModal(null); }
    return (React.createElement("div", { style: { padding: "20px 22px" } },
        React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" } }, [{ k: "active", l: "Active", v: bookings.filter(b => b.status === "active").length, c: "#f5a623" }, { k: "completed", l: "Completed", v: bookings.filter(b => b.status === "completed").length, c: "#00e5a0" }, { k: "all", l: "All", v: bookings.length, c: "#fff" }].map(x => (React.createElement("button", { key: x.k, onClick: () => setFilter(x.k), style: { background: filter === x.k ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.02)", border: "1px solid " + (filter === x.k ? x.c : "#1e1e2e"), borderRadius: 10, color: filter === x.k ? x.c : "#555", fontSize: 12, fontWeight: filter === x.k ? 700 : 400, padding: "7px 14px", cursor: "pointer", display: "flex", gap: 6, alignItems: "center" } },
            React.createElement("span", { style: { fontFamily: "serif", fontSize: 14, fontWeight: 800 } }, x.v),
            x.l)))),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } },
            filtered.map(b => {
                const car = cars.find(c => c.id === b.carId) || {};
                const d = dl(b.end + "T12:00");
                const uColor = uc(d);
                const cl = clients.find(c => c.id === b.clientId) || {};
                return (React.createElement("div", { key: b.id, className: "card", style: { padding: "14px 18px", border: "1px solid " + (b.status === "active" ? "rgba(245,166,35,.2)" : "#1e1e2e") } },
                    React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap" } },
                        React.createElement("div", { style: { width: 44, height: 44, borderRadius: 10, background: car.color ? "#000" : "#1a1a26", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 } }, car.photos && car.photos[0] ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color || "#888", size: 32 })),
                        React.createElement("div", { style: { flex: 1, minWidth: 160 } },
                            React.createElement("div", { style: { fontFamily: "serif", fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 3 } }, b.carName),
                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginBottom: 4 } },
                                React.createElement("span", { style: { background: "rgba(96,165,250,.1)", color: "#60a5fa", borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 600 } },
                                    "\uD83D\uDC64 ",
                                    b.clientName),
                                cl.coverage && React.createElement("span", { style: { background: { full: "rgba(0,229,160,.08)", partial: "rgba(245,166,35,.08)", none: "rgba(224,92,92,.08)" }[cl.coverage], color: { full: "#00e5a0", partial: "#f5a623", none: "#e05c5c" }[cl.coverage], borderRadius: 20, padding: "2px 8px", fontSize: 10, fontWeight: 600 } }, cl.coverage === "full" ? "✅ Full Coverage" : cl.coverage === "partial" ? "⚠️ Partial" : "❌ No Coverage"),
                                cl.flag === "police_inquiry" && React.createElement("span", { style: { background: "rgba(224,92,92,.1)", color: "#e05c5c", borderRadius: 20, padding: "2px 8px", fontSize: 10, fontWeight: 600 } }, "\u26A0\uFE0F Flag")),
                            React.createElement("div", { style: { color: "#555", fontSize: 11 } },
                                b.start,
                                " \u2192 ",
                                b.end,
                                " \u00B7 ",
                                b.days,
                                "d"),
                            b.notes && React.createElement("div", { style: { color: "#888", fontSize: 11, fontStyle: "italic", marginTop: 2 } },
                                "\uD83D\uDCDD ",
                                b.notes)),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end", flexShrink: 0 } },
                            React.createElement("div", { style: { textAlign: "right" } },
                                React.createElement("div", { style: { color: "#f5a623", fontFamily: "serif", fontSize: 16, fontWeight: 800 } },
                                    money(b.sellPrice),
                                    React.createElement("span", { style: { color: "#555", fontSize: 9, fontWeight: 400 } }, "/d")),
                                React.createElement("div", { style: { color: "#00e5a0", fontSize: 11 } },
                                    "+",
                                    money(b.margin),
                                    " margin")),
                            b.status === "active" && React.createElement("div", { style: { background: uColor + "0d", border: "1px solid " + uColor + "33", borderRadius: 7, padding: "4px 9px", textAlign: "right" } },
                                React.createElement("div", { style: { color: uColor, fontSize: 11, fontWeight: 700 } }, d === null ? "—" : d < 0 ? Math.abs(d) + "d overdue" : d === 0 ? "Today" : d + "d left")),
                            b.status === "active" && React.createElement("button", { onClick: () => setExtModal(b), style: { background: "rgba(245,166,35,.08)", border: "1px solid rgba(245,166,35,.2)", borderRadius: 8, color: "#f5a623", fontSize: 11, fontWeight: 700, padding: "5px 10px", cursor: "pointer" } }, "\uD83D\uDCC5 Extend"),
                            b.status === "completed" && React.createElement("span", { style: { background: "rgba(0,229,160,.08)", color: "#00e5a0", borderRadius: 20, padding: "3px 9px", fontSize: 10, fontWeight: 600 } }, "\u2713 Done")))));
            }),
            filtered.length === 0 && React.createElement("div", { style: { color: "#444", textAlign: "center", padding: "40px", fontSize: 13 } },
                "No ",
                filter,
                " bookings.")),
        extModal && React.createElement(ExtendModal, { booking: extModal, car: cars.find(c => c.id === extModal.carId) || {}, onSave: (newEnd, newDays) => extend(extModal, newEnd, newDays), onClose: () => setExtModal(null) })));
}
// ── RETURNS TAB ───────────────────────────────────────────────────────────────
function ReturnsTab({ cars, bookings }) {
    const active = cars.filter(c => c.status === "rented" && c.returnDT).sort((a, b) => new Date(a.returnDT) - new Date(b.returnDT));
    return (React.createElement("div", { style: { padding: "20px 22px" } },
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 8, marginBottom: 16 } }, [{ l: "Active Rentals", v: active.length, c: "#f5a623" }, { l: "Due Today", v: active.filter(c => dl(c.returnDT) === 0).length, c: "#f5a623" }, { l: "Overdue", v: active.filter(c => (dl(c.returnDT) || 1) < 0).length, c: "#e05c5c" }, { l: "Due This Week", v: active.filter(c => { const d2 = dl(c.returnDT); return d2 !== null && d2 >= 0 && d2 <= 7; }).length, c: "#00e5a0" }].map(s => (React.createElement("div", { key: s.l, className: "card", style: { padding: "10px 12px" } },
            React.createElement("div", { style: { color: s.c, fontFamily: "serif", fontSize: 19, fontWeight: 800, lineHeight: 1, marginBottom: 2 } }, s.v),
            React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: .7 } }, s.l))))),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 9 } },
            active.map(car => {
                const d = dl(car.returnDT);
                const uColor = uc(d);
                const ph = car.photos && car.photos[0];
                const booking = bookings.find(b => b.carId === car.id && b.status === "active");
                return (React.createElement("div", { key: car.id, className: "card", style: { padding: "13px 16px", border: "1px solid " + uColor + "22" } },
                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } },
                        React.createElement("div", { style: { width: 42, height: 42, borderRadius: 9, background: ph ? "#000" : car.color + "15", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 } }, ph ? React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color, size: 30 })),
                        React.createElement("div", { style: { flex: 1 } },
                            React.createElement("div", { style: { fontFamily: "serif", fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 2 } }, car.name),
                            React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } },
                                car.renterName && React.createElement("span", { style: { color: "#888", fontSize: 11 } },
                                    "\uD83D\uDC64 ",
                                    car.renterName),
                                car.renterPhone && React.createElement("a", { href: "tel:" + car.renterPhone, style: { color: "#60a5fa", fontSize: 11, textDecoration: "none" } },
                                    "\uD83D\uDCDE ",
                                    car.renterPhone))),
                        React.createElement("div", { style: { textAlign: "right", flexShrink: 0 } },
                            React.createElement("div", { style: { color: uColor, fontFamily: "serif", fontSize: 17, fontWeight: 800 } }, d === null ? "—" : d < 0 ? Math.abs(d) + "d late" : d === 0 ? "TODAY" : d + "d"),
                            React.createElement("div", { style: { color: "#555", fontSize: 11 } }, fmt(car.returnDT)),
                            booking && React.createElement("div", { style: { color: "#00e5a0", fontSize: 10, marginTop: 1 } },
                                "+",
                                money(booking.margin),
                                " margin"))),
                    d !== null && d <= 0 && React.createElement("div", { style: { marginTop: 9, background: d === 0 ? "rgba(245,166,35,.07)" : "rgba(224,92,92,.07)", border: "1px solid " + (d === 0 ? "rgba(245,166,35,.2)" : "rgba(224,92,92,.2)"), borderRadius: 8, padding: "7px 11px", display: "flex", justifyContent: "space-between", alignItems: "center" } },
                        React.createElement("span", { style: { color: uColor, fontWeight: 700, fontSize: 12 } }, d === 0 ? "⏰ Due today" : "🚨 " + Math.abs(d) + "d overdue"),
                        car.renterPhone && React.createElement("a", { href: "tel:" + car.renterPhone, style: { background: d === 0 ? "rgba(245,166,35,.12)" : "rgba(224,92,92,.1)", border: "1px solid " + (d === 0 ? "rgba(245,166,35,.25)" : "rgba(224,92,92,.25)"), borderRadius: 7, color: uColor, fontSize: 11, fontWeight: 700, padding: "4px 11px", textDecoration: "none" } }, "Call"))));
            }),
            active.length === 0 && React.createElement("div", { style: { color: "#444", textAlign: "center", padding: "40px", fontSize: 13 } }, "No active rentals."))));
}
// ── EARNINGS TAB ──────────────────────────────────────────────────────────────
function EarningsTab({ bookings, porterJobs }) {
    const completed = bookings.filter(b => b.status === "completed");
    const active = bookings.filter(b => b.status === "active");
    const tRev = completed.reduce((a, b) => a + b.sellPrice * b.days, 0);
    const tMargin = completed.reduce((a, b) => a + b.margin, 0);
    const pending = active.reduce((a, b) => a + b.sellPrice * b.days, 0);
    const porterCost = porterJobs.length * 30;
    const net = tMargin - porterCost;
    const bars = [{ m: "Mar", v: 450 }, { m: "Apr", v: 200 }, { m: "May", v: tMargin || 0 }];
    const bMax = Math.max(...bars.map(b => b.v), 1);
    return (React.createElement("div", { style: { padding: "20px 22px" } },
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(145px,1fr))", gap: 9, marginBottom: 18 } }, [{ i: "💰", l: "Revenue", v: money(tRev), c: "#f5a623", s: "Completed" }, { i: "📈", l: "Margin", v: money(tMargin), c: "#00e5a0", s: "You kept" }, { i: "⏳", l: "Pending", v: money(pending), c: "#f5a623", s: "Active" }, { i: "🔑", l: "Porter Fees", v: money(porterCost), c: "#e05c5c", s: porterJobs.length + " jobs" }, { i: "💵", l: "Net Profit", v: money(net), c: net >= 0 ? "#00e5a0" : "#e05c5c", s: "After fees" }].map(s => (React.createElement("div", { key: s.l, className: "card", style: { padding: "12px 14px" } },
            React.createElement("div", { style: { fontSize: 16, marginBottom: 4 } }, s.i),
            React.createElement("div", { style: { color: s.c, fontFamily: "serif", fontSize: 18, fontWeight: 800, lineHeight: 1, marginBottom: 2 } }, s.v),
            React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: .7, marginBottom: 1 } }, s.l),
            React.createElement("div", { style: { color: "#444", fontSize: 10 } }, s.s))))),
        React.createElement("div", { className: "card", style: { padding: "16px 18px", marginBottom: 12 } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 12 } },
                React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 13, fontFamily: "serif" } }, "Monthly Margin"),
                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 14, fontFamily: "serif" } }, money(bars[bars.length - 1].v))),
            React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "flex-end", height: 80 } }, bars.map((b, i) => { const h = Math.round(b.v / bMax * 76); const cur = i === bars.length - 1; return (React.createElement("div", { key: b.m, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 } },
                React.createElement("div", { style: { fontSize: 9, color: cur ? "#00e5a0" : "#555" } }, money(b.v)),
                React.createElement("div", { style: { width: "100%", height: h + "px", background: cur ? "linear-gradient(180deg,#00e5a0,#00b8d9)" : "rgba(255,255,255,.08)", borderRadius: "4px 4px 0 0", minHeight: 3 } }),
                React.createElement("div", { style: { fontSize: 9, color: cur ? "#00e5a0" : "#444" } }, b.m))); }))),
        React.createElement("div", { className: "card", style: { padding: "14px 16px" } },
            React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 } }, "Booking History"),
            [...bookings].reverse().map(b => (React.createElement("div", { key: b.id, style: { display: "flex", alignItems: "center", gap: 9, padding: "8px 0", borderBottom: "1px solid #131320" } },
                React.createElement("div", { style: { flex: 1 } },
                    React.createElement("div", { style: { color: "#fff", fontWeight: 600, fontSize: 12 } }, b.carName),
                    React.createElement("div", { style: { color: "#555", fontSize: 10, marginTop: 1 } },
                        b.clientName,
                        " \u00B7 ",
                        b.start,
                        "\u2192",
                        b.end,
                        " \u00B7 ",
                        b.days,
                        "d")),
                React.createElement("div", { style: { textAlign: "right", flexShrink: 0 } },
                    React.createElement("div", { style: { color: "#f5a623", fontSize: 12, fontWeight: 700 } },
                        money(b.sellPrice),
                        "/d"),
                    React.createElement("div", { style: { color: "#00e5a0", fontSize: 10 } },
                        "+",
                        money(b.margin))),
                React.createElement("span", { style: { background: b.status === "active" ? "rgba(245,166,35,.08)" : "rgba(0,229,160,.08)", color: b.status === "active" ? "#f5a623" : "#00e5a0", borderRadius: 20, padding: "2px 8px", fontSize: 9, fontWeight: 600, flexShrink: 0 } }, b.status)))))));
}
// ── CLIENTS TAB ───────────────────────────────────────────────────────────────
function ClientsTab({ clients, setClients, bookings }) {
    const [form, setForm] = useState(null);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState("");
    const [showTinder, setShowTinder] = useState(false);
    const blank = { name: "", phone: "", email: "", address: "", dob: "", license: "", coverage: "", insurer: "", policyNo: "", notes: "", flag: "" };
    function save(f) { if (editId !== null)
        setClients(p => p.map(c => c.id === editId ? Object.assign(Object.assign({}, c), f) : c));
    else
        setClients(p => [...p, Object.assign(Object.assign({}, f), { id: Date.now() })]); setForm(null); setEditId(null); }
    function score(cl) { const recs = bookings.filter(b => b.clientId === cl.id); const m = recs.reduce((a, b) => a + b.margin, 0); return { count: recs.length, margin: m, score: Math.min(100, Math.round(recs.length * 20 + Math.min(m / 20, 40) + (cl.flag ? -40 : 0) + (cl.coverage === "full" ? 10 : cl.coverage === "none" ? -15 : 0))) }; }
    const filtered = clients.filter(cl => !search || cl.name.toLowerCase().includes(search.toLowerCase()) || cl.phone.includes(search));
    if (showTinder)
        return React.createElement(TinderClientFlow, { onSave: c => { setClients(p => [...p, c]); setShowTinder(false); }, onClose: () => setShowTinder(false), onSendLink: () => setShowTinder(false) });
    return (React.createElement("div", { style: { padding: "20px 22px" } },
        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 9 } },
            React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 20, fontWeight: 700 } },
                "Clients ",
                React.createElement("span", { style: { color: "#444", fontSize: 13, fontFamily: "sans-serif", fontWeight: 400 } },
                    "(",
                    clients.length,
                    ")")),
            React.createElement("button", { onClick: () => setShowTinder(true), style: { background: "linear-gradient(135deg,#60a5fa,#3b82f6)", border: "none", borderRadius: 10, color: "#fff", fontWeight: 800, fontSize: 12, padding: "9px 16px", cursor: "pointer" } }, "+ Add Client")),
        React.createElement("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "Search clients\u2026", style: Object.assign(Object.assign({}, INP), { marginBottom: 14, maxWidth: 300 }) }),
        form && React.createElement("div", { className: "card", style: { padding: "16px 18px", marginBottom: 12, border: "1px solid rgba(96,165,250,.2)" } },
            React.createElement("div", { style: { color: "#60a5fa", fontWeight: 700, fontSize: 13, marginBottom: 10 } }, editId !== null ? "Edit Client" : "Quick Add"),
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 9 } }, [["Name", "name", "text"], ["Phone", "phone", "tel"], ["Email", "email", "email"], ["License", "license", "text"], ["DOB", "dob", "date"], ["Insurer", "insurer", "text"]].map(([l, k, t]) => (React.createElement("div", { key: k },
                React.createElement("label", { style: LBL }, l),
                React.createElement("input", { type: t, value: form[k] || "", onChange: e => setForm(p => (Object.assign(Object.assign({}, p), { [k]: e.target.value }))), style: INP }))))),
            React.createElement("div", { style: { marginBottom: 9 } },
                React.createElement("label", { style: LBL }, "Coverage"),
                React.createElement("select", { value: form.coverage || "", onChange: e => setForm(p => (Object.assign(Object.assign({}, p), { coverage: e.target.value }))), style: INP },
                    React.createElement("option", { value: "" }, "Select\u2026"),
                    React.createElement("option", { value: "full" }, "\u2705 Full Coverage"),
                    React.createElement("option", { value: "partial" }, "\u26A0\uFE0F Partial"),
                    React.createElement("option", { value: "none" }, "\u274C None"))),
            React.createElement("div", { style: { marginBottom: 9 } },
                React.createElement("label", { style: LBL }, "Flag"),
                React.createElement("select", { value: form.flag || "", onChange: e => setForm(p => (Object.assign(Object.assign({}, p), { flag: e.target.value }))), style: INP },
                    React.createElement("option", { value: "" }, "None"),
                    React.createElement("option", { value: "police_inquiry" }, "\u26A0\uFE0F Police Inquiry"),
                    React.createElement("option", { value: "vip" }, "\u2B50 VIP"),
                    React.createElement("option", { value: "do_not_rent" }, "\uD83D\uDEAB Do Not Rent"))),
            React.createElement("div", { style: { marginBottom: 12 } },
                React.createElement("label", { style: LBL }, "Notes"),
                React.createElement("textarea", { value: form.notes || "", onChange: e => setForm(p => (Object.assign(Object.assign({}, p), { notes: e.target.value }))), rows: 2, style: Object.assign(Object.assign({}, INP), { resize: "vertical" }) })),
            React.createElement("div", { style: { display: "flex", gap: 8 } },
                React.createElement("button", { onClick: () => save(form), style: { flex: 2, background: "linear-gradient(135deg,#60a5fa,#3b82f6)", border: "none", borderRadius: 10, color: "#fff", fontWeight: 800, fontSize: 13, padding: "11px", cursor: "pointer" } }, "Save"),
                React.createElement("button", { onClick: () => { setForm(null); setEditId(null); }, style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 10, color: "#888", fontSize: 13, padding: "11px", cursor: "pointer" } }, "Cancel"))),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 9 } }, filtered.map(cl => {
            const st = score(cl);
            const sc = st.score;
            const scC = sc >= 70 ? "#00e5a0" : sc >= 40 ? "#f5a623" : "#e05c5c";
            const coverageC = { full: "#00e5a0", partial: "#f5a623", none: "#e05c5c", "": "#555" }[cl.coverage];
            const flagC = { police_inquiry: "#e05c5c", vip: "#f5c518", do_not_rent: "#e05c5c", "": "" }[cl.flag];
            return (React.createElement("div", { key: cl.id, className: "card", style: { padding: "13px 16px", border: "1px solid " + (cl.flag === "police_inquiry" || cl.flag === "do_not_rent" ? "rgba(224,92,92,.3)" : "#1e1e2e") } },
                React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 10, flexWrap: "wrap" } },
                    React.createElement("div", { style: { width: 40, height: 40, borderRadius: 10, background: "linear-gradient(135deg,rgba(96,165,250,.15),rgba(59,130,246,.08))", border: "1px solid rgba(96,165,250,.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 } }, "\uD83D\uDC64"),
                    React.createElement("div", { style: { flex: 1, minWidth: 140 } },
                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginBottom: 2 } },
                            React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 14, fontWeight: 700 } }, cl.name),
                            cl.flag && flagC && React.createElement("span", { style: { background: flagC + "18", color: flagC, borderRadius: 20, padding: "1px 7px", fontSize: 9, fontWeight: 700 } }, cl.flag === "police_inquiry" ? "⚠️ Police" : cl.flag === "vip" ? "⭐ VIP" : "🚫 DNR")),
                        React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 3 } },
                            React.createElement("a", { href: "tel:" + cl.phone, style: { color: "#60a5fa", fontSize: 11, textDecoration: "none", fontWeight: 600 } },
                                "\uD83D\uDCDE ",
                                cl.phone),
                            cl.coverage && React.createElement("span", { style: { color: coverageC, fontSize: 11, fontWeight: 600 } }, cl.coverage === "full" ? "✅ Full" : cl.coverage === "partial" ? "⚠️ Partial" : "❌ No Coverage")),
                        cl.license && React.createElement("div", { style: { color: "#555", fontSize: 10, marginBottom: 1 } },
                            "\uD83E\uDEAA ",
                            cl.license,
                            cl.dob && " · " + cl.dob),
                        cl.insurer && React.createElement("div", { style: { color: "#444", fontSize: 10 } },
                            "\uD83C\uDFE2 ",
                            cl.insurer,
                            cl.policyNo && " · " + cl.policyNo),
                        cl.notes && React.createElement("div", { style: { color: "#666", fontSize: 10, fontStyle: "italic", marginTop: 2 } },
                            "\uD83D\uDCAC ",
                            cl.notes),
                        React.createElement("div", { style: { display: "flex", gap: 5, marginTop: 7, flexWrap: "wrap" } }, [{ l: "Bookings", v: st.count, c: "#60a5fa" }, { l: "Margin", v: money(st.margin), c: "#00e5a0" }, { l: "Score", v: sc + "/100", c: scC }].map(s => (React.createElement("div", { key: s.l, style: { background: "#13141f", borderRadius: 6, padding: "4px 8px" } },
                            React.createElement("div", { style: { color: s.c, fontFamily: "serif", fontSize: 12, fontWeight: 800, lineHeight: 1, marginBottom: 1 } }, s.v),
                            React.createElement("div", { style: { color: "#444", fontSize: 7, textTransform: "uppercase" } }, s.l)))))),
                    React.createElement("div", { style: { display: "flex", gap: 6, flexShrink: 0 } },
                        React.createElement("button", { onClick: () => { setForm(Object.assign({}, cl)); setEditId(cl.id); }, style: { background: "rgba(255,255,255,.04)", border: "1px solid #2a2a3a", borderRadius: 7, color: "#888", fontSize: 10, fontWeight: 600, padding: "5px 9px", cursor: "pointer" } }, "Edit"),
                        React.createElement("button", { onClick: () => setClients(p => p.filter(x => x.id !== cl.id)), style: { background: "rgba(224,92,92,.06)", border: "1px solid rgba(224,92,92,.2)", borderRadius: 7, color: "#e05c5c", fontSize: 10, fontWeight: 600, padding: "5px 9px", cursor: "pointer" } }, "Del")))));
        }))));
}
// ── APP ───────────────────────────────────────────────────────────────────────
function App() {
    const [tab, setTab] = useState("fleet");
    const [cars, setCars] = usePersisted("fc_cars", FLEET);
    const [prices, setPrices] = usePersisted("fc_prices", () => { const m = {}; FLEET.forEach(c => { m[c.id] = c.broRate + 80; }); return m; });
    const [bookings, setBookings] = usePersisted("fc_bookings", BOOKINGS_INIT);
    const [clients, setClients] = usePersisted("fc_clients", CLIENTS_INIT);
    const [porterJobs, setPorterJobs] = usePersisted("fc_jobs", []);
    const [bookingCar, setBookingCar] = useState(null);
    const avail = cars.filter(c => c.status === "available").length;
    const active = bookings.filter(b => b.status === "active").length;
    const today = cars.filter(c => c.returnDT && dl(c.returnDT) === 0).length;
    const pendingMargin = bookings.filter(b => b.status === "active").reduce((a, b) => a + b.margin, 0);
    function dispatchPorter(car, d) {
        const job = Object.assign(Object.assign({ id: Date.now(), carId: car.id, carName: car.name }, d), { status: "pending", porterPay: 30, brokerName: "Broker Portal", brokerPhone: "", inspection: null, contract: null, licenseVerified: false, facePhoto: null, mileageOut: car.mileage || 0, mileageIn: null });
        setPorterJobs(p => [...p, job]);
    }
    function createBooking(f) {
        if (f.newClient)
            setClients(p => [...p, Object.assign(Object.assign({}, f.newClient), { id: f.newClient.id || Date.now() })]);
        const bookingId = Date.now();
        setBookings(p => [...p, { id: bookingId, carId: f.carId, carName: f.carName, clientId: f.clientId, clientName: f.clientName, start: f.start, end: f.end, days: f.days, sellPrice: f.sellPrice, cost: f.cost, margin: f.margin, status: "active", porterJob: null, notes: f.notes }]);
        // Update car status in shared store
        setCars(p => p.map(c => c.id === f.carId ? Object.assign(Object.assign({}, c), { status: "rented", renterName: f.clientName, renterType: "broker", rentStart: f.start, rentEnd: f.end, returnDT: f.end + "T12:00" }) : c));
        // Add to shared history
        FC.pushHistory({ id: bookingId, carId: f.carId, carName: f.carName, clientId: f.clientId, renterName: f.clientName, renterPhone: "", renterEmail: "", renterType: "broker", start: f.start, end: f.end, amount: f.sellPrice * f.days, days: f.days, status: "active", signed: false, extended: false, source: "broker" });
        setBookingCar(null);
    }
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#08090e", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#fff" } },
        React.createElement("style", null, CSS),
        React.createElement("div", { style: { height: 52, borderBottom: "1px solid #131320", background: "#0a0b11", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 22px", position: "sticky", top: 0, zIndex: 50 } },
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 9 } },
                React.createElement("span", { style: { fontSize: 9, letterSpacing: 3, color: "#f5a623", textTransform: "uppercase", fontWeight: 600 } }, "Fleet Command"),
                React.createElement("span", { style: { color: "#222" } }, "\u00B7"),
                React.createElement("span", { style: { background: "rgba(245,166,35,.15)", border: "1px solid rgba(245,166,35,.3)", borderRadius: 20, padding: "2px 11px", color: "#f5a623", fontSize: 11, fontWeight: 700 } }, "\uD83E\uDD1D Broker")),
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
                today > 0 && React.createElement("span", { style: { background: "rgba(245,166,35,.1)", border: "1px solid rgba(245,166,35,.2)", borderRadius: 20, padding: "2px 10px", color: "#f5a623", fontSize: 11, fontWeight: 600 } },
                    "\u23F0 ",
                    today,
                    " due today"),
                React.createElement("span", { style: { color: "#555", fontSize: 11 } },
                    "Pending margin: ",
                    React.createElement("span", { style: { color: "#00e5a0", fontWeight: 700 } }, money(pendingMargin))))),
        React.createElement("div", { style: { background: "#0a0b11", borderBottom: "1px solid #131320", padding: "8px 22px", display: "flex", gap: 16, overflowX: "auto" } }, [{ l: "Available", v: avail, c: "#00e5a0" }, { l: "Active Bookings", v: active, c: "#f5a623" }, { l: "Clients", v: clients.length, c: "#60a5fa" }, { l: "Porter Jobs", v: porterJobs.length, c: "#a78bfa" }, { l: "Total Margin", v: money(bookings.reduce((a, b) => a + b.margin, 0)), c: "#00e5a0" }].map(s => (React.createElement("div", { key: s.l, style: { flexShrink: 0, display: "flex", alignItems: "center", gap: 5 } },
            React.createElement("span", { style: { color: s.c, fontFamily: "serif", fontSize: 14, fontWeight: 800 } }, s.v),
            React.createElement("span", { style: { color: "#444", fontSize: 9, textTransform: "uppercase", letterSpacing: .7 } }, s.l))))),
        React.createElement("div", { style: { borderBottom: "1px solid #131320", padding: "0 22px", display: "flex", gap: 0, overflowX: "auto" } }, [["fleet", "🚗 Fleet"], ["bookings", "📋 Bookings"], ["returns", "🔄 Returns"], ["earnings", "💰 Earnings"], ["clients", "👥 Clients"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "transparent", border: "none", borderBottom: "2px solid " + (tab === k ? "#f5a623" : "transparent"), color: tab === k ? "#f5a623" : "#555", fontWeight: tab === k ? 700 : 400, fontSize: 13, padding: "12px 15px", cursor: "pointer", whiteSpace: "nowrap", transition: "all .15s" } }, l)))),
        tab === "fleet" && React.createElement(FleetTab, { cars: cars, clients: clients, prices: prices, setPrices: setPrices, onBook: car => setBookingCar(car), onDispatch: dispatchPorter }),
        tab === "bookings" && React.createElement(BookingsTab, { bookings: bookings, setBookings: setBookings, cars: cars, clients: clients }),
        tab === "returns" && React.createElement(ReturnsTab, { cars: cars, bookings: bookings }),
        tab === "earnings" && React.createElement(EarningsTab, { bookings: bookings, porterJobs: porterJobs }),
        tab === "clients" && React.createElement(ClientsTab, { clients: clients, setClients: setClients, bookings: bookings }),
        bookingCar && React.createElement(BookingFlow, { car: bookingCar, clients: clients, onSave: createBooking, onClose: () => setBookingCar(null) })));
}

const _root = ReactDOM.createRoot(document.getElementById("root"));
_root.render(React.createElement(App));

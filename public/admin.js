"use strict";
const { useState, useRef, useEffect, useCallback, useMemo } = React;
// ── SHARED DATA ───────────────────────────────────────────────────────────────
const TODAY = "2026-05-20";
const CARS_INIT = []
const CLIENTS_INIT = []
const HISTORY_INIT = []
const EXPENSES_INIT = []
const PJOBS_INIT = []
const STATUS_META = { available: { label: "Available", color: "#00e5a0", bg: "rgba(0,229,160,.12)" }, rented: { label: "Rented", color: "#f5a623", bg: "rgba(245,166,35,.12)" }, maintenance: { label: "In Repair", color: "#e05c5c", bg: "rgba(224,92,92,.12)" } };
const EXP_CATS = { repair: "🔧 Repair", detailing: "✨ Detail", maintenance: "🛠 Maint", insurance: "🛡 Insurance", fuel: "⛽ Fuel", other: "📦 Other" };
const EXP_COLORS = { repair: "#e05c5c", detailing: "#a78bfa", maintenance: "#f5a623", insurance: "#60a5fa", fuel: "#00e5a0", other: "#888" };
const PALETTE = [{ name: "Crystal White", hex: "#f0f0ee" }, { name: "Pearl Black", hex: "#111111" }, { name: "Midnight Blue", hex: "#0a1628" }, { name: "Obsidian Grey", hex: "#2b2b2b" }, { name: "Silver", hex: "#888888" }, { name: "Oro Gold", hex: "#c8a84b" }, { name: "Crimson Red", hex: "#8b1a1a" }, { name: "Burgundy", hex: "#4a1a2a" }, { name: "Champagne", hex: "#c8b88a" }, { name: "Forest Green", hex: "#1a3a1a" }];
const CATS = ["Super SUV", "Performance SUV", "Full-Size Luxury SUV", "Ultra-Luxury Sedan", "Sports Car", "Exotic", "Convertible"];
const FEATS = ["Heated Seats", "Cooled Seats", "Panoramic Roof", "Apple CarPlay", "Android Auto", "Night Vision", "360 Camera", "Head-Up Display", "Massage Seats", "Premium Sound", "AWD", "Sport Exhaust", "Carbon Fiber Trim", "Remote Start", "Tinted Windows"];
// ── HELPERS ───────────────────────────────────────────────────────────────────
const fmt = (dt) => { if (!dt)
    return "—"; const d = new Date(dt); return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); };
const dl = (dt) => { if (!dt)
    return null; return Math.round((new Date(dt.split("T")[0]) - new Date(TODAY)) / 86400000); };
const uc = (d) => { if (d === null)
    return "#555"; if (d < 0)
    return "#e05c5c"; if (d === 0)
    return "#f5a623"; if (d <= 2)
    return "#ffd166"; return "#00e5a0"; };
const money = (n) => "$" + Math.round(n).toLocaleString();
const pct = (a, b) => b > 0 ? Math.round(a / b * 100) : 0;
// ── STYLES ────────────────────────────────────────────────────────────────────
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
const CSS = `*{box-sizing:border-box}body{margin:0}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#2a2a3a;border-radius:3px}.card{background:#0f1117;border:1px solid #1e1e2e;border-radius:16px;overflow:hidden}.ch{transition:transform .2s,box-shadow .2s}.ch:hover{transform:translateY(-2px);box-shadow:0 8px 32px rgba(0,0,0,.4)}.pdel{opacity:0;transition:opacity .15s}.pslot:hover .pdel{opacity:1!important}input[type=range]{-webkit-appearance:none;height:5px;border-radius:3px;background:rgba(255,255,255,.1);outline:none;width:100%}input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:#00e5a0;cursor:pointer}select option{background:#1a1a26}`;
const INP = { width: "100%", background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: 9, color: "#fff", padding: "9px 12px", fontSize: 13, outline: "none", boxSizing: "border-box" };
const LBL = { color: "#555", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 5 };
// ── CAR SVG ───────────────────────────────────────────────────────────────────
function CarSVG({ color, size = 72 }) { return (React.createElement("svg", { viewBox: "0 0 80 40", width: size, height: size * .5 },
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
function Tag({ s }) { const m = STATUS_META[s]; return React.createElement("span", { style: { background: m.bg, color: m.color, border: "1px solid " + (m.color) + "44", borderRadius: 20, padding: "3px 11px", fontSize: 11, fontWeight: 600 } }, m.label); }
function Stat({ icon, label, value, sub, color = "#00e5a0", small }) {
    return (React.createElement("div", { className: "card", style: { padding: small ? "12px 14px" : "16px 18px" } },
        React.createElement("div", { style: { fontSize: small ? 16 : 20, marginBottom: 6 } }, icon),
        React.createElement("div", { style: { color, fontFamily: "serif", fontSize: small ? 18 : 24, fontWeight: 800, lineHeight: 1, marginBottom: 3 } }, value),
        React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: sub ? 2 : 0 } }, label),
        sub && React.createElement("div", { style: { color: "#555", fontSize: 10 } }, sub)));
}
// ── EDIT MODAL ────────────────────────────────────────────────────────────────
function EditModal({ car, onClose, onSave, onDelete }) {
    const [f, setF] = useState(Object.assign({}, car));
    const photoRef = useRef();
    const S = (k, v) => setF(p => (Object.assign(Object.assign({}, p), { [k]: v })));
    const addPics = files => Array.from(files).forEach(file => { const r = new FileReader(); r.onload = e => setF(p => (Object.assign(Object.assign({}, p), { photos: [...(p.photos || []), e.target.result].slice(0, 9) }))); r.readAsDataURL(file); });
    const photos = f.photos || [];
    return (React.createElement("div", { onClick: onClose, style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, backdropFilter: "blur(8px)", padding: 16 } },
        React.createElement("div", { onClick: e => e.stopPropagation(), className: "card", style: { width: 480, maxWidth: "95vw", maxHeight: "92vh", overflowY: "auto", padding: "22px 20px" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 17, fontWeight: 700, color: "#fff" } }, car.name),
                    React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 2 } }, "Edit vehicle details")),
                React.createElement("button", { onClick: onClose, style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#aaa", fontSize: 13, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" } }, "\u2715")),
            React.createElement("div", { style: { marginBottom: 14 } },
                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 } },
                    React.createElement("label", { style: LBL },
                        "Photos (",
                        photos.length,
                        "/9)"),
                    React.createElement("button", { onClick: () => photoRef.current.click(), style: { background: "rgba(0,229,160,.1)", border: "1px solid rgba(0,229,160,.25)", borderRadius: 7, color: "#00e5a0", fontSize: 11, fontWeight: 600, padding: "4px 11px", cursor: "pointer" } }, "+ Upload")),
                React.createElement("input", { ref: photoRef, type: "file", accept: "image/*", multiple: true, style: { display: "none" }, onChange: e => addPics(e.target.files) }),
                photos.length === 0 ? React.createElement("div", { onClick: () => photoRef.current.click(), style: { border: "1.5px dashed rgba(255,255,255,.1)", borderRadius: 10, padding: "16px", textAlign: "center", cursor: "pointer", color: "#444", fontSize: 12 } },
                    React.createElement("div", { style: { fontSize: 24, marginBottom: 3 } }, "\uD83D\uDCF7"),
                    "Tap to upload photos")
                    : React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 7 } },
                        photos.map((ph, i) => (React.createElement("div", { key: i, className: "pslot", style: { aspectRatio: "4/3", borderRadius: 9, overflow: "hidden", position: "relative" } },
                            React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }),
                            i === 0 && React.createElement("div", { style: { position: "absolute", top: 3, left: 3, background: "#00e5a0", color: "#000", fontSize: 7, fontWeight: 800, borderRadius: 3, padding: "2px 5px" } }, "COVER"),
                            React.createElement("button", { className: "pdel", onClick: () => setF(p => (Object.assign(Object.assign({}, p), { photos: photos.filter((_, j) => j !== i) }))), style: { position: "absolute", top: 3, right: 3, background: "rgba(0,0,0,.75)", border: "none", borderRadius: "50%", color: "#fff", width: 20, height: 20, fontSize: 11, cursor: "pointer", lineHeight: 1 } }, "\u00D7")))),
                        photos.length < 9 && React.createElement("div", { onClick: () => photoRef.current.click(), style: { aspectRatio: "4/3", borderRadius: 9, border: "1.5px dashed rgba(255,255,255,.1)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#444", fontSize: 20 } }, "+"))),
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 } }, [["Public $/day", "pubRate", "number"], ["Broker $/day", "broRate", "number"], ["Mileage", "mileage", "number"], ["Plate", "plate", "text"]].map(([l, k, t]) => { var _a; return (React.createElement("div", { key: k },
                React.createElement("label", { style: LBL }, l),
                React.createElement("input", { type: t, value: (_a = f[k]) !== null && _a !== void 0 ? _a : "", onChange: e => S(k, t === "number" ? +e.target.value : e.target.value), style: INP }))); }),
            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginTop: 16, marginBottom: 8, color: "#00e5a0" } }, "Security Deposit"),
            React.createElement("div", { style: { color: "#555", fontSize: 11, marginBottom: 8 } }, "Refundable deposit collected at delivery."),
            React.createElement("div", { style: { display: "flex", gap: 10 } },
                React.createElement("div", { style: { flex: 1 } },
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 } }, "Deposit Amount ($)"),
                    React.createElement("input", { type: "number", value: f.deposit || "", onChange: e => S("deposit", +e.target.value || 0), placeholder: "e.g. 1500", style: INP })),
                React.createElement("div", { style: { flex: 1 } },
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 } }, "Fuel Policy"),
                    React.createElement("input", { type: "text", value: f.fuelPolicy || "", onChange: e => S("fuelPolicy", e.target.value), placeholder: "Full-to-full", style: INP }))),
            React.createElement("input", { type: "text", value: f.fuelInfo || "", onChange: e => S("fuelInfo", e.target.value), placeholder: "Fuel instructions shown to customer (e.g. Return with full tank. $25 fee if under 3/4.)", style: Object.assign({}, INP, { marginTop: 8 }) })),
            React.createElement("div", { style: { marginBottom: 10 } },
                React.createElement("label", { style: LBL }, "Status"),
            React.createElement("div", { style: { fontWeight: 600, fontSize: 12, color: "#00e5a0", marginBottom: 6, marginTop: 14 } }, "Security Deposit ($)"),
            React.createElement("input", { type: "number", value: f.deposit || "", onChange: e => S("deposit", +e.target.value || 0), placeholder: "e.g. 1500", style: INP }),
            React.createElement("div", { style: { fontWeight: 600, fontSize: 12, marginBottom: 6, marginTop: 10 } }, "Fuel Policy"),
            React.createElement("input", { type: "text", value: f.fuelPolicy || "", onChange: e => S("fuelPolicy", e.target.value), placeholder: "Full-to-full", style: INP }),
            React.createElement("input", { type: "text", value: f.fuelInfo || "", onChange: e => S("fuelInfo", e.target.value), placeholder: "Fuel instructions for customer...", style: Object.assign({}, INP, { marginTop: 6 }) }),
                React.createElement("select", { value: f.status, onChange: e => S("status", e.target.value), style: INP },
                    React.createElement("option", { value: "available" }, "Available"),
                    React.createElement("option", { value: "rented" }, "Rented"),
                    React.createElement("option", { value: "maintenance" }, "In Repair"))),
            f.status === "maintenance" && React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 } },
                React.createElement("div", null,
                    React.createElement("label", { style: LBL }, "Repair Reason"),
                    React.createElement("input", { value: f.reason || "", onChange: e => S("reason", e.target.value), style: INP })),
                React.createElement("div", null,
                    React.createElement("label", { style: LBL }, "Est. Ready"),
                    React.createElement("input", { type: "datetime-local", value: f.returnDT || "", onChange: e => S("returnDT", e.target.value), style: INP }))),
            f.status === "rented" && React.createElement(React.Fragment, null,
                React.createElement("div", { style: { marginBottom: 10 } },
                    React.createElement("label", { style: LBL }, "Renter Type"),
                    React.createElement("div", { style: { display: "flex", gap: 7 } }, ["public", "broker"].map(t => (React.createElement("button", { key: t, onClick: () => S("renterType", t), style: { flex: 1, padding: "9px", borderRadius: 9, border: "1px solid " + (f.renterType === t ? (t === "broker" ? "#f5a623" : "#00e5a0") : "#2a2a3a"), background: f.renterType === t ? (t === "broker" ? "rgba(245,166,35,.1)" : "rgba(0,229,160,.1)") : "#1a1a26", color: f.renterType === t ? (t === "broker" ? "#f5a623" : "#00e5a0") : "#555", cursor: "pointer", fontWeight: 600, fontSize: 12 } }, t === "broker" ? "🤝 Broker" : "👤 Public"))))),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 } }, [["Renter Name", "renterName", "text"], ["Phone", "renterPhone", "tel"], ["Email", "renterEmail", "email"], ["Return DT", "returnDT", "datetime-local"], ["Rent Start", "rentStart", "date"], ["Rent End", "rentEnd", "date"]].map(([l, k, t]) => (React.createElement("div", { key: k },
                    React.createElement("label", { style: LBL }, l),
                    React.createElement("input", { type: t, value: f[k] || "", onChange: e => S(k, e.target.value), style: INP })))))),
            React.createElement("div", { style: { background: "rgba(167,139,250,.06)", border: "1px solid rgba(167,139,250,.15)", borderRadius: 12, padding: "14px", marginBottom: 10 } },
                React.createElement("div", { style: { color: "#a78bfa", fontWeight: 700, fontSize: 12, marginBottom: 10 } }, "\uD83D\uDCB3 Financing"),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, [["Car Cost ($)", "carCost", "number"], ["Monthly Payment ($)", "monthlyPayment", "number"], ["Payments Made", "paymentsMade", "number"], ["Payment Start", "paymentStart", "date"]].map(([l, k, t]) => (React.createElement("div", { key: k },
                    React.createElement("label", { style: LBL }, l),
                    React.createElement("input", { type: t, value: f[k] || "", onChange: e => S(k, t === "number" ? +e.target.value : e.target.value), style: INP })))))),
            React.createElement("div", { style: { marginBottom: 14 } },
                React.createElement("label", { style: LBL }, "Notes"),
                React.createElement("textarea", { value: f.notes || "", onChange: e => S("notes", e.target.value), rows: 2, style: Object.assign(Object.assign({}, INP), { resize: "vertical" }) })),
            React.createElement("div", { style: { display: "flex", gap: 9 } },
                React.createElement("button", { onClick: () => onSave(f), style: { flex: 2, background: "linear-gradient(135deg,#00e5a0,#00b8d9)", border: "none", borderRadius: 11, color: "#000", fontWeight: 800, fontSize: 14, padding: "13px", cursor: "pointer" } }, "Save Changes"),
                React.createElement("button", { onClick: onClose, style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 11, color: "#888", fontWeight: 600, fontSize: 14, padding: "13px", cursor: "pointer" } }, "Cancel"),
            React.createElement("button", { onClick: function() { if(window.confirm("Delete this vehicle permanently? Cannot be undone.")) { if(typeof onDelete==="function") onDelete(car.id); onClose(); } }, style: { flex: 1, background: "rgba(224,92,92,.08)", border: "1px solid rgba(224,92,92,.25)", borderRadius: 11, color: "#e05c5c", fontSize: 13, fontWeight: 600, padding: "13px", cursor: "pointer" } }, "\uD83D\uDDD1 Delete")))));
}
// ── FLEET TAB ─────────────────────────────────────────────────────────────────
function FleetTab({ cars, setCars, history }) {
    const [filter, setFilter] = useState("all");
    const [editing, setEditing] = useState(null);
    const filtered = filter === "all" ? cars : cars.filter(c => c.status === filter);
    const today = cars.filter(c => c.returnDT && c.returnDT.startsWith(TODAY) && c.status === "rented");
    const avail = cars.filter(c => c.status === "available").length;
    const rented = cars.filter(c => c.status === "rented").length;
    const repair = cars.filter(c => c.status === "maintenance").length;
    return (React.createElement("div", { style: { padding: "20px 24px" } },
        today.length > 0 && React.createElement("div", { style: { background: "rgba(245,166,35,.07)", border: "1px solid rgba(245,166,35,.25)", borderRadius: 12, padding: "12px 18px", marginBottom: 18, display: "flex", alignItems: "center", gap: 12 } },
            React.createElement("span", { style: { fontSize: 22 } }, "\u23F0"),
            React.createElement("div", null,
                React.createElement("div", { style: { color: "#f5a623", fontWeight: 700, fontSize: 13 } }, "Returning Today"),
                React.createElement("div", { style: { color: "#888", fontSize: 12, marginTop: 2 } }, today.map(c => { var _a; return React.createElement("span", { key: c.id, style: { marginRight: 14 } },
                    React.createElement("b", { style: { color: "#fff" } }, c.short),
                    " \u00B7 ", (_a = (c.returnDT || "").split("T")[1]) === null || _a === void 0 ? void 0 :
                    _a.slice(0, 5),
                    " \u00B7 ",
                    c.renterName); })))),
        React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" } }, [{ k: "all", l: "All", v: cars.length, c: "#fff" }, { k: "available", l: "Available", v: avail, c: "#00e5a0" }, { k: "rented", l: "Out", v: rented, c: "#f5a623" }, { k: "maintenance", l: "Repair", v: repair, c: "#e05c5c" }].map(x => (React.createElement("div", { key: x.k, onClick: () => setFilter(x.k), style: { cursor: "pointer", background: filter === x.k ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.02)", border: "1px solid " + (filter === x.k ? x.c : "#1e1e2e"), borderRadius: 10, padding: "7px 16px", display: "flex", alignItems: "center", gap: 7, transition: "all .15s" } },
            React.createElement("span", { style: { color: x.c, fontWeight: 800, fontSize: 15, fontFamily: "serif" } }, x.v),
            React.createElement("span", { style: { color: "#555", fontSize: 11, textTransform: "uppercase", letterSpacing: .8 } }, x.l))))),
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 16 } }, filtered.map(car => {
            const d = dl(car.returnDT);
            const uColor = uc(d);
            const hp = car.photos && car.photos.length > 0;
            const recs = history.filter(h => h.carId === car.id && h.status === "returned");
            const totalEarned = recs.reduce((a, h) => a + h.amount, 0);
            const totalPaid = (car.paymentsMade || 0) * (car.monthlyPayment || 0);
            const coverage = car.monthlyPayment > 0 ? Math.round(car.pubRate * 30 / car.monthlyPayment) : 0;
            return (React.createElement("div", { key: car.id, className: "card ch" },
                React.createElement("div", { style: { height: hp ? 140 : 4, background: hp ? "#000" : "linear-gradient(135deg," + (car.color) + "44," + (car.color) + "11)", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" } },
                    hp ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement("div", { style: { transform: "scale(2)", marginTop: 8 } },
                        React.createElement(CarSVG, { color: car.color, size: 80 })),
                    React.createElement("div", { style: { position: "absolute", top: 10, right: 10 } },
                        React.createElement(Tag, { s: car.status })),
                    hp && React.createElement("div", { style: { position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent,rgba(0,0,0,.7))", padding: "20px 14px 10px" } },
                        React.createElement("div", { style: { fontFamily: "serif", fontSize: 17, fontWeight: 700, color: "#fff" } }, car.name),
                        React.createElement("div", { style: { color: "rgba(255,255,255,.6)", fontSize: 11 } },
                            car.year,
                            " \u00B7 ",
                            car.category))),
                React.createElement("div", { style: { padding: "14px 16px" } },
                    !hp && React.createElement("div", { style: { marginBottom: 12 } },
                        React.createElement("div", { style: { fontFamily: "serif", fontSize: 16, fontWeight: 700, color: "#fff" } }, car.name),
                        React.createElement("div", { style: { color: "#444", fontSize: 11, marginTop: 1 } },
                            car.year,
                            " \u00B7 ",
                            car.category)),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginBottom: 10 } },
                        React.createElement("div", { style: { background: "#13141f", borderRadius: 8, padding: "8px 11px" } },
                            React.createElement("div", { style: { color: "#444", fontSize: 9, textTransform: "uppercase", letterSpacing: .7, marginBottom: 2 } }, "\uD83D\uDC64 Public"),
                            React.createElement("div", { style: { color: "#00e5a0", fontSize: 14, fontWeight: 700 } },
                                "$",
                                car.pubRate,
                                "/d")),
                        React.createElement("div", { style: { background: "#13141f", borderRadius: 8, padding: "8px 11px" } },
                            React.createElement("div", { style: { color: "#444", fontSize: 9, textTransform: "uppercase", letterSpacing: .7, marginBottom: 2 } }, "\uD83E\uDD1D Broker"),
                            React.createElement("div", { style: { color: "#f5a623", fontSize: 14, fontWeight: 700 } },
                                "$",
                                car.broRate,
                                "/d"))),
                    car.returnDT && car.status !== "available" && React.createElement("div", { style: { background: uColor + "0d", border: "1px solid " + (uColor) + "28", borderRadius: 8, padding: "7px 11px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" } },
                        React.createElement("div", null,
                            React.createElement("div", { style: { color: uColor, fontSize: 11, fontWeight: 600 } }, fmt(car.returnDT)),
                            car.renterName && React.createElement("div", { style: { color: "#555", fontSize: 10, marginTop: 1 } },
                                "\uD83D\uDC64 ",
                                car.renterName)),
                        React.createElement("div", { style: { color: uColor, fontSize: 16, fontWeight: 800 } }, d === null ? "—" : d < 0 ? Math.abs(d) + "d late" : d === 0 ? "Today" : d + "d")),
                    car.status === "maintenance" && car.reason && React.createElement("div", { style: { background: "rgba(224,92,92,.06)", border: "1px solid rgba(224,92,92,.15)", borderRadius: 7, padding: "7px 10px", color: "#e05c5c", fontSize: 11, marginBottom: 8 } },
                        "\uD83D\uDD27 ",
                        car.reason),
                    car.carCost > 0 && React.createElement("div", { style: { marginBottom: 10 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4 } },
                            React.createElement("span", { style: { color: "#555", fontSize: 10 } }, "Paid off"),
                            React.createElement("span", { style: { color: "#a78bfa", fontSize: 10, fontWeight: 600 } },
                                money(totalPaid),
                                " / ",
                                money(car.carCost))),
                        React.createElement("div", { style: { height: 4, background: "rgba(255,255,255,.08)", borderRadius: 2, overflow: "hidden" } },
                            React.createElement("div", { style: { height: "100%", width: Math.min(100, pct(totalPaid, car.carCost)) + "%", background: "linear-gradient(90deg,#a78bfa,#7c3aed)", borderRadius: 2 } })),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginTop: 3 } },
                            React.createElement("span", { style: { color: "#444", fontSize: 9 } },
                                Math.min(100, pct(totalPaid, car.carCost)),
                                "% equity"),
                            React.createElement("span", { style: { color: coverage >= 100 ? "#00e5a0" : "#f5a623", fontSize: 9 } },
                                coverage,
                                "% rate coverage"))),
                    React.createElement("button", { onClick: () => setEditing(car), style: { width: "100%", background: "rgba(255,255,255,.04)", border: "1px solid #1e1e2e", borderRadius: 9, color: "#888", fontSize: 12, fontWeight: 600, padding: "9px", cursor: "pointer", transition: "all .15s" } }, "\u270F\uFE0F Edit Vehicle"))));
        })),
        editing && React.createElement(EditModal, { car: editing, onClose: () => setEditing(null), onSave: u => { setCars(p => p.map(c => c.id === u.id ? u : c)); setEditing(null); }, onDelete: function(id) { setCars(p => p.filter(c => c.id !== id)); setEditing(null); } })));
}
// ── FINANCING TAB ─────────────────────────────────────────────────────────────
function FinancingTab({ cars, setCars, history, expenses }) {
    const [editing, setEditing] = useState(null);
    const totalFleetCost = cars.reduce((a, c) => a + (c.carCost || 0), 0);
    const totalPaidAll = cars.reduce((a, c) => a + (c.paymentsMade || 0) * (c.monthlyPayment || 0), 0);
    const totalMonthly = cars.reduce((a, c) => a + (c.monthlyPayment || 0), 0);
    const totalRevenue = history.filter(h => h.status === "returned").reduce((a, h) => a + h.amount, 0);
    const totalExpenses = expenses.reduce((a, e) => a + (+e.amount), 0);
    const netProfit = totalRevenue - totalExpenses;
    const debtRemaining = totalFleetCost - totalPaidAll;
    return (React.createElement("div", { style: { padding: "20px 24px" } },
        React.createElement("div", { style: { marginBottom: 24 } },
            React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#a78bfa", textTransform: "uppercase", fontWeight: 600, marginBottom: 6 } }, "Fleet Financing Overview"),
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 10, marginBottom: 20 } },
                React.createElement(Stat, { icon: "\uD83D\uDCB3", label: "Total Fleet Value", value: money(totalFleetCost), sub: "4 vehicles", color: "#a78bfa" }),
                React.createElement(Stat, { icon: "\u2705", label: "Total Paid In", value: money(totalPaidAll), sub: (Math.round(pct(totalPaidAll, totalFleetCost))) + "% of fleet", color: "#00e5a0" }),
                React.createElement(Stat, { icon: "\uD83D\uDCC9", label: "Remaining Debt", value: money(debtRemaining), sub: "Still owed", color: "#e05c5c" }),
                React.createElement(Stat, { icon: "\uD83D\uDCC5", label: "Monthly Obligations", value: money(totalMonthly), sub: "All 4 cars", color: "#f5a623" }),
                React.createElement(Stat, { icon: "\uD83D\uDCB0", label: "Revenue Earned", value: money(totalRevenue), sub: "Completed rentals", color: "#00e5a0" }),
                React.createElement(Stat, { icon: "\uD83D\uDCCA", label: "Net Profit", value: money(netProfit), sub: "After expenses", color: netProfit >= 0 ? "#00e5a0" : "#e05c5c" })),
            React.createElement("div", { className: "card", style: { padding: "18px 20px", marginBottom: 10 } },
                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 } },
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, "Fleet Paydown Progress"),
                    React.createElement("div", { style: { color: "#a78bfa", fontWeight: 700, fontSize: 14 } },
                        money(totalPaidAll),
                        " / ",
                        money(totalFleetCost))),
                React.createElement("div", { style: { height: 10, background: "rgba(255,255,255,.06)", borderRadius: 5, overflow: "hidden", marginBottom: 6 } },
                    React.createElement("div", { style: { height: "100%", width: Math.min(100, pct(totalPaidAll, totalFleetCost)) + "%", background: "linear-gradient(90deg,#a78bfa,#7c3aed)", borderRadius: 5, transition: "width 1s ease" } })),
                React.createElement("div", { style: { display: "flex", justifyContent: "space-between" } },
                    React.createElement("span", { style: { color: "#555", fontSize: 11 } },
                        pct(totalPaidAll, totalFleetCost),
                        "% equity built"),
                    React.createElement("span", { style: { color: "#555", fontSize: 11 } },
                        money(debtRemaining),
                        " remaining"))),
            React.createElement("div", { className: "card", style: { padding: "16px 20px" } },
                React.createElement("div", { style: { color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 } }, "Monthly Obligations vs Revenue Capacity"),
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" } },
                    React.createElement("div", { style: { flex: 1, minWidth: 200 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 5 } },
                            React.createElement("span", { style: { color: "#ccc", fontSize: 12 } }, "Monthly payments"),
                            React.createElement("span", { style: { color: "#e05c5c", fontWeight: 700 } },
                                money(totalMonthly),
                                "/mo")),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 5 } },
                            React.createElement("span", { style: { color: "#ccc", fontSize: 12 } }, "Revenue (last month est.)"),
                            React.createElement("span", { style: { color: "#00e5a0", fontWeight: 700 } },
                                money(cars.reduce((a, c) => a + c.pubRate, 0) * 15),
                                "/mo")),
                        React.createElement("div", { style: { borderTop: "1px solid #1e1e2e", paddingTop: 8, display: "flex", justifyContent: "space-between" } },
                            React.createElement("span", { style: { color: "#ccc", fontSize: 12, fontWeight: 600 } }, "Coverage ratio"),
                            React.createElement("span", { style: { color: "#00e5a0", fontFamily: "serif", fontSize: 18, fontWeight: 800 } },
                                Math.round(cars.reduce((a, c) => a + c.pubRate, 0) * 15 / totalMonthly * 100),
                                "%"))),
                    React.createElement("div", { style: { textAlign: "center", background: cars.reduce((a, c) => a + c.pubRate, 0) * 15 >= totalMonthly ? "rgba(0,229,160,.06)" : "rgba(224,92,92,.06)", border: "1px solid " + (cars.reduce((a, c) => a + c.pubRate, 0) * 15 >= totalMonthly ? "rgba(0,229,160,.2)" : "rgba(224,92,92,.2)"), borderRadius: 12, padding: "14px 20px" } },
                        React.createElement("div", { style: { fontSize: 28, marginBottom: 4 } }, cars.reduce((a, c) => a + c.pubRate, 0) * 15 >= totalMonthly ? "✅" : "⚠️"),
                        React.createElement("div", { style: { color: cars.reduce((a, c) => a + c.pubRate, 0) * 15 >= totalMonthly ? "#00e5a0" : "#e05c5c", fontWeight: 700, fontSize: 12 } }, cars.reduce((a, c) => a + c.pubRate, 0) * 15 >= totalMonthly ? "Fleet Pays Itself" : "Deficit Risk"))))),
        React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#a78bfa", textTransform: "uppercase", fontWeight: 600, marginBottom: 14 } }, "Per Vehicle Breakdown"),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 14 } }, cars.map(car => {
            const totalPaid = (car.paymentsMade || 0) * (car.monthlyPayment || 0);
            const remaining = (car.carCost || 0) - totalPaid;
            const equityPct = Math.min(100, pct(totalPaid, car.carCost || 1));
            const carRevenue = history.filter(h => h.carId === car.id && h.status === "returned").reduce((a, h) => a + h.amount, 0);
            const monthsCovered = car.monthlyPayment > 0 ? Math.floor(carRevenue / car.monthlyPayment) : 0;
            const rateToPayRatio = car.monthlyPayment > 0 ? Math.round(car.pubRate * 30 / car.monthlyPayment * 100) : 0;
            const hp = car.photos && car.photos.length > 0;
            return (React.createElement("div", { key: car.id, className: "card", style: { border: "1px solid rgba(167,139,250,.15)" } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderBottom: "1px solid #131320", flexWrap: "wrap" } },
                    React.createElement("div", { style: { width: 52, height: 52, borderRadius: 12, background: hp ? "#000" : (car.color) + "15", border: "1px solid " + (car.color) + "30", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, hp ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color, size: 40 })),
                    React.createElement("div", { style: { flex: 1 } },
                        React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, car.name),
                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginTop: 3 } },
                            React.createElement(Tag, { s: car.status }),
                            React.createElement("span", { style: { color: "#555", fontSize: 11 } }, car.year))),
                    React.createElement("button", { onClick: () => setEditing(car), style: { background: "rgba(167,139,250,.1)", border: "1px solid rgba(167,139,250,.25)", borderRadius: 9, color: "#a78bfa", fontSize: 12, fontWeight: 600, padding: "7px 14px", cursor: "pointer", flexShrink: 0 } }, "Edit Financing")),
                React.createElement("div", { style: { padding: "16px 18px" } },
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 10, marginBottom: 16 } }, [{ l: "Car Cost", v: money(car.carCost || 0), c: "#fff", i: "🏷️" }, { l: "Total Paid", v: money(totalPaid), c: "#a78bfa", i: "✅" }, { l: "Remaining", v: money(remaining), c: "#e05c5c", i: "📉" }, { l: "Monthly", v: money(car.monthlyPayment || 0) + "/mo", c: "#f5a623", i: "📅" }, { l: "Payments Made", v: (car.paymentsMade || 0) + " pmts", c: "#60a5fa", i: "🔢" }, { l: "Rental Revenue", v: money(carRevenue), c: "#00e5a0", i: "💰" }].map(s => (React.createElement("div", { key: s.l, style: { background: "#13141f", borderRadius: 9, padding: "10px 12px" } },
                        React.createElement("div", { style: { fontSize: 16, marginBottom: 4 } }, s.i),
                        React.createElement("div", { style: { color: s.c, fontFamily: "serif", fontSize: 16, fontWeight: 800, lineHeight: 1, marginBottom: 2 } }, s.v),
                        React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: .8 } }, s.l))))),
                    React.createElement("div", { style: { marginBottom: 12 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 5 } },
                            React.createElement("span", { style: { color: "#ccc", fontSize: 12, fontWeight: 600 } }, "Equity Built"),
                            React.createElement("span", { style: { color: "#a78bfa", fontWeight: 700, fontSize: 13 } },
                                equityPct,
                                "%")),
                        React.createElement("div", { style: { height: 8, background: "rgba(255,255,255,.06)", borderRadius: 4, overflow: "hidden" } },
                            React.createElement("div", { style: { height: "100%", width: equityPct + "%", background: "linear-gradient(90deg,#a78bfa,#7c3aed)", borderRadius: 4 } })),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginTop: 4 } },
                            React.createElement("span", { style: { color: "#555", fontSize: 10 } },
                                "Paid: ",
                                money(totalPaid)),
                            React.createElement("span", { style: { color: "#555", fontSize: 10 } },
                                "Cost: ",
                                money(car.carCost || 0)))),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
                        React.createElement("div", { style: { background: carRevenue >= totalPaid ? "rgba(0,229,160,.06)" : "rgba(245,166,35,.06)", border: "1px solid " + (carRevenue >= totalPaid ? "rgba(0,229,160,.2)" : "rgba(245,166,35,.2)"), borderRadius: 10, padding: "12px 14px" } },
                            React.createElement("div", { style: { color: carRevenue >= totalPaid ? "#00e5a0" : "#f5a623", fontWeight: 700, fontSize: 11, marginBottom: 4 } }, carRevenue >= totalPaid ? "✅ Revenue Covers Payments" : "⚠️ Revenue Behind"),
                            React.createElement("div", { style: { color: "#888", fontSize: 10 } },
                                "Earned ",
                                money(carRevenue),
                                " \u00B7 Paid ",
                                money(totalPaid)),
                            React.createElement("div", { style: { color: carRevenue >= totalPaid ? "#00e5a0" : "#f5a623", fontWeight: 800, fontFamily: "serif", fontSize: 16, marginTop: 4 } }, carRevenue >= totalPaid ? "+" + money(carRevenue - totalPaid) : money(carRevenue - totalPaid))),
                        React.createElement("div", { style: { background: "rgba(96,165,250,.06)", border: "1px solid rgba(96,165,250,.2)", borderRadius: 10, padding: "12px 14px" } },
                            React.createElement("div", { style: { color: "#60a5fa", fontWeight: 700, fontSize: 11, marginBottom: 4 } }, "\uD83D\uDCC5 Months Covered"),
                            React.createElement("div", { style: { color: "#888", fontSize: 10 } }, "Revenue has covered"),
                            React.createElement("div", { style: { color: "#60a5fa", fontWeight: 800, fontFamily: "serif", fontSize: 22, marginTop: 4 } },
                                monthsCovered,
                                React.createElement("span", { style: { fontSize: 11, fontWeight: 400, color: "#555" } }, "mo")))),
                    React.createElement("div", { style: { marginTop: 10, background: "rgba(255,255,255,.03)", border: "1px solid #1e1e2e", borderRadius: 9, padding: "10px 13px", display: "flex", justifyContent: "space-between", alignItems: "center" } },
                        React.createElement("span", { style: { color: "#888", fontSize: 11 } }, "Public rate vs monthly payment"),
                        React.createElement("span", { style: { color: rateToPayRatio >= 100 ? "#00e5a0" : "#f5a623", fontWeight: 700, fontSize: 13 } },
                            "$",
                            car.pubRate,
                            "/d \u00B7 ",
                            rateToPayRatio,
                            "% monthly coverage at full capacity")))));
        })),
        editing && React.createElement(EditModal, { car: editing, onClose: () => setEditing(null), onSave: u => { setCars(p => p.map(c => c.id === u.id ? u : c)); setEditing(null); }, onDelete: function(id) { setCars(p => p.filter(c => c.id !== id)); setEditing(null); } })));
}
// ── EARNINGS TAB ──────────────────────────────────────────────────────────────
function EarningsTab({ cars, history, expenses, setExpenses }) {
    const [tab, setTab] = useState("overview");
    const [showForm, setShowForm] = useState(false);
    const [ne, setNe] = useState({ carId: "", date: "", desc: "", amount: "", category: "repair" });
    const tRev = history.filter(h => h.status === "returned").reduce((a, h) => a + h.amount, 0);
    const activeRev = history.filter(h => h.status === "active").reduce((a, h) => a + h.amount, 0);
    const tExp = expenses.reduce((a, e) => a + (+e.amount), 0);
    const totalMonthly = cars.reduce((a, c) => a + (c.monthlyPayment || 0), 0);
    const net = tRev - tExp - totalMonthly * (history.filter(h => h.status === "returned").length > 0 ? 2 : 0);
    function addExp() { if (!ne.desc || !ne.amount || !ne.carId)
        return; setExpenses(p => [...p, Object.assign(Object.assign({}, ne), { id: Date.now(), amount: +ne.amount })]); setNe({ carId: "", date: "", desc: "", amount: "", category: "repair" }); setShowForm(false); }
    const bars = [
        { m: "Jan", v: 4200 }, { m: "Feb", v: 5800 }, { m: "Mar", v: 7200 }, { m: "Apr", v: 6500 }, { m: "May", v: tRev || 3900 },
    ];
    const bMax = Math.max(...bars.map(b => b.v));
    return (React.createElement("div", { style: { padding: "20px 24px" } },
        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 10 } },
            React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#00e5a0", textTransform: "uppercase", fontWeight: 600 } }, "Financial Performance"),
            React.createElement("div", { style: { display: "flex", background: "rgba(255,255,255,.04)", borderRadius: 10, padding: 3, gap: 2 } }, [["overview", "Overview"], ["percar", "Per Car"], ["expenses", "Expenses"], ["log", "Rental Log"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: tab === k ? "#1e1e2e" : "transparent", border: "none", borderRadius: 7, color: tab === k ? "#fff" : "#555", fontWeight: tab === k ? 700 : 400, fontSize: 12, padding: "7px 12px", cursor: "pointer" } }, l))))),
        tab === "overview" && React.createElement("div", null,
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 10, marginBottom: 20 } },
                React.createElement(Stat, { icon: "\uD83D\uDCB0", label: "Revenue Earned", value: money(tRev), sub: "Completed rentals", color: "#00e5a0" }),
                React.createElement(Stat, { icon: "\u23F3", label: "Pending Revenue", value: money(activeRev), sub: "Active rentals", color: "#f5a623" }),
                React.createElement(Stat, { icon: "\uD83D\uDD27", label: "Total Expenses", value: money(tExp), sub: "Repairs & maintenance", color: "#e05c5c" }),
                React.createElement(Stat, { icon: "\uD83D\uDCB3", label: "Monthly Payments", value: money(totalMonthly), sub: "All 4 vehicles", color: "#a78bfa" }),
                React.createElement(Stat, { icon: "\uD83D\uDCC8", label: "Net Profit", value: money(tRev - tExp), sub: "Revenue minus expenses", color: tRev - tExp >= 0 ? "#00e5a0" : "#e05c5c" }),
                React.createElement(Stat, { icon: "\uD83D\uDCCA", label: "Fleet Utilization", value: Math.round(cars.filter(c => c.status === "rented").length / cars.length * 100) + "%", sub: cars.filter(c => c.status === "rented").length + " of " + cars.length + " out", color: "#60a5fa" })),
            React.createElement("div", { className: "card", style: { padding: "20px 22px", marginBottom: 14 } },
                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 } },
                    React.createElement("div", null,
                        React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, "Monthly Revenue"),
                        React.createElement("div", { style: { color: "#555", fontSize: 11 } }, "2026 YTD")),
                    React.createElement("div", { style: { color: "#00e5a0", fontFamily: "serif", fontSize: 22, fontWeight: 800 } }, money(bars.reduce((a, b) => a + b.v, 0)))),
                React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "flex-end", height: 110 } }, bars.map((b, i) => {
                    const h = Math.round(b.v / bMax * 100);
                    const cur = i === bars.length - 1;
                    return (React.createElement("div", { key: b.m, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 } },
                        React.createElement("div", { style: { fontSize: 9, color: cur ? "#00e5a0" : "#555", fontWeight: cur ? 700 : 400 } }, money(b.v).replace("$", "")),
                        React.createElement("div", { style: { width: "100%", height: h + "px", background: cur ? "linear-gradient(180deg,#00e5a0,#00b8d9)" : "rgba(255,255,255,.08)", borderRadius: "5px 5px 0 0", minHeight: 4 } }),
                        React.createElement("div", { style: { fontSize: 10, color: cur ? "#00e5a0" : "#444" } }, b.m)));
                }))),
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 } },
                React.createElement("div", { className: "card", style: { padding: "16px 18px" } },
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 } }, "Revenue by Renter Type"),
                    [{ l: "👤 Public", v: history.filter(h => h.renterType === "public" && h.status === "returned").reduce((a, h) => a + h.amount, 0), c: "#00e5a0" }, { l: "🤝 Broker", v: history.filter(h => h.renterType === "broker" && h.status === "returned").reduce((a, h) => a + h.amount, 0), c: "#f5a623" }].map(r => { const p = tRev > 0 ? pct(r.v, tRev) : 0; return (React.createElement("div", { key: r.l, style: { marginBottom: 12 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 5 } },
                            React.createElement("span", { style: { color: "#ccc", fontSize: 12 } }, r.l),
                            React.createElement("span", { style: { color: r.c, fontWeight: 700 } },
                                money(r.v),
                                " ",
                                React.createElement("span", { style: { color: "#444", fontSize: 10 } },
                                    "(",
                                    p,
                                    "%)"))),
                        React.createElement("div", { style: { height: 6, background: "rgba(255,255,255,.06)", borderRadius: 3 } },
                            React.createElement("div", { style: { height: "100%", width: p + "%", background: r.c, borderRadius: 3 } })))); })),
                React.createElement("div", { className: "card", style: { padding: "16px 18px" } },
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 } }, "Expense Breakdown"),
                    Object.entries(EXP_CATS).map(([cat, lbl]) => { const v = expenses.filter(e => e.category === cat).reduce((a, e) => a + (+e.amount), 0); if (!v)
                        return null; const p = tExp > 0 ? pct(v, tExp) : 0; return (React.createElement("div", { key: cat, style: { marginBottom: 10 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4 } },
                            React.createElement("span", { style: { color: "#ccc", fontSize: 11 } }, lbl),
                            React.createElement("span", { style: { color: EXP_COLORS[cat], fontWeight: 700, fontSize: 11 } }, money(v))),
                        React.createElement("div", { style: { height: 5, background: "rgba(255,255,255,.06)", borderRadius: 3 } },
                            React.createElement("div", { style: { height: "100%", width: p + "%", background: EXP_COLORS[cat], borderRadius: 3 } })))); })))),
        tab === "percar" && React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } }, cars.map(car => {
            const rev = history.filter(h => h.carId === car.id && h.status === "returned").reduce((a, h) => a + h.amount, 0);
            const exp = expenses.filter(e => +e.carId === car.id).reduce((a, e) => a + (+e.amount), 0);
            const n = rev - exp;
            const trips = history.filter(h => h.carId === car.id).length;
            const sm = STATUS_META[car.status];
            const hp = car.photos && car.photos.length > 0;
            return (React.createElement("div", { key: car.id, className: "card", style: { padding: "16px 18px" } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" } },
                    React.createElement("div", { style: { width: 48, height: 48, borderRadius: 11, background: hp ? "#000" : (car.color) + "15", border: "1px solid " + (car.color) + "30", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 } }, hp ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color, size: 36 })),
                    React.createElement("div", { style: { flex: 1 } },
                        React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 15, fontWeight: 700 } }, car.name),
                        React.createElement("span", { style: { background: sm.bg, color: sm.color, borderRadius: 20, padding: "2px 9px", fontSize: 10, fontWeight: 600 } }, sm.label)),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 } }, [{ l: "Earned", v: money(rev), c: "#00e5a0" }, { l: "Expenses", v: money(exp), c: "#e05c5c" }, { l: "Net", v: money(n), c: n >= 0 ? "#00e5a0" : "#e05c5c" }, { l: "Trips", v: trips, c: "#60a5fa" }].map(s => (React.createElement("div", { key: s.l, style: { background: "#13141f", borderRadius: 8, padding: "8px 12px", textAlign: "center" } },
                        React.createElement("div", { style: { color: s.c, fontFamily: "serif", fontSize: 16, fontWeight: 800, lineHeight: 1 } }, s.v),
                        React.createElement("div", { style: { color: "#444", fontSize: 9, textTransform: "uppercase", marginTop: 3 } }, s.l)))))),
                expenses.filter(e => +e.carId === car.id).length > 0 && React.createElement("div", { style: { borderTop: "1px solid #131320", paddingTop: 10 } },
                    React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, marginBottom: 7 } }, "Expenses"),
                    React.createElement("div", { style: { display: "flex", gap: 7, flexWrap: "wrap" } }, expenses.filter(e => +e.carId === car.id).map(e => { var _a; return (React.createElement("div", { key: e.id, style: { background: "rgba(224,92,92,.06)", border: "1px solid rgba(224,92,92,.12)", borderRadius: 7, padding: "5px 10px", fontSize: 11, color: "#e05c5c" } }, (_a = EXP_CATS[e.category]) === null || _a === void 0 ? void 0 :
                        _a.split(" ")[0],
                        " ",
                        e.desc,
                        " \u00B7 ",
                        money(e.amount))); })))));
        })),
        tab === "expenses" && React.createElement("div", null,
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 } },
                React.createElement("div", { style: { color: "#888", fontSize: 13 } },
                    "Total: ",
                    React.createElement("span", { style: { color: "#e05c5c", fontWeight: 800, fontSize: 18, fontFamily: "serif" } }, money(tExp))),
                React.createElement("button", { onClick: () => setShowForm(p => !p), style: { background: "linear-gradient(135deg,#e05c5c,#b03a3a)", border: "none", borderRadius: 10, color: "#fff", fontWeight: 700, fontSize: 12, padding: "9px 18px", cursor: "pointer" } }, "+ Log Expense")),
            showForm && React.createElement("div", { className: "card", style: { padding: "18px 20px", marginBottom: 14, border: "1px solid rgba(224,92,92,.2)" } },
                React.createElement("div", { style: { color: "#e05c5c", fontWeight: 700, fontSize: 14, marginBottom: 12 } }, "New Expense"),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 } },
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "Vehicle"),
                        React.createElement("select", { value: ne.carId, onChange: e => setNe(p => (Object.assign(Object.assign({}, p), { carId: e.target.value }))), style: INP },
                            React.createElement("option", { value: "" }, "Select\u2026"),
                            cars.map(c => React.createElement("option", { key: c.id, value: c.id }, c.name)))),
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "Category"),
                        React.createElement("select", { value: ne.category, onChange: e => setNe(p => (Object.assign(Object.assign({}, p), { category: e.target.value }))), style: INP }, Object.entries(EXP_CATS).map(([k, v]) => React.createElement("option", { key: k, value: k }, v)))),
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "Amount ($)"),
                        React.createElement("input", { type: "number", value: ne.amount, onChange: e => setNe(p => (Object.assign(Object.assign({}, p), { amount: e.target.value }))), style: INP })),
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "Date"),
                        React.createElement("input", { type: "date", value: ne.date, onChange: e => setNe(p => (Object.assign(Object.assign({}, p), { date: e.target.value }))), style: INP }))),
                React.createElement("div", { style: { marginBottom: 12 } },
                    React.createElement("label", { style: LBL }, "Description"),
                    React.createElement("input", { value: ne.desc, onChange: e => setNe(p => (Object.assign(Object.assign({}, p), { desc: e.target.value }))), placeholder: "e.g. Oil change + tire rotation", style: INP })),
                React.createElement("div", { style: { display: "flex", gap: 9 } },
                    React.createElement("button", { onClick: addExp, style: { flex: 2, background: "linear-gradient(135deg,#e05c5c,#b03a3a)", border: "none", borderRadius: 10, color: "#fff", fontWeight: 700, fontSize: 13, padding: "11px", cursor: "pointer" } }, "Save Expense"),
                    React.createElement("button", { onClick: () => setShowForm(false), style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 10, color: "#888", fontSize: 13, padding: "11px", cursor: "pointer" } }, "Cancel"))),
            React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                [...expenses].reverse().map(e => {
                    var _a;
                    const car = cars.find(c => c.id === +e.carId);
                    return (React.createElement("div", { key: e.id, className: "card", style: { padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" } },
                        React.createElement("div", { style: { width: 38, height: 38, borderRadius: 9, background: EXP_COLORS[e.category] + "15", border: "1px solid " + (EXP_COLORS[e.category]) + "30", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 } }, (_a = EXP_CATS[e.category]) === null || _a === void 0 ? void 0 : _a.split(" ")[0]),
                        React.createElement("div", { style: { flex: 1, minWidth: 120 } },
                            React.createElement("div", { style: { color: "#fff", fontWeight: 600, fontSize: 13 } }, e.desc),
                            React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } },
                                (car === null || car === void 0 ? void 0 : car.name) || "?",
                                " \u00B7 ",
                                e.date,
                                " \u00B7 ",
                                React.createElement("span", { style: { color: EXP_COLORS[e.category] } }, EXP_CATS[e.category]))),
                        React.createElement("div", { style: { color: "#e05c5c", fontFamily: "serif", fontSize: 20, fontWeight: 800, flexShrink: 0 } }, money(+e.amount)),
                        React.createElement("button", { onClick: () => setExpenses(p => p.filter(x => x.id !== e.id)), style: { background: "rgba(224,92,92,.08)", border: "1px solid rgba(224,92,92,.2)", borderRadius: 8, color: "#e05c5c", fontSize: 12, fontWeight: 600, padding: "6px 12px", cursor: "pointer", flexShrink: 0 } }, "Delete")));
                }),
                expenses.length === 0 && React.createElement("div", { style: { color: "#444", textAlign: "center", padding: "40px", fontSize: 13 } }, "No expenses logged yet."))),
        tab === "log" && React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 9 } }, history.map(h => {
            const car = cars.find(c => c.id === h.carId) || {};
            const exp = expenses.filter(e => +e.carId === h.carId).reduce((a, e) => a + (+e.amount), 0) / Math.max(1, history.filter(x => x.carId === h.carId).length);
            return (React.createElement("div", { key: h.id, className: "card", style: { padding: "14px 18px", border: "1px solid " + (h.status === "active" ? "rgba(245,166,35,.2)" : "#1e1e2e") } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" } },
                    React.createElement("div", { style: { width: 40, height: 40, borderRadius: 10, background: car.color ? "#000" : "#1a1a26", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 } }, car.photos && car.photos[0] ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color || "#888", size: 30 })),
                    React.createElement("div", { style: { flex: 1 } },
                        React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontFamily: "serif", fontSize: 14 } }, h.carName),
                        React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } },
                            h.start,
                            " \u2192 ",
                            h.end,
                            " \u00B7 ",
                            h.days,
                            "d \u00B7 ",
                            h.renterType === "broker" ? "🤝 Broker" : "👤 Public",
                            " \u00B7 ",
                            h.renterName)),
                    React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexShrink: 0 } },
                        React.createElement("div", { style: { textAlign: "right" } },
                            React.createElement("div", { style: { color: "#00e5a0", fontFamily: "serif", fontSize: 18, fontWeight: 800 } }, money(h.amount)),
                            React.createElement("div", { style: { color: "#555", fontSize: 10 } },
                                money(Math.round(h.amount / h.days)),
                                "/day avg")),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 3 } },
                            h.signed && React.createElement("span", { style: { background: "rgba(0,229,160,.1)", color: "#00e5a0", borderRadius: 20, padding: "2px 8px", fontSize: 9, fontWeight: 700 } }, "\u2713 Signed"),
                            h.extended && React.createElement("span", { style: { background: "rgba(245,166,35,.1)", color: "#f5a623", borderRadius: 20, padding: "2px 8px", fontSize: 9, fontWeight: 700 } }, "\uD83D\uDCC5 Extended"),
                            React.createElement("span", { style: { background: h.status === "active" ? "rgba(245,166,35,.1)" : "rgba(0,229,160,.08)", color: h.status === "active" ? "#f5a623" : "#00e5a0", borderRadius: 20, padding: "2px 8px", fontSize: 9, fontWeight: 700 } }, h.status))))));
        }))));
}
// ── HISTORY TAB ───────────────────────────────────────────────────────────────
function HistoryTab({ cars, clients, history }) {
    const [search, setSearch] = useState("");
    const [flagFilter, setFlagFilter] = useState("all");
    const [sortDir, setSortDir] = useState("desc");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [showDateFilter, setShowDateFilter] = useState(false);
    const filtered = history.filter(h => {
        const q = search.toLowerCase();
        const match = !q || h.renterName.toLowerCase().includes(q) || h.carName.toLowerCase().includes(q) || h.renterPhone.includes(q) || h.renterEmail.toLowerCase().includes(q);
        const cl = clients.find(c => c.id === h.clientId);
        const flagMatch = flagFilter === "all" || (flagFilter === "flagged" && cl && cl.flag) || (!cl || !cl.flag) && flagFilter === "clean" || flagFilter === "all";
        const afterFrom = !dateFrom || h.start >= dateFrom;
        const beforeTo = !dateTo || h.start <= dateTo;
        return match && (flagFilter === "all" || (flagFilter === "flagged" && cl && cl.flag) || (flagFilter === "clean" && (!cl || !cl.flag))) && afterFrom && beforeTo;
    }).sort((a, b) => sortDir === "desc" ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start));
    const hasDateFilter = dateFrom || dateTo;
    return (React.createElement("div", { style: { padding: "20px 24px" } },
        React.createElement("div", { style: { marginBottom: 18 } },
            React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#60a5fa", textTransform: "uppercase", fontWeight: 600, marginBottom: 8 } }, "Rental History & Vehicle Tracking"),
            React.createElement("div", { style: { color: "#555", fontSize: 12, marginBottom: 14 } }, "Complete record of who was in each vehicle and when. Search by name, phone, or email."),
            React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 } },
                React.createElement("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "Search by name, phone, email\u2026", style: Object.assign(Object.assign({}, INP), { maxWidth: 320, flex: 1 }) }),
                React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, [{ k: "all", l: "All", c: "#fff" }, { k: "flagged", l: "⚠️ Flagged", c: "#e05c5c" }, { k: "clean", l: "✅ Clean", c: "#00e5a0" }].map(x => (React.createElement("button", { key: x.k, onClick: () => setFlagFilter(x.k), style: { background: flagFilter === x.k ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.02)", border: "1px solid " + (flagFilter === x.k ? x.c : "#1e1e2e"), borderRadius: 9, color: x.c, fontSize: 11, fontWeight: flagFilter === x.k ? 700 : 400, padding: "8px 14px", cursor: "pointer" } }, x.l))))),
            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } },
                React.createElement("button", { onClick: () => setSortDir(d => d === "desc" ? "asc" : "desc"), style: { background: "rgba(96,165,250,.1)", border: "1px solid rgba(96,165,250,.3)", borderRadius: 9, color: "#60a5fa", fontSize: 11, fontWeight: 700, padding: "8px 14px", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 } }, sortDir === "desc" ? "⬇ Newest First" : "⬆ Oldest First"),
                React.createElement("button", { onClick: () => setShowDateFilter(v => !v), style: { background: hasDateFilter ? "rgba(167,139,250,.15)" : "rgba(255,255,255,.04)", border: "1px solid " + (hasDateFilter ? "rgba(167,139,250,.5)" : "#1e1e2e"), borderRadius: 9, color: hasDateFilter ? "#a78bfa" : "#888", fontSize: 11, fontWeight: hasDateFilter ? 700 : 400, padding: "8px 14px", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 } },
                    "\uD83D\uDCC5 ",
                    hasDateFilter ? "Date Filter Active" : "Filter by Date"),
                hasDateFilter && React.createElement("button", { onClick: () => { setDateFrom(""); setDateTo(""); }, style: { background: "rgba(224,92,92,.1)", border: "1px solid rgba(224,92,92,.3)", borderRadius: 9, color: "#e05c5c", fontSize: 11, fontWeight: 600, padding: "8px 12px", cursor: "pointer" } }, "\u2715 Clear Dates"),
                React.createElement("span", { style: { color: "#444", fontSize: 11, marginLeft: "auto" } },
                    filtered.length,
                    " record",
                    filtered.length !== 1 ? "s" : "")),
            showDateFilter && React.createElement("div", { style: { marginTop: 10, background: "rgba(167,139,250,.06)", border: "1px solid rgba(167,139,250,.15)", borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#a78bfa", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, fontWeight: 700, marginBottom: 4 } }, "From Date"),
                    React.createElement("input", { type: "date", value: dateFrom, onChange: e => setDateFrom(e.target.value), style: Object.assign(Object.assign({}, INP), { width: 150 }) })),
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#a78bfa", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, fontWeight: 700, marginBottom: 4 } }, "To Date"),
                    React.createElement("input", { type: "date", value: dateTo, onChange: e => setDateTo(e.target.value), style: Object.assign(Object.assign({}, INP), { width: 150 }) })),
                dateFrom && dateTo && React.createElement("div", { style: { color: "#555", fontSize: 11, alignSelf: "flex-end", paddingBottom: 2 } },
                    filtered.length,
                    " rental",
                    filtered.length !== 1 ? "s" : "",
                    " in range"))),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 9 } },
            filtered.map(h => {
                const cl = clients.find(c => c.id === h.clientId) || {};
                const car = cars.find(c => c.id === h.carId) || {};
                const flagged = cl.flag === "police_inquiry";
                const suspicious = cl.flag === "suspicious";
                const borderColor = flagged ? "rgba(224,92,92,.4)" : suspicious ? "rgba(245,166,35,.3)" : "#1e1e2e";
                return (React.createElement("div", { key: h.id, className: "card", style: { padding: "16px 18px", border: "1px solid " + (borderColor) } },
                    React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap" } },
                        React.createElement("div", { style: { width: 44, height: 44, borderRadius: 10, background: car.color ? "#000" : "#1a1a26", border: "1px solid " + (car.color || "#888") + "30", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 } }, car.photos && car.photos[0] ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color || "#888", size: 32 })),
                        React.createElement("div", { style: { flex: 1, minWidth: 200 } },
                            React.createElement("div", { style: { fontFamily: "serif", fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 2 } }, h.carName),
                            React.createElement("div", { style: { color: "#555", fontSize: 11, marginBottom: 8 } },
                                h.start,
                                " \u2192 ",
                                h.end,
                                " \u00B7 ",
                                h.days,
                                " days \u00B7 ",
                                h.renterType === "broker" ? "🤝 Broker" : "👤 Public"),
                            React.createElement("div", { style: { background: flagged ? "rgba(224,92,92,.06)" : suspicious ? "rgba(245,166,35,.06)" : "rgba(255,255,255,.03)", border: "1px solid " + (flagged ? "rgba(224,92,92,.2)" : suspicious ? "rgba(245,166,35,.2)" : "#1e1e2e"), borderRadius: 9, padding: "10px 12px" } },
                                flagged && React.createElement("div", { style: { color: "#e05c5c", fontWeight: 700, fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 } }, "\u26A0\uFE0F Police Inquiry on File"),
                                suspicious && React.createElement("div", { style: { color: "#f5a623", fontWeight: 700, fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 } }, "\uD83D\uDD34 Suspicious Activity Flag"),
                                React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 14, marginBottom: 4 } }, h.renterName),
                                React.createElement("div", { style: { display: "flex", gap: 14, flexWrap: "wrap", marginBottom: cl.license ? 4 : 0 } },
                                    React.createElement("a", { href: "tel:" + (h.renterPhone), style: { color: "#60a5fa", fontSize: 12, textDecoration: "none", fontWeight: 600 } },
                                        "\uD83D\uDCDE ",
                                        h.renterPhone),
                                    React.createElement("span", { style: { color: "#888", fontSize: 12 } },
                                        "\u2709\uFE0F ",
                                        h.renterEmail)),
                                cl.license && React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 2 } },
                                    "\uD83E\uDEAA ",
                                    cl.license,
                                    cl.dob && " · DOB: " + cl.dob))),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7, alignItems: "flex-end", flexShrink: 0 } },
                            React.createElement("div", { style: { color: "#00e5a0", fontFamily: "serif", fontSize: 20, fontWeight: 800 } }, money(h.amount)),
                            React.createElement("div", { style: { display: "flex", gap: 5, flexWrap: "wrap", justifyContent: "flex-end" } },
                                h.signed && React.createElement("span", { style: { background: "rgba(0,229,160,.1)", color: "#00e5a0", borderRadius: 20, padding: "3px 9px", fontSize: 10, fontWeight: 700 } }, "\u2713 Signed"),
                                h.licensePhoto && React.createElement("span", { style: { background: "rgba(96,165,250,.1)", color: "#60a5fa", borderRadius: 20, padding: "3px 9px", fontSize: 10, fontWeight: 700 } }, "\uD83E\uDEAA ID Photo"),
                                h.facePhoto && React.createElement("span", { style: { background: "rgba(96,165,250,.1)", color: "#60a5fa", borderRadius: 20, padding: "3px 9px", fontSize: 10, fontWeight: 700 } }, "\uD83D\uDCF7 Face Photo"),
                                h.extended && React.createElement("span", { style: { background: "rgba(245,166,35,.1)", color: "#f5a623", borderRadius: 20, padding: "3px 9px", fontSize: 10, fontWeight: 700 } }, "\uD83D\uDCC5 Extended"),
                                React.createElement("span", { style: { background: h.status === "active" ? "rgba(245,166,35,.1)" : "rgba(0,229,160,.08)", color: h.status === "active" ? "#f5a623" : "#00e5a0", borderRadius: 20, padding: "3px 9px", fontSize: 10, fontWeight: 700 } }, h.status))))));
            }),
            filtered.length === 0 && React.createElement("div", { style: { color: "#444", textAlign: "center", padding: "40px", fontSize: 13 } }, search ? "No records match your search." : "No rental history yet."))));
}
// ── CLIENTS TAB ───────────────────────────────────────────────────────────────
function ClientsTab({ clients, setClients, history, cars }) {
    const [form, setForm] = useState(null);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState("");
    const blank = { name: "", phone: "", email: "", address: "", license: "", dob: "", flag: "", notes: "" };
    function save(f) { if (editId !== null)
        setClients(p => p.map(c => c.id === editId ? Object.assign(Object.assign({}, c), f) : c));
    else
        setClients(p => [...p, Object.assign(Object.assign({}, f), { id: Date.now() })]); setForm(null); setEditId(null); }
    function clientScore(cl) {
        const recs = history.filter(h => h.clientId === cl.id);
        const total = recs.reduce((a, h) => a + h.amount, 0);
        const onTime = recs.filter(h => !h.extended).length;
        const score = Math.min(100, Math.round(recs.length * 18 + Math.min(total / 80, 35) + (onTime / Math.max(1, recs.length) * 15) + (cl.flag ? -40 : 0)));
        const preferred = recs.length > 0 ? recs.reduce((best, r) => { const cnt = recs.filter(x => x.carName === r.carName).length; return cnt > (recs.filter(x => x.carName === best).length || 0) ? r.carName : best; }, recs[0].carName) : "—";
        return { count: recs.length, total, avgDays: recs.length ? Math.round(recs.reduce((a, h) => a + h.days, 0) / recs.length) : 0, preferred, score, onTimeRate: Math.round(onTime / Math.max(1, recs.length) * 100) };
    }
    const filtered = clients.filter(cl => !search || cl.name.toLowerCase().includes(search.toLowerCase()) || cl.phone.includes(search) || cl.email.toLowerCase().includes(search.toLowerCase()));
    return (React.createElement("div", { style: { padding: "20px 24px" } },
        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 } },
            React.createElement("div", null,
                React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#60a5fa", textTransform: "uppercase", fontWeight: 600, marginBottom: 4 } }, "Client Database"),
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 20, fontWeight: 700 } },
                    "All Clients ",
                    React.createElement("span", { style: { color: "#444", fontSize: 13, fontFamily: "sans-serif", fontWeight: 400 } },
                        "(",
                        clients.length,
                        ")"))),
            React.createElement("button", { onClick: () => { setForm(Object.assign({}, blank)); setEditId(null); }, style: { background: "linear-gradient(135deg,#60a5fa,#3b82f6)", border: "none", borderRadius: 10, color: "#fff", fontWeight: 800, fontSize: 13, padding: "10px 18px", cursor: "pointer" } }, "+ New Client")),
        React.createElement("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "Search clients\u2026", style: Object.assign(Object.assign({}, INP), { marginBottom: 14, maxWidth: 320 }) }),
        form && React.createElement("div", { className: "card", style: { padding: "20px 22px", marginBottom: 16, border: "1px solid rgba(96,165,250,.2)" } },
            React.createElement("div", { style: { color: "#60a5fa", fontWeight: 700, fontSize: 14, marginBottom: 14 } }, editId !== null ? "Edit Client" : "New Client"),
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 } }, [["Full Name", "name", "text"], ["Phone", "phone", "tel"], ["Email", "email", "email"], ["Date of Birth", "dob", "date"], ["Driver's License", "license", "text"], ["Address", "address", "text"]].map(([l, k, t]) => (React.createElement("div", { key: k, style: { gridColumn: k === "address" ? "1/-1" : "auto" } },
                React.createElement("label", { style: LBL }, l),
                React.createElement("input", { type: t, value: form[k] || "", onChange: e => setForm(p => (Object.assign(Object.assign({}, p), { [k]: e.target.value }))), style: INP }))))),
            React.createElement("div", { style: { marginBottom: 10 } },
                React.createElement("label", { style: LBL }, "Flag Status"),
                React.createElement("select", { value: form.flag || "", onChange: e => setForm(p => (Object.assign(Object.assign({}, p), { flag: e.target.value }))), style: INP },
                    React.createElement("option", { value: "" }, "No Flag"),
                    React.createElement("option", { value: "police_inquiry" }, "\u26A0\uFE0F Police Inquiry"),
                    React.createElement("option", { value: "suspicious" }, "\uD83D\uDD34 Suspicious Activity"),
                    React.createElement("option", { value: "vip" }, "\u2B50 VIP Client"),
                    React.createElement("option", { value: "do_not_rent" }, "\uD83D\uDEAB Do Not Rent"))),
            React.createElement("div", { style: { marginBottom: 14 } },
                React.createElement("label", { style: LBL }, "Notes"),
                React.createElement("textarea", { value: form.notes || "", onChange: e => setForm(p => (Object.assign(Object.assign({}, p), { notes: e.target.value }))), rows: 2, style: Object.assign(Object.assign({}, INP), { resize: "vertical" }) })),
            React.createElement("div", { style: { display: "flex", gap: 9 } },
                React.createElement("button", { onClick: () => save(form), style: { flex: 2, background: "linear-gradient(135deg,#60a5fa,#3b82f6)", border: "none", borderRadius: 10, color: "#fff", fontWeight: 800, fontSize: 13, padding: "12px", cursor: "pointer" } }, "Save Client"),
                React.createElement("button", { onClick: () => { setForm(null); setEditId(null); }, style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 10, color: "#888", fontSize: 13, padding: "12px", cursor: "pointer" } }, "Cancel"))),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 12 } }, filtered.map(cl => {
            const st = clientScore(cl);
            const flagMeta = { police_inquiry: { c: "#e05c5c", l: "⚠️ Police Inquiry" }, suspicious: { c: "#f5a623", l: "🔴 Suspicious" }, vip: { c: "#f5c518", l: "⭐ VIP" }, do_not_rent: { c: "#e05c5c", l: "🚫 Do Not Rent" }, "": null }[cl.flag];
            const scoreColor = st.score >= 70 ? "#00e5a0" : st.score >= 40 ? "#f5a623" : "#e05c5c";
            const clHistory = history.filter(h => h.clientId === cl.id);
            return (React.createElement("div", { key: cl.id, className: "card", style: { border: "1px solid " + (cl.flag === "police_inquiry" || cl.flag === "do_not_rent" ? "rgba(224,92,92,.3)" : cl.flag === "suspicious" ? "rgba(245,166,35,.25)" : "#1e1e2e") } },
                React.createElement("div", { style: { padding: "16px 18px" } },
                    React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12, flexWrap: "wrap" } },
                        React.createElement("div", { style: { width: 48, height: 48, borderRadius: 12, background: "linear-gradient(135deg,#60a5fa22,#3b82f611)", border: "1px solid rgba(96,165,250,.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 } }, "\uD83D\uDC64"),
                        React.createElement("div", { style: { flex: 1 } },
                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 } },
                                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, cl.name),
                                flagMeta && React.createElement("span", { style: { background: flagMeta.c + "18", color: flagMeta.c, border: "1px solid " + (flagMeta.c) + "44", borderRadius: 20, padding: "2px 10px", fontSize: 10, fontWeight: 700 } }, flagMeta.l)),
                            React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 4 } },
                                React.createElement("a", { href: "tel:" + (cl.phone), style: { color: "#60a5fa", fontSize: 12, textDecoration: "none", fontWeight: 600 } },
                                    "\uD83D\uDCDE ",
                                    cl.phone),
                                React.createElement("span", { style: { color: "#555", fontSize: 12 } },
                                    "\u2709\uFE0F ",
                                    cl.email)),
                            cl.license && React.createElement("div", { style: { color: "#555", fontSize: 11 } },
                                "\uD83E\uDEAA ",
                                cl.license,
                                " ",
                                cl.dob && "· DOB " + (cl.dob)),
                            cl.address && React.createElement("div", { style: { color: "#444", fontSize: 11, marginTop: 1 } },
                                "\uD83D\uDCCD ",
                                cl.address),
                            cl.notes && React.createElement("div", { style: { color: "#666", fontSize: 11, fontStyle: "italic", marginTop: 3 } },
                                "\uD83D\uDCAC ",
                                cl.notes)),
                        React.createElement("div", { style: { display: "flex", gap: 7, flexShrink: 0 } },
                            React.createElement("button", { onClick: () => { setForm(Object.assign({}, cl)); setEditId(cl.id); }, style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#888", fontSize: 11, fontWeight: 600, padding: "7px 13px", cursor: "pointer" } }, "Edit"),
                            React.createElement("button", { onClick: () => setClients(p => p.filter(x => x.id !== cl.id)), style: { background: "rgba(224,92,92,.06)", border: "1px solid rgba(224,92,92,.2)", borderRadius: 8, color: "#e05c5c", fontSize: 11, fontWeight: 600, padding: "7px 13px", cursor: "pointer" } }, "Delete"))),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(100px,1fr))", gap: 8, marginBottom: clHistory.length > 0 ? 12 : 0 } }, [{ l: "Rentals", v: st.count, c: "#60a5fa" }, { l: "Total Spent", v: money(st.total), c: "#00e5a0" }, { l: "Avg Stay", v: st.avgDays + "d", c: "#f5a623" }, { l: "On-Time Rate", v: st.onTimeRate + "%", c: st.onTimeRate >= 80 ? "#00e5a0" : "#f5a623" }, { l: "Fav Car", v: st.preferred === "—" ? "None" : st.preferred.split(" ").slice(-1)[0], c: "#a78bfa" }, { l: "Client Score", v: st.score, c: scoreColor }].map(s => (React.createElement("div", { key: s.l, style: { background: "#13141f", borderRadius: 8, padding: "8px 10px" } },
                        React.createElement("div", { style: { color: s.c, fontFamily: "serif", fontSize: 15, fontWeight: 800, lineHeight: 1, marginBottom: 2 } }, s.v),
                        React.createElement("div", { style: { color: "#444", fontSize: 9, textTransform: "uppercase", letterSpacing: .8 } }, s.l))))),
                    st.count > 0 && React.createElement("div", null,
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4 } },
                            React.createElement("span", { style: { color: "#555", fontSize: 10 } }, "Client Score"),
                            React.createElement("span", { style: { color: scoreColor, fontWeight: 700, fontSize: 10 } },
                                st.score,
                                "/100 \u00B7 ",
                                st.score >= 70 ? "Excellent" : st.score >= 40 ? "Good" : "Needs Review")),
                        React.createElement("div", { style: { height: 5, background: "rgba(255,255,255,.06)", borderRadius: 3 } },
                            React.createElement("div", { style: { height: "100%", width: st.score + "%", background: "linear-gradient(90deg," + (scoreColor) + "," + (scoreColor) + "88)", borderRadius: 3 } }))),
                    clHistory.length > 0 && React.createElement("div", { style: { marginTop: 12, borderTop: "1px solid #131320", paddingTop: 10 } },
                        React.createElement("div", { style: { color: "#444", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, marginBottom: 7 } }, "Rental History"),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 5 } },
                            clHistory.slice(0, 3).map(h => { const car = cars.find(c => c.id === h.carId) || {}; return (React.createElement("div", { key: h.id, style: { display: "flex", alignItems: "center", gap: 9, background: "rgba(255,255,255,.02)", borderRadius: 7, padding: "6px 9px" } },
                                React.createElement("div", { style: { width: 24, height: 24, borderRadius: 5, background: car.color + "15", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 } }, car.photos && car.photos[0] ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color || "#888", size: 18 })),
                                React.createElement("div", { style: { flex: 1, color: "#888", fontSize: 11 } },
                                    h.carName,
                                    " \u00B7 ",
                                    h.start,
                                    " \u00B7 ",
                                    h.days,
                                    "d"),
                                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 12 } }, money(h.amount)),
                                React.createElement("span", { style: { background: h.status === "active" ? "rgba(245,166,35,.1)" : "rgba(0,229,160,.08)", color: h.status === "active" ? "#f5a623" : "#00e5a0", borderRadius: 20, padding: "1px 7px", fontSize: 9, fontWeight: 700 } }, h.status))); }),
                            clHistory.length > 3 && React.createElement("div", { style: { color: "#444", fontSize: 10, textAlign: "center" } },
                                "+",
                                clHistory.length - 3,
                                " more rentals"))))));
        }))));
}
// ── ADD VEHICLE MODAL ─────────────────────────────────────────────────────────
function AddVehicleModal({ onSave, onClose }) {
    const [step, setStep] = useState(0);
    const [d, setD] = useState({ photos: [], name: "", year: 2024, color: "#111111", colorName: "Pearl Black", category: "", seats: 5, doors: 4, trans: "Automatic", fuel: "Gasoline", engine: "", pubRate: 400, broRate: 300, desc: "", features: [], minAge: 25, carCost: 0, monthlyPayment: 0, paymentsMade: 0, paymentStart: "" });
    const fref = useRef();
    const S = (k, v) => setD(p => (Object.assign(Object.assign({}, p), { [k]: v })));
    const addPics = files => Array.from(files).forEach(f => { const r = new FileReader(); r.onload = e => setD(p => (Object.assign(Object.assign({}, p), { photos: [...p.photos, e.target.result].slice(0, 9) }))); r.readAsDataURL(f); });
    const toggleF = f => setD(p => (Object.assign(Object.assign({}, p), { features: p.features.includes(f) ? p.features.filter(x => x !== f) : [...p.features, f] })));
    const ok = () => { if (step === 0)
        return d.photos.length > 0; if (step === 1)
        return d.name.trim().length > 1; if (step === 3)
        return !!d.category; if (step === 4)
        return !!d.engine; if (step === 5)
        return d.pubRate > 0 && d.broRate > 0; return true; };
    const STEPS = ["Photos", "Name", "Color", "Category", "Specs", "Pricing", "Features", "Financing"];
    return (React.createElement("div", { onClick: onClose, style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.9)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 400, backdropFilter: "blur(10px)", padding: 16 } },
        React.createElement("div", { onClick: e => e.stopPropagation(), className: "card", style: { width: 500, maxWidth: "95vw", maxHeight: "92vh", overflowY: "auto", padding: "22px 20px" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#00e5a0", fontSize: 9, textTransform: "uppercase", letterSpacing: 3, fontWeight: 600, marginBottom: 3 } },
                        "Add Vehicle \u00B7 Step ",
                        step + 1,
                        "/",
                        STEPS.length),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 18, fontWeight: 700 } }, STEPS[step])),
                React.createElement("button", { onClick: onClose, style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#aaa", fontSize: 13, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" } }, "\u2715")),
            React.createElement("div", { style: { height: 3, background: "rgba(255,255,255,.08)", borderRadius: 2, marginBottom: 18, overflow: "hidden" } },
                React.createElement("div", { style: { height: "100%", width: Math.round(step / 7 * 100) + "%", background: "linear-gradient(90deg,#00e5a0,#00b8d9)", transition: "width .3s" } })),
            step === 0 && React.createElement("div", null,
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 7, marginBottom: 10 } }, Array.from({ length: 9 }).map((_, i) => { const ph = d.photos[i]; return (React.createElement("div", { key: i, className: "pslot", onClick: () => !ph && fref.current.click(), style: { aspectRatio: "4/3", borderRadius: 10, overflow: "hidden", background: "rgba(255,255,255,.04)", border: "1.5px " + (ph ? "solid transparent" : "dashed rgba(255,255,255,.12)"), cursor: ph ? "default" : "pointer", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" } }, ph ? (React.createElement(React.Fragment, null,
                    React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }),
                    i === 0 && React.createElement("div", { style: { position: "absolute", top: 3, left: 3, background: "#00e5a0", color: "#000", fontSize: 7, fontWeight: 800, borderRadius: 3, padding: "1px 5px" } }, "COVER"),
                    React.createElement("button", { className: "pdel", onClick: e => { e.stopPropagation(); setD(p => (Object.assign(Object.assign({}, p), { photos: p.photos.filter((_x, j) => j !== i) }))); }, style: { position: "absolute", top: 3, right: 3, background: "rgba(0,0,0,.75)", border: "none", borderRadius: "50%", color: "#fff", width: 20, height: 20, fontSize: 11, cursor: "pointer", lineHeight: 1 } }, "\u00D7"))) : (React.createElement("span", { style: { fontSize: i === 0 ? 24 : 16, opacity: i === 0 ? .9 : .3 } }, i === 0 ? "📷" : "+")))); })),
                React.createElement("input", { ref: fref, type: "file", accept: "image/*", multiple: true, style: { display: "none" }, onChange: e => addPics(e.target.files) }),
                React.createElement("button", { onClick: () => fref.current.click(), style: { width: "100%", background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 10, color: "#aaa", fontSize: 12, padding: 11, cursor: "pointer" } }, "+ Add more photos")),
            step === 1 && React.createElement("div", null,
                React.createElement("input", { value: d.name, onChange: e => S("name", e.target.value), placeholder: "e.g. Lamborghini Urus S", style: Object.assign(Object.assign({}, INP), { fontSize: 17, marginBottom: 12 }), autoFocus: true }),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "Year"),
                        React.createElement("input", { type: "number", value: d.year, onChange: e => S("year", +e.target.value), style: Object.assign(Object.assign({}, INP), { textAlign: "center", fontSize: 16, fontWeight: 700 }) })),
                    React.createElement("div", null,
                        React.createElement("label", { style: LBL }, "Min Age"),
                        React.createElement("input", { type: "number", value: d.minAge, onChange: e => S("minAge", +e.target.value), style: Object.assign(Object.assign({}, INP), { textAlign: "center", fontSize: 16, fontWeight: 700 }) })))),
            step === 2 && React.createElement("div", null,
                React.createElement("div", { style: { background: "linear-gradient(135deg," + (d.color) + "44," + (d.color) + "11)", border: "1.5px solid " + (d.color) + "66", borderRadius: 14, padding: "16px", display: "flex", justifyContent: "center", marginBottom: 14 } },
                    React.createElement(CarSVG, { color: d.color, size: 100 })),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 6, marginBottom: 10 } }, PALETTE.map(c => (React.createElement("div", { key: c.hex, onClick: () => { S("color", c.hex); S("colorName", c.name); }, style: { borderRadius: 8, overflow: "hidden", border: "2px solid " + (d.color === c.hex ? "#fff" : "transparent"), cursor: "pointer" } },
                    React.createElement("div", { style: { height: 30, background: c.hex, display: "flex", alignItems: "center", justifyContent: "center" } }, d.color === c.hex && React.createElement("span", { style: { color: c.hex === "#f0f0ee" ? "#000" : "#fff", fontSize: 12 } }, "\u2713")),
                    React.createElement("div", { style: { background: "rgba(255,255,255,.03)", padding: "3px", textAlign: "center" } },
                        React.createElement("span", { style: { color: "#aaa", fontSize: 7 } }, c.name)))))),
                React.createElement("input", { value: d.colorName, onChange: e => S("colorName", e.target.value), placeholder: "Custom color name", style: INP })),
            step === 3 && React.createElement("div", null, CATS.map(c => (React.createElement("div", { key: c, onClick: () => S("category", c), style: { background: d.category === c ? "rgba(0,229,160,.1)" : "rgba(255,255,255,.04)", border: "1.5px solid " + (d.category === c ? "#00e5a0" : "rgba(255,255,255,.08)"), borderRadius: 10, padding: "11px 14px", cursor: "pointer", display: "flex", justifyContent: "space-between", marginBottom: 7, fontSize: 13 } },
                React.createElement("span", { style: { color: d.category === c ? "#00e5a0" : "#ccc", fontWeight: d.category === c ? 700 : 400 } }, c),
                d.category === c && React.createElement("span", { style: { color: "#00e5a0" } }, "\u2713"))))),
            step === 4 && React.createElement("div", null,
                React.createElement("div", { style: { marginBottom: 12 } },
                    React.createElement("label", { style: LBL }, "Engine"),
                    React.createElement("input", { value: d.engine, onChange: e => S("engine", e.target.value), placeholder: "4.0L Twin-Turbo V8 \u00B7 666hp", style: INP })),
                React.createElement("div", { style: { marginBottom: 12 } },
                    React.createElement("label", { style: LBL }, "Seats"),
                    React.createElement("div", { style: { display: "flex", gap: 6 } }, [2, 4, 5, 6, 7, 8].map(n => (React.createElement("button", { key: n, onClick: () => S("seats", n), style: { flex: 1, padding: "9px", borderRadius: 9, border: "1.5px solid " + (d.seats === n ? "#00e5a0" : "rgba(255,255,255,.1)"), background: d.seats === n ? "rgba(0,229,160,.1)" : "rgba(255,255,255,.04)", color: d.seats === n ? "#00e5a0" : "#888", fontSize: 13, fontWeight: 700, cursor: "pointer" } }, n))))),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, [{ l: "Trans", k: "trans", opts: ["Automatic", "Manual", "DCT"] }, { l: "Fuel", k: "fuel", opts: ["Gasoline", "Electric", "Hybrid"] }].map(({ l, k, opts }) => (React.createElement("div", { key: k },
                    React.createElement("label", { style: LBL }, l),
                    opts.map(o => (React.createElement("div", { key: o, onClick: () => S(k, o), style: { padding: "9px 11px", borderRadius: 9, border: "1.5px solid " + (d[k] === o ? "#00e5a0" : "rgba(255,255,255,.08)"), background: d[k] === o ? "rgba(0,229,160,.08)" : "rgba(255,255,255,.03)", color: d[k] === o ? "#00e5a0" : "#888", fontSize: 12, cursor: "pointer", marginBottom: 6 } }, o)))))))),
            step === 5 && React.createElement("div", null,
                [{ l: "Public Rate", k: "pubRate", c: "#00e5a0", em: "👤" }, { l: "Broker Rate", k: "broRate", c: "#f5a623", em: "🤝" }].map(it => (React.createElement("div", { key: it.k, style: { background: "rgba(255,255,255,.03)", border: "1px solid " + (it.c) + "33", borderRadius: 14, padding: "16px", marginBottom: 12 } },
                    React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 } },
                        React.createElement("span", { style: { color: it.c, fontSize: 11, fontWeight: 600, textTransform: "uppercase" } },
                            it.em,
                            " ",
                            it.l),
                        React.createElement("span", { style: { fontFamily: "serif", fontSize: 26, fontWeight: 700, color: it.c } },
                            "$",
                            d[it.k],
                            React.createElement("span", { style: { fontSize: 12, color: "#555", fontWeight: 400 } }, "/d"))),
                    React.createElement("input", { type: "range", min: 50, max: 2000, step: 25, value: d[it.k], onChange: e => S(it.k, +e.target.value), style: { accentColor: it.c } })))),
                d.pubRate > 0 && d.broRate > 0 && React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.15)", borderRadius: 9, padding: "10px 14px", display: "flex", justifyContent: "space-between" } },
                    React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Broker margin"),
                    React.createElement("span", { style: { color: "#00e5a0", fontWeight: 700 } },
                        "+$",
                        d.pubRate - d.broRate,
                        "/day"))),
            step === 6 && React.createElement("div", null,
                React.createElement("textarea", { value: d.desc, onChange: e => S("desc", e.target.value), placeholder: "Describe this vehicle\u2026", rows: 2, style: Object.assign(Object.assign({}, INP), { resize: "vertical", lineHeight: 1.6, marginBottom: 10 }) }),
                React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6 } }, FEATS.map(f => { const on = d.features.includes(f); return (React.createElement("div", { key: f, onClick: () => toggleF(f), style: { padding: "7px 12px", borderRadius: 20, border: "1.5px solid " + (on ? "#00e5a0" : "rgba(255,255,255,.1)"), background: on ? "rgba(0,229,160,.12)" : "rgba(255,255,255,.03)", color: on ? "#00e5a0" : "#888", fontSize: 12, fontWeight: on ? 600 : 400, cursor: "pointer", userSelect: "none" } },
                    on && "✓ ",
                    f)); }))),
            step === 7 && React.createElement("div", null,
                React.createElement("div", { style: { color: "#888", fontSize: 12, marginBottom: 14 } }, "Optional: track your financing details for this vehicle."),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, [["Car Cost ($)", "carCost", "number"], ["Monthly Payment ($)", "monthlyPayment", "number"], ["Payments Made", "paymentsMade", "number"], ["Payment Start", "paymentStart", "date"]].map(([l, k, t]) => (React.createElement("div", { key: k },
                    React.createElement("label", { style: LBL }, l),
                    React.createElement("input", { type: t, value: d[k] || "", onChange: e => S(k, t === "number" ? +e.target.value : e.target.value), style: INP }))))),
                d.carCost > 0 && d.monthlyPayment > 0 && React.createElement("div", { style: { marginTop: 14, background: "rgba(167,139,250,.06)", border: "1px solid rgba(167,139,250,.15)", borderRadius: 10, padding: "12px 14px" } },
                    React.createElement("div", { style: { color: "#a78bfa", fontWeight: 700, fontSize: 12, marginBottom: 8 } }, "\uD83D\uDCB3 Financing Preview"),
                    React.createElement("div", { style: { display: "flex", gap: 16, flexWrap: "wrap" } },
                        React.createElement("span", { style: { color: "#888", fontSize: 11 } },
                            "Total paid: ",
                            React.createElement("b", { style: { color: "#a78bfa" } }, money(d.paymentsMade * d.monthlyPayment))),
                        React.createElement("span", { style: { color: "#888", fontSize: 11 } },
                            "Remaining: ",
                            React.createElement("b", { style: { color: "#e05c5c" } }, money(d.carCost - d.paymentsMade * d.monthlyPayment))),
                        React.createElement("span", { style: { color: "#888", fontSize: 11 } },
                            "Equity: ",
                            React.createElement("b", { style: { color: "#00e5a0" } },
                                pct(d.paymentsMade * d.monthlyPayment, d.carCost),
                                "%"))))),
            React.createElement("div", { style: { display: "flex", gap: 9, marginTop: 18 } },
                step > 0 && React.createElement("button", { onClick: () => setStep(s => s - 1), style: { flex: 1, background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 11, color: "#888", fontWeight: 600, fontSize: 14, padding: "13px", cursor: "pointer" } }, "\u2190 Back"),
                step < 7 ? React.createElement("button", { onClick: () => ok() && setStep(s => s + 1), style: { flex: 2, background: ok() ? "linear-gradient(135deg,#fff,#e0e0e0)" : "rgba(255,255,255,.06)", border: "none", borderRadius: 11, color: ok() ? "#000" : "#333", fontWeight: 800, fontSize: 14, padding: "13px", cursor: ok() ? "pointer" : "default" } }, "Continue \u2192")
                    : React.createElement("button", { onClick: () => onSave(Object.assign(Object.assign({}, d), { id: Date.now(), short: d.name.split(" ").slice(-2).join(" "), status: "available", reason: "", returnDT: "", renterName: "", renterPhone: "", renterEmail: "", renterType: "public", rentStart: "", rentEnd: "", mileage: 0, notes: "" })), style: { flex: 2, background: "linear-gradient(135deg,#00e5a0,#00b8d9)", border: "none", borderRadius: 11, color: "#000", fontWeight: 800, fontSize: 14, padding: "13px", cursor: "pointer" } }, "\uD83D\uDE80 Add to Fleet")))));
}
// ── MAIN APP ──────────────────────────────────────────────────────────────────
// ── USERS TAB (admin only) ────────────────────────────────────────────────────
function UsersTab() {
    var token = localStorage.getItem("fc_auth_token");
    var myId = (function(){ try{ return JSON.parse(localStorage.getItem("fc_auth_user")||"{}").id; }catch(e){ return null; } })();
    var _a = React.useState([]), users = _a[0], setUsers = _a[1];
    var _b = React.useState(true), loading = _b[0], setLoading = _b[1];
    var _c = React.useState(null), saving = _c[0], setSaving = _c[1];
    var _d = React.useState(""), search = _d[0], setSearch = _d[1];
    var _e = React.useState(""), error = _e[0], setError = _e[1];
    var _f = React.useState(""), success = _f[0], setSuccess = _f[1];
    var _g = React.useState(false), creating = _g[0], setCreating = _g[1];
    var _h = React.useState({ name:"", email:"", role:"customer", phone:"", dob:"", license:"" }), newForm = _h[0], setNewForm = _h[1];
    var _i = React.useState(null), created = _i[0], setCreated = _i[1];
    function load() {
        fetch("/api/users", { headers: { "x-auth-token": token } })
            .then(function(r){ return r.json(); })
            .then(function(d){ setUsers(Array.isArray(d) ? d : []); setLoading(false); })
            .catch(function(){ setLoading(false); });
    }
    React.useEffect(load, []);
    function doSetRole(user, role) {
        setSaving(user.id); setError(""); setSuccess("");
        fetch("/api/users/" + user.id, {
            method: "PUT",
            headers: { "Content-Type": "application/json", "x-auth-token": token },
            body: JSON.stringify({ role: role })
        }).then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
        .then(function(res) {
            if (!res.ok) { setError(res.d.error || "Failed"); setSaving(null); return; }
            setUsers(function(p){ return p.map(function(u){ return u.id === user.id ? Object.assign({}, u, { role: role }) : u; }); });
            setSuccess(user.name + " is now " + role);
            setTimeout(function(){ setSuccess(""); }, 3000);
            setSaving(null);
        })
        .catch(function(e){ setError(e.message); setSaving(null); });
    }
    function doCreate() {
        if (!newForm.name || !newForm.email) { setError("Name and email are required"); return; }
        setSaving("new"); setError("");
        fetch("/api/users/create", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-auth-token": token },
            body: JSON.stringify(newForm)
        }).then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
        .then(function(res) {
            if (!res.ok) { setError(res.d.error || "Failed"); setSaving(null); return; }
            setUsers(function(p){ return p.concat([res.d]); });
            setCreated(res.d); setCreating(false);
            setNewForm({ name:"", email:"", role:"customer", phone:"", dob:"", license:"" });
            setSaving(null);
        })
        .catch(function(e){ setError(e.message); setSaving(null); });
    }
    function doRemove(user) {
        if (!confirm("Remove " + user.name + "? This cannot be undone.")) return;
        fetch("/api/users/" + user.id, { method: "DELETE", headers: { "x-auth-token": token } })
            .then(function(r){ if (r.ok) setUsers(function(p){ return p.filter(function(u){ return u.id !== user.id; }); }); });
    }
    var ROLES = ["customer", "broker", "porter", "admin"];
    var RC = { admin: "#a78bfa", broker: "#f5a623", porter: "#60a5fa", customer: "#00e5a0" };
    var RI = { admin: "ADMIN", broker: "BROKER", porter: "PORTER", customer: "CLIENT" };
    var INP2 = { background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: 9, color: "#fff", padding: "9px 13px", fontSize: 12, outline: "none", boxSizing: "border-box", width: "100%" };
    var filtered = users.filter(function(u) {
        if (!search) return true;
        var q = search.toLowerCase();
        return (u.name||"").toLowerCase().indexOf(q) >= 0 ||
               (u.email||"").toLowerCase().indexOf(q) >= 0 ||
               (u.username||"").toLowerCase().indexOf(q) >= 0;
    });
    return React.createElement("div", { style: { padding: "20px 24px" } },
        /* Header */
        React.createElement("div", { style: { marginBottom: 18 } },
            React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#a78bfa", textTransform: "uppercase", fontWeight: 600, marginBottom: 8 } }, "User Management"),
            React.createElement("div", { style: { color: "#555", fontSize: 12, marginBottom: 14 } }, "Manage user accounts and portal access. Create accounts and send credentials manually."),
            React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 10 } },
                React.createElement("input", { value: search, onChange: function(e){ setSearch(e.target.value); }, placeholder: "Search by name, email, username...", style: Object.assign({}, INP2, { flex: 1, maxWidth: 300 }) }),
                React.createElement("button", {
                    onClick: function(){ setCreating(function(v){ return !v; }); setError(""); setCreated(null); },
                    style: { background: creating ? "rgba(167,139,250,.15)" : "linear-gradient(135deg,#a78bfa,#7c3aed)", border: "1px solid rgba(167,139,250,.4)", borderRadius: 9, color: "#fff", fontSize: 12, fontWeight: 700, padding: "9px 16px", cursor: "pointer" }
                }, creating ? "Cancel" : "+ Create Account"),
                React.createElement("span", { style: { color: "#444", fontSize: 11 } }, filtered.length + " user" + (filtered.length !== 1 ? "s" : ""))),
            /* Role summary */
            React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } },
                ROLES.map(function(r) {
                    var cnt = users.filter(function(u){ return u.role === r; }).length;
                    return React.createElement("div", { key: r, style: { background: "rgba(255,255,255,.04)", border: "1px solid #1e1e2e", borderRadius: 20, padding: "4px 12px", fontSize: 11, color: RC[r], display: "flex", gap: 6, alignItems: "center" } },
                        r.charAt(0).toUpperCase() + r.slice(1),
                        React.createElement("span", { style: { background: RC[r] + "22", borderRadius: 20, padding: "1px 6px", fontWeight: 700 } }, cnt));
                }))),
        /* Create form */
        creating && React.createElement("div", { style: { background: "rgba(167,139,250,.06)", border: "1px solid rgba(167,139,250,.2)", borderRadius: 14, padding: "18px 20px", marginBottom: 18 } },
            React.createElement("div", { style: { color: "#a78bfa", fontWeight: 700, fontSize: 13, marginBottom: 14 } }, "Create Account for Someone"),
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 } },
                [["Full Name","name","text"],["Email","email","email"],["Phone","phone","tel"],["Date of Birth","dob","date"],["License #","license","text"]].map(function(arr) {
                    var l = arr[0], k = arr[1], t = arr[2];
                    return React.createElement("div", { key: k },
                        React.createElement("div", { style: { color: "#555", fontSize: 10, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 } }, l),
                        React.createElement("input", { type: t, value: newForm[k] || "", onChange: function(e){ var v = e.target.value; setNewForm(function(p){ var n = Object.assign({}, p); n[k] = v; return n; }); }, style: INP2 }));
                })),
            React.createElement("div", { style: { marginBottom: 12 } },
                React.createElement("div", { style: { color: "#555", fontSize: 10, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 } }, "Role"),
                React.createElement("select", { value: newForm.role, onChange: function(e){ var v = e.target.value; setNewForm(function(p){ return Object.assign({}, p, { role: v }); }); }, style: Object.assign({}, INP2, { cursor: "pointer" }) },
                    ROLES.map(function(r){ return React.createElement("option", { key: r, value: r, style: { background: "#1a1a26" } }, r.charAt(0).toUpperCase() + r.slice(1)); }))),
            React.createElement("button", {
                onClick: doCreate, disabled: saving === "new",
                style: { background: saving === "new" ? "rgba(255,255,255,.08)" : "linear-gradient(135deg,#a78bfa,#7c3aed)", border: "none", borderRadius: 10, color: saving === "new" ? "rgba(255,255,255,.3)" : "#fff", fontWeight: 800, fontSize: 13, padding: "11px 20px", cursor: saving === "new" ? "default" : "pointer" }
            }, saving === "new" ? "Creating..." : "Create Account")),
        /* Created success */
        created && React.createElement("div", { style: { background: "rgba(0,229,160,.08)", border: "1px solid rgba(0,229,160,.25)", borderRadius: 12, padding: "16px 18px", marginBottom: 18 } },
            React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 13, marginBottom: 8 } }, "Account created for " + created.name),
            React.createElement("div", { style: { color: "#888", fontSize: 12, marginBottom: 4 } }, "Email: " + created.email),
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 } },
                React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Temporary password:"),
                React.createElement("code", { style: { background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: 6, padding: "5px 12px", color: "#f5a623", fontSize: 14, fontWeight: 700, letterSpacing: 1 } }, created.tempPassword)),
            React.createElement("div", { style: { color: "#555", fontSize: 11, marginBottom: 10 } }, "Share these credentials — the user can log in and set their own password via profile."),
            React.createElement("button", { onClick: function(){ setCreated(null); }, style: { background: "none", border: "1px solid #2a2a3a", borderRadius: 8, color: "#555", fontSize: 11, padding: "5px 12px", cursor: "pointer" } }, "Dismiss")),
        /* Error / success */
        error && React.createElement("div", { style: { background: "rgba(224,92,92,.1)", border: "1px solid rgba(224,92,92,.3)", borderRadius: 9, padding: "10px 14px", color: "#e05c5c", fontSize: 12, marginBottom: 14 } }, error),
        success && React.createElement("div", { style: { background: "rgba(0,229,160,.08)", border: "1px solid rgba(0,229,160,.25)", borderRadius: 9, padding: "10px 14px", color: "#00e5a0", fontSize: 12, marginBottom: 14 } }, success),
        /* User list */
        loading && React.createElement("div", { style: { color: "#444", padding: "40px", textAlign: "center" } }, "Loading users..."),
        !loading && React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } },
            filtered.map(function(u) {
                var col = RC[u.role] || "#888";
                var isSelf = u.id === myId;
                return React.createElement("div", { key: u.id, style: { background: "#0f1117", border: "1px solid " + (u.role === "admin" ? "rgba(167,139,250,.25)" : "#1e1e2e"), borderRadius: 14, padding: "14px 18px" } },
                    React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap" } },
                        /* Avatar */
                        React.createElement("div", { style: { width: 46, height: 46, borderRadius: 12, background: col + "18", border: "1px solid " + col + "44", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
                            React.createElement("span", { style: { color: col, fontSize: 10, fontWeight: 800, letterSpacing: .5 } }, RI[u.role] || "USER")),
                        /* Info */
                        React.createElement("div", { style: { flex: 1, minWidth: 200 } },
                            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 3 } },
                                React.createElement("span", { style: { color: "#fff", fontWeight: 700, fontSize: 14 } }, u.name),
                                isSelf && React.createElement("span", { style: { background: "rgba(255,255,255,.06)", color: "#555", borderRadius: 20, padding: "1px 8px", fontSize: 9, fontWeight: 700 } }, "YOU"),
                                React.createElement("span", { style: { background: col + "18", color: col, border: "1px solid " + col + "44", borderRadius: 20, padding: "2px 10px", fontSize: 10, fontWeight: 700 } }, u.role.toUpperCase())),
                            u.username && React.createElement("div", { style: { color: "#555", fontSize: 11, marginBottom: 2 } }, "@" + u.username),
                            React.createElement("div", { style: { color: "#555", fontSize: 11 } }, u.email),
                            u.phone && React.createElement("div", { style: { color: "#444", fontSize: 11, marginTop: 1 } }, "Phone: " + u.phone),
                            u.address && React.createElement("div", { style: { color: "#444", fontSize: 11, marginTop: 1 } }, "Address: " + u.address),
                            u.license && React.createElement("div", { style: { color: "#444", fontSize: 11, marginTop: 1 } }, "License: " + u.license),
                            React.createElement("div", { style: { color: "#333", fontSize: 10, marginTop: 4 } },
                                "Joined " + new Date(u.createdAt || Date.now()).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
                                "  |  " + (u.profileComplete ? "Profile complete" : "Profile incomplete"))),
                        /* Controls */
                        !isSelf && React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8, flexShrink: 0, alignItems: "flex-end" } },
                            React.createElement("select", {
                                value: u.role,
                                disabled: saving === u.id,
                                onChange: function(e){ var r = e.target.value; doSetRole(u, r); },
                                style: { background: "#1a1a26", border: "1px solid " + col + "55", borderRadius: 9, color: col, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", outline: "none" }
                            }, ROLES.map(function(r){ return React.createElement("option", { key: r, value: r, style: { color: "#fff", background: "#1a1a26" } }, r.charAt(0).toUpperCase() + r.slice(1)); })),
                            saving === u.id && React.createElement("span", { style: { color: "#555", fontSize: 11 } }, "Saving..."),
                            React.createElement("button", {
                                onClick: function(){ doRemove(u); },
                                style: { background: "rgba(224,92,92,.08)", border: "1px solid rgba(224,92,92,.2)", borderRadius: 9, color: "#e05c5c", fontSize: 11, fontWeight: 600, padding: "6px 12px", cursor: "pointer" }
                            }, "Remove"))));
            }),
            filtered.length === 0 && React.createElement("div", { style: { color: "#444", textAlign: "center", padding: "40px", fontSize: 13 } }, "No users found.")));
}

function App() {
    const [cars, setCars] = usePersisted("fc_cars", CARS_INIT);
    const [clients, setClients] = usePersisted("fc_clients", CLIENTS_INIT);
    const [history, setHistory] = usePersisted("fc_history", HISTORY_INIT);
    const [expenses, setExpenses] = usePersisted("fc_expenses", EXPENSES_INIT);
    const [jobs, setJobs] = usePersisted("fc_jobs", PJOBS_INIT);
    const [bookings, setBookings] = usePersisted("fc_bookings", []);
    const [tab, setTab] = useState("fleet");
    const [addingCar, setAddingCar] = useState(false);
    // Reset all data to defaults
    function resetData() { if (window.FC_RESET) { window.FC_RESET(); } else { if (!window.confirm("Reset ALL data to defaults? This cannot be undone.")) return; localStorage.clear(); window.location.reload(); } }
    const avail = cars.filter(c => c.status === "available").length;
    const rented = cars.filter(c => c.status === "rented").length;
    const repair = cars.filter(c => c.status === "maintenance").length;
    const monthlyOut = cars.reduce((a, c) => a + (c.monthlyPayment || 0), 0);
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#08090e", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#fff" } },
        React.createElement("style", null, CSS),
        React.createElement("div", { style: { height: 60, borderBottom: "1px solid #131320", background: "#0a0b11", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", position: "sticky", top: 0, zIndex: 50, gap: 16 } },
            /* Logo + Brand */
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, flexShrink: 0 } },
                React.createElement("img", { src: "/logo.png", style: { height: 32, width: "auto", objectFit: "contain" }, alt: "TMT" }),
                React.createElement("div", null,
                    React.createElement("div", { style: { fontFamily: "Georgia,serif", fontSize: 13, fontWeight: 800, color: "#fff", letterSpacing: .5, lineHeight: 1 } }, "Fleet Command"),
                    React.createElement("div", { style: { fontSize: 9, letterSpacing: 3, color: "#a78bfa", textTransform: "uppercase", fontWeight: 700, marginTop: 2 } }, "Admin Portal"))),
            /* KPI strip - Monthly out */
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 20, flex: 1, justifyContent: "center", flexWrap: "nowrap", overflow: "hidden" } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 5, flexShrink: 0 } },
                    React.createElement("span", { style: { color: "#555", fontSize: 10, textTransform: "uppercase", letterSpacing: .8 } }, "Monthly Out"),
                    React.createElement("span", { style: { color: "#e05c5c", fontFamily: "serif", fontSize: 15, fontWeight: 800 } }, "$" + monthlyOut.toLocaleString()))),
            /* Actions */
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, flexShrink: 0 } },
                React.createElement("button", { onClick: function() { setAddingCar(true); }, style: { background: "linear-gradient(135deg,#00e5a0,#00b8d9)", border: "none", borderRadius: 9, color: "#000", fontSize: 12, fontWeight: 800, padding: "9px 18px", cursor: "pointer", whiteSpace: "nowrap" } }, "+ Add Vehicle"),
                React.createElement("button", { onClick: resetData, style: { background: "rgba(224,92,92,.1)", border: "1px solid rgba(224,92,92,.25)", borderRadius: 9, color: "#e05c5c", fontSize: 11, fontWeight: 600, padding: "9px 12px", cursor: "pointer", whiteSpace: "nowrap" } }, "↺ Reset"),
                window.FC_AvatarMenu ? React.createElement(window.FC_AvatarMenu) : React.createElement("div", { style: { width: 34, height: 34, borderRadius: "50%", background: "rgba(167,139,250,.2)", border: "1px solid #a78bfa44", display: "flex", alignItems: "center", justifyContent: "center", color: "#a78bfa", fontSize: 11, fontWeight: 800 } }, "A"))),
        React.createElement("div", { style: { background: "#0a0b11", borderBottom: "1px solid #131320", padding: "10px 24px", display: "flex", gap: 16, overflowX: "auto" } }, [{ l: "Available", v: avail, c: "#00e5a0" }, { l: "Out", v: rented, c: "#f5a623" }, { l: "In Repair", v: repair, c: "#e05c5c" }, { l: "Clients", v: clients.length, c: "#60a5fa" }, { l: "Active Rentals", v: history.filter(h => h.status === "active").length, c: "#f5a623" }, { l: "Revenue", v: "$" + history.filter(h => h.status === "returned").reduce((a, h) => a + h.amount, 0).toLocaleString(), c: "#00e5a0" }].map(s => (React.createElement("div", { key: s.l, style: { flexShrink: 0, display: "flex", alignItems: "center", gap: 7 } },
            React.createElement("span", { style: { color: s.c, fontFamily: "serif", fontSize: 16, fontWeight: 800 } }, s.v),
            React.createElement("span", { style: { color: "#444", fontSize: 10, textTransform: "uppercase", letterSpacing: .8 } }, s.l))))),
        React.createElement("div", { style: { borderBottom: "1px solid #131320", padding: "0 24px", display: "flex", gap: 0, overflowX: "auto" } }, [["fleet", "🚗 Fleet"], ["financing", "💳 Financing"], ["earnings", "💰 Earnings"], ["history", "📋 History"], ["clients", "👥 Clients"], ["users", "👮 Users"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "transparent", border: "none", borderBottom: "2px solid " + (tab === k ? "#a78bfa" : "transparent"), color: tab === k ? "#a78bfa" : "#555", fontWeight: tab === k ? 700 : 400, fontSize: 13, padding: "14px 18px", cursor: "pointer", whiteSpace: "nowrap", transition: "all .15s" } }, l)))),
        tab === "fleet" && React.createElement(FleetTab, { cars: cars, setCars: setCars, history: history }),
        tab === "financing" && React.createElement(FinancingTab, { cars: cars, setCars: setCars, history: history, expenses: expenses }),
        tab === "earnings" && React.createElement(EarningsTab, { cars: cars, history: history, expenses: expenses, setExpenses: setExpenses }),
        tab === "history" && React.createElement(HistoryTab, { cars: cars, clients: clients, history: history }),
        tab === "clients" && React.createElement(ClientsTab, { clients: clients, setClients: setClients, history: history, cars: cars }),
        tab === "users" && React.createElement(UsersTab, null),
        addingCar && React.createElement(AddVehicleModal, { onClose: () => setAddingCar(false), onSave: c => { setCars(p => [...p, c]); setAddingCar(false); } })));
}

// ── Error Boundary ────────────────────────────────────────────────────────────
var ErrorBoundary = (function() {
    function ErrorBoundary(props) {
        React.Component.call(this, props);
        this.state = { error: null };
    }
    ErrorBoundary.prototype = Object.create(React.Component.prototype);
    ErrorBoundary.prototype.constructor = ErrorBoundary;
    ErrorBoundary.getDerivedStateFromError = function(err) {
        return { error: err };
    };
    ErrorBoundary.prototype.componentDidCatch = function(err, info) {
        console.error("Admin Error:", err, info);
    };
    ErrorBoundary.prototype.render = function() {
        if (this.state.error) {
            var msg = (this.state.error.stack || this.state.error.toString() || "Unknown error").slice(0, 600);
            return React.createElement("div", { style: { minHeight: "100vh", background: "#08090e", color: "#fff", fontFamily: "monospace", padding: "40px 32px" } },
                React.createElement("div", { style: { fontSize: 32, marginBottom: 12 } }, "⚠️"),
                React.createElement("h2", { style: { color: "#e05c5c", fontSize: 20, marginBottom: 16, fontFamily: "sans-serif" } }, "Admin Portal Error"),
                React.createElement("pre", { style: { background: "#0f1117", border: "1px solid #2a2a3a", borderRadius: 10, padding: "14px", color: "#f5a623", fontSize: 11, whiteSpace: "pre-wrap", wordBreak: "break-all", marginBottom: 20, maxHeight: 280, overflowY: "auto" } }, msg),
                React.createElement("div", { style: { display: "flex", gap: 12 } },
                    React.createElement("button", { onClick: function() { window.location.reload(); }, style: { background: "#1e1e2e", border: "1px solid #2a2a3a", borderRadius: 9, color: "#fff", padding: "10px 20px", cursor: "pointer", fontSize: 13 } }, "Reload"),
                    React.createElement("button", { onClick: function() { Object.keys(localStorage).filter(function(k){ return k.startsWith("fc_"); }).forEach(function(k){ localStorage.removeItem(k); }); window.location.reload(); }, style: { background: "rgba(224,92,92,.15)", border: "1px solid rgba(224,92,92,.3)", borderRadius: 9, color: "#e05c5c", padding: "10px 20px", cursor: "pointer", fontSize: 13 } }, "Clear Data & Reload")));
        }
        return this.props.children;
    };
    return ErrorBoundary;
}());


const _root = ReactDOM.createRoot(document.getElementById("root"));
_root.render(React.createElement(ErrorBoundary, null, React.createElement(App)));

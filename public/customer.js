"use strict";
const { useState, useRef, useEffect, useCallback, useMemo } = React;
// ── DATA ──────────────────────────────────────────────────────────────────────
const FLEET = []
const MY_RENTALS = []
const REVIEWS = [
    { id: 1, carId: 1, author: "D. Kim", stars: 5, date: "2026-05-01", text: "Absolutely insane car. Turned heads everywhere. Pickup was smooth, porter was professional." },
    { id: 2, carId: 1, author: "M. Hassan", stars: 5, date: "2026-04-18", text: "Best rental experience I've ever had. The Urus is a beast. Will definitely book again." },
    { id: 3, carId: 5, author: "L. Fontaine", stars: 5, date: "2026-05-10", text: "Nothing else compares. The Cullinan is on another level entirely. Pure magic." },
    { id: 4, carId: 5, author: "T. Williams", stars: 5, date: "2026-05-05", text: "Worth every penny. The starlight headliner alone made it worth it." },
    { id: 5, carId: 2, author: "R. Santos", stars: 5, date: "2026-04-22", text: "X6M is a monster. Fast delivery, perfect condition, no issues at all." },
    { id: 6, carId: 3, author: "A. Chen", stars: 5, date: "2026-04-28", text: "The S580 is pure elegance. Smooth, quiet, and impossibly comfortable." },
];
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
const CSS = `*{box-sizing:border-box}body{margin:0}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#e0e0e0;border-radius:3px}.card-w{background:#fff;border:1px solid #efefef;border-radius:16px;overflow:hidden}.ch{transition:transform .2s,box-shadow .2s}.ch:hover{transform:translateY(-3px);box-shadow:0 12px 40px rgba(0,0,0,.1)}`;
const TODAY = "2026-05-20";
function money(n) { return "$" + (+n).toLocaleString(); }
function dl(dt) { if (!dt)
    return null; return Math.round((new Date(dt.split("T")[0]) - new Date(TODAY)) / 86400000); }
function uc(d) { if (d === null)
    return "#888"; if (d < 0)
    return "#e05c5c"; if (d === 0)
    return "#f5a623"; if (d <= 2)
    return "#ffd166"; return "#22c55e"; }
function Stars({ n, size }) { return React.createElement("span", { style: { color: "#f5a623", fontSize: size || 13 } }, Array.from({ length: 5 }).map((_, i) => React.createElement("span", { key: i }, i < n ? "★" : "☆"))); }
function CarSVG({ color, size }) { const s = size || 72; return (React.createElement("svg", { viewBox: "0 0 80 40", width: s, height: s * .5 },
    React.createElement("rect", { x: "8", y: "18", width: "64", height: "16", rx: "4", fill: color }),
    React.createElement("path", { d: "M18 18L26 8L54 8L62 18", fill: color }),
    React.createElement("rect", { x: "28", y: "10", width: "10", height: "8", rx: "2", fill: "rgba(180,220,255,.5)" }),
    React.createElement("rect", { x: "42", y: "10", width: "10", height: "8", rx: "2", fill: "rgba(180,220,255,.5)" }),
    React.createElement("circle", { cx: "22", cy: "34", r: "5", fill: "#1a1a1a" }),
    React.createElement("circle", { cx: "22", cy: "34", r: "2.5", fill: "#444" }),
    React.createElement("circle", { cx: "58", cy: "34", r: "5", fill: "#1a1a1a" }),
    React.createElement("circle", { cx: "58", cy: "34", r: "2.5", fill: "#444" }),
    React.createElement("rect", { x: "8", y: "22", width: "6", height: "4", rx: "1", fill: "rgba(255,240,100,.8)" }),
    React.createElement("rect", { x: "66", y: "22", width: "6", height: "4", rx: "1", fill: "rgba(255,80,80,.6)" }))); }
// ── LISTING PAGE ──────────────────────────────────────────────────────────────
function ListingPage({ car, myRentals, onBack, onBook }) {
    const [start, setStart] = useState("");
    const [end, setEnd] = useState("");
    const [tab, setTab] = useState("overview");
    const days = (start && end) ? Math.max(0, Math.round((new Date(end) - new Date(start)) / 86400000)) : 0;
    const fee = Math.round(car.pubRate * days * .12);
    const ph = car.photos && car.photos[0];
    const carReviews = REVIEWS.filter(r => r.carId === car.id);
    const activeRental = myRentals.find(r => r.carId === car.id && r.status === "active");
    const d = dl(car.returnDT);
    const isAvail = car.status === "available";
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#fff", color: "#111", fontFamily: "inherit" } },
        React.createElement("div", { style: { height: 52, borderBottom: "1px solid #efefef", display: "flex", alignItems: "center", padding: "0 20px", position: "sticky", top: 0, background: "rgba(255,255,255,.95)", backdropFilter: "blur(8px)", zIndex: 50, gap: 12 } },
            React.createElement("button", { onClick: onBack, style: { background: "none", border: "1px solid #e0e0e0", borderRadius: 8, color: "#333", fontSize: 12, fontWeight: 600, padding: "6px 14px", cursor: "pointer" } }, "\u2190 Back"),
            React.createElement("span", { style: { fontWeight: 700, fontSize: 14, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, car.name),
            React.createElement("span", { style: { background: isAvail ? "#f0fff4" : "#fff8f0", color: isAvail ? "#16a34a" : "#d97706", border: "1px solid " + (isAvail ? "#86efac" : "#fcd34d"), borderRadius: 20, padding: "3px 11px", fontSize: 11, fontWeight: 700 } }, isAvail ? "Available" : d === 0 ? "Returns Today" : d > 0 ? d + "d away" : "Unavailable")),
        React.createElement("div", { style: { height: 300, background: ph ? "#111" : car.color + "18", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative" } },
            ph ? React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement("div", { style: { transform: "scale(3)", marginTop: 20 } },
                React.createElement(CarSVG, { color: car.color, size: 80 })),
            React.createElement("div", { style: { position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent,rgba(0,0,0,.5))", padding: "40px 20px 16px" } },
                React.createElement("div", { style: { color: "rgba(255,255,255,.7)", fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1 } }, car.category),
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 26, fontWeight: 700, lineHeight: 1.2 } }, car.name))),
        React.createElement("div", { style: { maxWidth: 860, margin: "0 auto", padding: "0 20px" } },
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderBottom: "1px solid #efefef", flexWrap: "wrap" } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 5 } },
                    React.createElement(Stars, { n: 5 }),
                    React.createElement("span", { style: { fontWeight: 700, fontSize: 13 } }, car.rating),
                    React.createElement("span", { style: { color: "#888", fontSize: 12 } },
                        "(",
                        car.trips,
                        " trips)")),
                React.createElement("span", { style: { color: "#888", fontSize: 13 } }, "\uD83D\uDCCD Miami, FL"),
                React.createElement("span", { style: { color: "#888", fontSize: 13 } },
                    "\uD83D\uDCC5 ",
                    car.year),
                React.createElement("span", { style: { color: "#888", fontSize: 13 } },
                    car.seats,
                    " seats \u00B7 ",
                    car.trans)),
            React.createElement("div", { style: { display: "flex", gap: 28, alignItems: "flex-start", flexWrap: "wrap", paddingTop: 20 } },
                React.createElement("div", { style: { flex: 1, minWidth: 260 } },
                    React.createElement("div", { style: { display: "flex", gap: 0, marginBottom: 20, borderBottom: "1px solid #efefef" } }, [["overview", "Overview"], ["features", "Features"], ["reviews", "Reviews (" + carReviews.length + ")"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "none", border: "none", borderBottom: "2px solid " + (tab === k ? "#111" : "transparent"), color: tab === k ? "#111" : "#888", fontWeight: tab === k ? 700 : 400, fontSize: 13, padding: "10px 14px", cursor: "pointer" } }, l)))),
                    tab === "overview" && React.createElement("div", null,
                        React.createElement("p", { style: { color: "#444", fontSize: 14, lineHeight: 1.8, marginBottom: 20 } }, car.desc),
                        React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "16px 18px", marginBottom: 20 } },
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginBottom: 12 } }, "Vehicle Specs"),
                            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, [["🏎️", "Engine", car.engine], ["💺", "Seats", car.seats + " passengers"], ["🚪", "Doors", car.doors + " doors"], ["⚡", "Transmission", car.trans], ["⛽", "Fuel Type", car.fuel], ["📅", "Model Year", car.year]].map(([ic, l, v]) => (React.createElement("div", { key: l, style: { display: "flex", gap: 9, alignItems: "flex-start" } },
                                React.createElement("span", { style: { fontSize: 16, flexShrink: 0 } }, ic),
                                React.createElement("div", null,
                                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: .8 } }, l),
                                    React.createElement("div", { style: { fontWeight: 600, fontSize: 12, marginTop: 1 } }, v))))))),
                        activeRental && React.createElement("div", { style: { background: "#fff8e1", border: "1px solid #fde68a", borderRadius: 12, padding: "14px 16px", marginBottom: 20 } },
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, color: "#92400e", marginBottom: 6 } }, "\u23F0 Your Active Rental"),
                            React.createElement("div", { style: { color: "#78350f", fontSize: 12 } },
                                "Currently rented through ",
                                React.createElement("strong", null, activeRental.end)),
                            React.createElement("button", { onClick: () => onBook(car, "extend"), style: { marginTop: 10, background: "#fff", border: "1px solid #fde68a", borderRadius: 8, color: "#92400e", fontWeight: 700, fontSize: 12, padding: "7px 14px", cursor: "pointer" } }, "\uD83D\uDCC5 Request Extension")),
                        React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px" } },
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginBottom: 10 } }, "What's included"),
                            [["🧼", "Fresh detail before every rental"], ["🛡️", "Basic insurance included"], ["📍", "Delivery available (+$30)"], ["📞", "24/7 support line"], ["🔑", "Contactless key handoff"]].map(([ic, t]) => (React.createElement("div", { key: t, style: { display: "flex", gap: 9, alignItems: "center", marginBottom: 7 } },
                                React.createElement("span", { style: { fontSize: 15 } }, ic),
                                React.createElement("span", { style: { color: "#444", fontSize: 13 } }, t)))))),
                    tab === "features" && React.createElement("div", null,
                        React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 } }, car.features.map(f => React.createElement("div", { key: f, style: { background: "#f5f5f5", color: "#333", borderRadius: 20, padding: "8px 14px", fontSize: 13, border: "1px solid #e8e8e8", display: "flex", alignItems: "center", gap: 6 } },
                            React.createElement("span", { style: { color: "#22c55e" } }, "\u2713"),
                            f)))),
                    tab === "reviews" && React.createElement("div", null,
                        carReviews.length === 0 && React.createElement("div", { style: { color: "#888", fontSize: 13, padding: "20px 0" } }, "No reviews yet \u2014 be the first!"),
                        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 12 } }, carReviews.map(r => (React.createElement("div", { key: r.id, style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px" } },
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 5 } },
                                React.createElement("div", { style: { fontWeight: 700, fontSize: 13 } }, r.author),
                                React.createElement("div", { style: { color: "#888", fontSize: 11 } }, r.date)),
                            React.createElement(Stars, { n: r.stars, size: 12 }),
                            React.createElement("p", { style: { color: "#444", fontSize: 13, lineHeight: 1.6, margin: "6px 0 0" } }, r.text))))))),
                React.createElement("div", { style: { width: 290, flexShrink: 0, position: "sticky", top: 60 } },
                    React.createElement("div", { style: { background: "#fff", border: "1px solid #e0e0e0", borderRadius: 16, padding: "20px", boxShadow: "0 8px 32px rgba(0,0,0,.1)" } },
                        React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 6, marginBottom: 4 } },
                            React.createElement("span", { style: { fontFamily: "serif", fontSize: 26, fontWeight: 800 } }, money(car.pubRate)),
                            React.createElement("span", { style: { color: "#888", fontSize: 13 } }, "/day")),
                        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 16 } },
                            React.createElement(Stars, { n: 5, size: 11 }),
                            React.createElement("span", { style: { fontWeight: 700, fontSize: 12 } }, car.rating),
                            React.createElement("span", { style: { color: "#888", fontSize: 11 } },
                                "\u00B7 ",
                                car.trips,
                                " trips")),
                        isAvail ? React.createElement(React.Fragment, null,
                            React.createElement("div", { style: { border: "1px solid #e0e0e0", borderRadius: 10, overflow: "hidden", marginBottom: 10 } },
                                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr" } },
                                    React.createElement("div", { style: { padding: "10px 12px", borderRight: "1px solid #e0e0e0" } },
                                        React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 3 } }, "Pick-up"),
                                        React.createElement("input", { type: "date", value: start, onChange: e => setStart(e.target.value), style: { border: "none", outline: "none", fontSize: 12, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })),
                                    React.createElement("div", { style: { padding: "10px 12px" } },
                                        React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 3 } }, "Return"),
                                        React.createElement("input", { type: "date", value: end, onChange: e => setEnd(e.target.value), style: { border: "none", outline: "none", fontSize: 12, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })))),
                            days > 0 && React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 9, padding: "10px", marginBottom: 10, fontSize: 12, color: "#555" } },
                                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 3 } },
                                    React.createElement("span", null,
                                        money(car.pubRate),
                                        " \u00D7 ",
                                        days,
                                        " day",
                                        days > 1 ? "s" : ""),
                                    React.createElement("span", null, money(car.pubRate * days))),
                                React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 6 } },
                                    React.createElement("span", null, "Service fee"),
                                    React.createElement("span", null, money(fee))),
                                React.createElement("div", { style: { borderTop: "1px solid #e0e0e0", paddingTop: 8, display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 14, color: "#111" } },
                                    React.createElement("span", null, "Total"),
                                    React.createElement("span", null, money(car.pubRate * days + fee)))),
                            React.createElement("button", { onClick: () => onBook(car, { start, end, days, total: car.pubRate * days + fee }), style: { width: "100%", background: days > 0 ? "#111" : "rgba(0,0,0,.85)", border: "none", borderRadius: 10, color: "#fff", fontSize: 14, fontWeight: 700, padding: "13px", cursor: "pointer" } }, days > 0 ? "Reserve — " + money(car.pubRate * days + fee) : "Check Availability"),
                            React.createElement("p", { style: { color: "#aaa", fontSize: 11, textAlign: "center", margin: "8px 0 0" } }, "You won't be charged yet")) : React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 10, padding: "14px", textAlign: "center" } },
                            React.createElement("div", { style: { fontSize: 22, marginBottom: 6 } }, "\uD83D\uDCC5"),
                            React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginBottom: 3 } }, "Currently Rented"),
                            React.createElement("div", { style: { color: "#888", fontSize: 12, marginBottom: 10 } },
                                "Returns ",
                                car.returnDT ? new Date(car.returnDT).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""),
                            React.createElement("button", { onClick: () => onBook(car, "notify"), style: { width: "100%", background: "#111", border: "none", borderRadius: 9, color: "#fff", fontSize: 13, fontWeight: 700, padding: "11px", cursor: "pointer" } }, "\uD83D\uDD14 Notify When Available"))),
                    React.createElement("div", { style: { marginTop: 14, background: "#f9f9f9", borderRadius: 12, padding: "12px 14px" } },
                        React.createElement("div", { style: { fontWeight: 700, fontSize: 12, marginBottom: 8 } }, "Need delivery?"),
                        React.createElement("div", { style: { color: "#888", fontSize: 12, marginBottom: 8 } }, "We can deliver the car directly to you for an additional $30 porter fee."),
                        React.createElement("button", { onClick: () => onBook(car, "delivery"), style: { width: "100%", background: "#fff", border: "1px solid #e0e0e0", borderRadius: 9, color: "#333", fontSize: 12, fontWeight: 600, padding: "9px", cursor: "pointer" } }, "\uD83D\uDCCD Add Delivery (+$30)")))))));
}
// ── BOOKING MODAL ─────────────────────────────────────────────────────────────
function BookingModal({ car, prefill, onConfirm, onClose }) {
    const isExtend = prefill === "extend";
    const isNotify = prefill === "notify";
    const isDelivery = prefill === "delivery";
    const [step, setStep] = useState(0);
    const [start, setStart] = useState(prefill && prefill.start ? prefill.start : "");
    const [end, setEnd] = useState(prefill && prefill.end ? prefill.end : "");
    const [delivery, setDelivery] = useState(isDelivery);
    const [address, setAddress] = useState("");
    const [name, setName] = useState("Marcus Williams");
    const [phone, setPhone] = useState("(305) 441-7823");
    const [email, setEmail] = useState("marcus.w@gmail.com");
    const [notes, setNotes] = useState("");
    const [sig, setSig] = useState("");
    const [signed, setSigned] = useState(false);
    const [notifyEmail, setNotifyEmail] = useState("marcus.w@gmail.com");
    const [notifyDone, setNotifyDone] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const days = (start && end) ? Math.max(0, Math.round((new Date(end) - new Date(start)) / 86400000)) : 0;
    const subtotal = car.pubRate * days;
    const fee = Math.round(subtotal * .12);
    const porterFee = delivery ? 30 : 0;
    const total = subtotal + fee + porterFee;
    const STEPS = ["Dates", "Details", "Review & Sign", "Confirmed"];
    if (isNotify)
        return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 400, backdropFilter: "blur(8px)", padding: 16 } },
            React.createElement("div", { style: { background: "#fff", borderRadius: 18, width: 360, maxWidth: "95vw", padding: "28px 24px" } },
                React.createElement("div", { style: { textAlign: "center", marginBottom: 20 } },
                    React.createElement("div", { style: { fontSize: 40, marginBottom: 8 } }, "\uD83D\uDD14"),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 20, fontWeight: 700, marginBottom: 4 } }, "Get Notified"),
                    React.createElement("div", { style: { color: "#888", fontSize: 13 } },
                        "We'll email you the moment the ",
                        car.short,
                        " is available.")),
                React.createElement("input", { value: notifyEmail, onChange: e => setNotifyEmail(e.target.value), style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 10, padding: "11px 14px", fontSize: 13, outline: "none", boxSizing: "border-box", marginBottom: 12 } }),
                notifyDone ? React.createElement("div", { style: { background: "#f0fff4", border: "1px solid #86efac", borderRadius: 10, padding: "13px", textAlign: "center" } },
                    React.createElement("div", { style: { color: "#16a34a", fontWeight: 700, fontSize: 13 } }, "\u2705 You're on the list!"))
                    : React.createElement("button", { onClick: () => setNotifyDone(true), style: { width: "100%", background: "#111", border: "none", borderRadius: 10, color: "#fff", fontSize: 14, fontWeight: 700, padding: "13px", cursor: "pointer" } }, "Notify Me"),
                React.createElement("button", { onClick: onClose, style: { width: "100%", background: "none", border: "none", color: "#888", fontSize: 13, padding: "10px", cursor: "pointer", marginTop: 4 } }, "Cancel"))));
    return (React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 400, backdropFilter: "blur(6px)" } },
        React.createElement("div", { style: { background: "#fff", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 560, maxHeight: "92vh", overflowY: "auto" } },
            React.createElement("div", { style: { padding: "12px 0 0", display: "flex", justifyContent: "center" } },
                React.createElement("div", { style: { width: 40, height: 4, borderRadius: 2, background: "#e0e0e0" } })),
            React.createElement("div", { style: { padding: "14px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 } },
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#888", fontSize: 11, marginBottom: 2 } }, isExtend ? "Extend Rental" : "Reserve Vehicle"),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 18, fontWeight: 700 } }, car.name)),
                React.createElement("button", { onClick: onClose, style: { background: "#f5f5f5", border: "none", borderRadius: "50%", width: 32, height: 32, fontSize: 16, cursor: "pointer", color: "#666" } }, "\u2715")),
            !confirmed && React.createElement("div", { style: { padding: "12px 20px 0", display: "flex", gap: 4 } }, STEPS.slice(0, 3).map((s, i) => (React.createElement("div", { key: s, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 } },
                React.createElement("div", { style: { height: 3, width: "100%", borderRadius: 2, background: i <= step ? "#111" : "#e0e0e0" } }),
                React.createElement("span", { style: { fontSize: 9, color: i === step ? "#111" : "#aaa", fontWeight: i === step ? 700 : 400 } }, s))))),
            React.createElement("div", { style: { padding: "16px 20px 32px" } },
                !confirmed && step === 0 && React.createElement("div", null,
                    React.createElement("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 14 } }, isExtend ? "New Return Date" : "Pick your dates"),
                    React.createElement("div", { style: { border: "1px solid #e0e0e0", borderRadius: 12, overflow: "hidden", marginBottom: 14 } },
                        !isExtend && React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid #e0e0e0" } },
                            React.createElement("div", { style: { padding: "12px 14px", borderRight: "1px solid #e0e0e0" } },
                                React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 4 } }, "Pick-up"),
                                React.createElement("input", { type: "date", value: start, onChange: e => setStart(e.target.value), style: { border: "none", outline: "none", fontSize: 13, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })),
                            React.createElement("div", { style: { padding: "12px 14px" } },
                                React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 4 } }, "Return"),
                                React.createElement("input", { type: "date", value: end, onChange: e => setEnd(e.target.value), style: { border: "none", outline: "none", fontSize: 13, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } }))),
                        isExtend && React.createElement("div", { style: { padding: "12px 14px" } },
                            React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 4 } }, "New Return Date"),
                            React.createElement("input", { type: "date", value: end, onChange: e => setEnd(e.target.value), style: { border: "none", outline: "none", fontSize: 13, fontWeight: 600, color: "#111", width: "100%", background: "transparent" } })),
                        React.createElement("div", { style: { padding: "12px 14px" } },
                            React.createElement("div", { style: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#888", marginBottom: 6 } }, isExtend ? "Return Method" : "Delivery"),
                            isExtend
                                ? React.createElement("div", null,
                                    React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 8 } },
                                        [{ v: false, l: "🚗 I'll return it myself" }, { v: true, l: "🔑 Porter pickup (+$30)" }].map(opt =>
                                            React.createElement("button", { key: opt.l, onClick: () => setDelivery(opt.v), style: { flex: 1, padding: "10px 8px", borderRadius: 9, border: "1.5px solid " + (delivery === opt.v ? "#111" : "#e0e0e0"), background: delivery === opt.v ? "#f9f9f9" : "#fff", color: delivery === opt.v ? "#111" : "#888", fontSize: 11, fontWeight: delivery === opt.v ? 700 : 400, cursor: "pointer", lineHeight: 1.4 } }, opt.l))),
                                    delivery && React.createElement("input", { value: address, onChange: e => setAddress(e.target.value), placeholder: "Your address for porter pickup…", style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "9px 12px", fontSize: 12, outline: "none", boxSizing: "border-box", marginTop: 4 } }))
                                : React.createElement("div", { style: { display: "flex", gap: 8 } }, [{ v: false, l: "🏢 Self pickup — Free" }, { v: true, l: "📍 Deliver to me — +$30" }].map(opt => (React.createElement("button", { key: opt.l, onClick: () => setDelivery(opt.v), style: { flex: 1, padding: "9px 8px", borderRadius: 9, border: "1.5px solid " + (delivery === opt.v ? "#111" : "#e0e0e0"), background: delivery === opt.v ? "#f9f9f9" : "#fff", color: delivery === opt.v ? "#111" : "#888", fontSize: 11, fontWeight: delivery === opt.v ? 700 : 400, cursor: "pointer" } }, opt.l)))),
                            delivery && React.createElement("input", { value: address, onChange: e => setAddress(e.target.value), placeholder: "Enter delivery address\u2026", style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "9px 12px", fontSize: 12, outline: "none", boxSizing: "border-box", marginTop: 8 } }))),
                    days > 0 && React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 10, padding: "12px 14px", marginBottom: 14 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13, color: "#555" } },
                            React.createElement("span", null,
                                money(car.pubRate),
                                " \u00D7 ",
                                days,
                                " day",
                                days > 1 ? "s" : ""),
                            React.createElement("span", null, money(subtotal))),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13, color: "#555" } },
                            React.createElement("span", null, "Service fee (12%)"),
                            React.createElement("span", null, money(fee))),
                        delivery && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13, color: "#555" } },
                            React.createElement("span", null, "\uD83D\uDD11 Porter delivery"),
                            React.createElement("span", null, money(30))),
                        React.createElement("div", { style: { borderTop: "1px solid #e0e0e0", paddingTop: 9, display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 15 } },
                            React.createElement("span", null, "Total"),
                            React.createElement("span", null, money(total)))),
                    React.createElement("button", { onClick: () => (isExtend ? end : days > 0) && setStep(1), style: { width: "100%", background: (isExtend ? end : days > 0) ? "#111" : "#e0e0e0", border: "none", borderRadius: 12, color: (isExtend ? end : days > 0) ? "#fff" : "#aaa", fontSize: 14, fontWeight: 700, padding: "14px", cursor: (isExtend ? end : days > 0) ? "pointer" : "default" } }, "Continue \u2192")),
                !confirmed && step === 1 && React.createElement("div", null,
                    React.createElement("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 14 } }, "Your info"),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 } }, [["Full Name", "text", name, setName], ["Phone", "tel", phone, setPhone]].map(([l, t, v, sv]) => (React.createElement("div", { key: l },
                        React.createElement("div", { style: { fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: .8, color: "#888", marginBottom: 4 } }, l),
                        React.createElement("input", { type: t, value: v, onChange: e => sv(e.target.value), style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "10px 12px", fontSize: 13, outline: "none", boxSizing: "border-box" } }))))),
                    React.createElement("div", { style: { marginBottom: 10 } },
                        React.createElement("div", { style: { fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: .8, color: "#888", marginBottom: 4 } }, "Email"),
                        React.createElement("input", { type: "email", value: email, onChange: e => setEmail(e.target.value), style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "10px 12px", fontSize: 13, outline: "none", boxSizing: "border-box" } })),
                    React.createElement("div", { style: { marginBottom: 16 } },
                        React.createElement("div", { style: { fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: .8, color: "#888", marginBottom: 4 } }, "Notes (optional)"),
                        React.createElement("textarea", { value: notes, onChange: e => setNotes(e.target.value), placeholder: "Any special requests\u2026", rows: 2, style: { width: "100%", border: "1px solid #e0e0e0", borderRadius: 9, padding: "10px 12px", fontSize: 13, outline: "none", boxSizing: "border-box", resize: "vertical", lineHeight: 1.5 } })),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 10, padding: "12px 14px", marginBottom: 14, fontSize: 12, color: "#555", lineHeight: 1.6 } },
                        React.createElement("strong", { style: { color: "#111" } }, "What happens next:"),
                        " After reserving, a porter or team member will confirm your booking within 1 hour and arrange delivery or pickup location."),
                    React.createElement("div", { style: { display: "flex", gap: 9 } },
                        React.createElement("button", { onClick: () => setStep(0), style: { flex: 1, background: "#f5f5f5", border: "none", borderRadius: 12, color: "#555", fontSize: 14, fontWeight: 600, padding: "13px", cursor: "pointer" } }, "\u2190 Back"),
                        React.createElement("button", { onClick: () => name && phone && email && setStep(2), style: { flex: 2, background: name && phone && email ? "#111" : "#e0e0e0", border: "none", borderRadius: 12, color: name && phone && email ? "#fff" : "#aaa", fontSize: 14, fontWeight: 700, padding: "13px", cursor: name && phone && email ? "pointer" : "default" } }, "Review \u2192"))),
                !confirmed && step === 2 && React.createElement("div", null,
                    React.createElement("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 14 } }, "Review & Sign"),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px", marginBottom: 14 } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Vehicle"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, car.name)),
                        !isExtend && React.createElement(React.Fragment, null,
                            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                                React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Dates"),
                                React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } },
                                    start,
                                    " \u2192 ",
                                    end,
                                    " (",
                                    days,
                                    "d)"))),
                        isExtend && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "New return"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, end)),
                        delivery && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Delivery"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, address || "TBD")),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 8 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Name"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, name)),
                        !isExtend && React.createElement("div", { style: { borderTop: "1px solid #e0e0e0", paddingTop: 9, display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 15 } },
                            React.createElement("span", null, "Total"),
                            React.createElement("span", null, money(total)))),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px", marginBottom: 14, maxHeight: 140, overflowY: "auto", fontSize: 11, color: "#555", lineHeight: 1.7 } },
                        React.createElement("strong", { style: { color: "#111", display: "block", marginBottom: 6 } }, "Rental Agreement Summary"),
                        "By signing, you confirm you are the authorized renter, accept full responsibility for the vehicle during the rental period, agree that any unreported pre-existing damage will not be your liability, and understand that new damage discovered on return will be charged to you. Late returns are billed at 1.5\u00D7 the daily rate. You must be 25+ with a valid driver's license."),
                    React.createElement("div", { style: { border: "1px solid " + (signed ? "#22c55e" : "#e0e0e0"), borderRadius: 12, padding: "14px 16px", marginBottom: 14 } },
                        React.createElement("div", { style: { fontSize: 11, color: "#888", marginBottom: 8 } }, "Type your full legal name to sign:"),
                        React.createElement("input", { value: sig, onChange: e => { setSig(e.target.value); setSigned(false); }, placeholder: "Full legal name\u2026", style: { width: "100%", border: "1px solid " + (sig.length > 2 ? "#22c55e" : "#e0e0e0"), borderRadius: 9, padding: "10px 12px", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: sig.length > 2 ? 8 : 0 } }),
                        sig.length > 2 && !signed && React.createElement("button", { onClick: () => setSigned(true), style: { width: "100%", background: "#111", border: "none", borderRadius: 9, color: "#fff", fontSize: 13, fontWeight: 700, padding: "10px", cursor: "pointer" } }, "Sign Agreement"),
                        signed && React.createElement("div", { style: { background: "#f0fff4", border: "1px solid #86efac", borderRadius: 9, padding: "10px 12px", textAlign: "center" } },
                            React.createElement("div", { style: { fontFamily: "serif", fontSize: 16, color: "#15803d", fontStyle: "italic" } },
                                "\u270D ",
                                sig),
                            React.createElement("div", { style: { color: "#16a34a", fontSize: 11, fontWeight: 600, marginTop: 3 } },
                                "DocuSigned \u2014 ",
                                new Date().toLocaleString()))),
                    React.createElement("div", { style: { display: "flex", gap: 9 } },
                        React.createElement("button", { onClick: () => setStep(1), style: { flex: 1, background: "#f5f5f5", border: "none", borderRadius: 12, color: "#555", fontSize: 14, fontWeight: 600, padding: "13px", cursor: "pointer" } }, "\u2190 Back"),
                        React.createElement("button", { onClick: () => { if (signed) {
                                setConfirmed(true);
                                onConfirm({ car, start, end, days, total, delivery, address, name, phone, email, notes, sig });
                            } }, style: { flex: 2, background: signed ? "#111" : "#e0e0e0", border: "none", borderRadius: 12, color: signed ? "#fff" : "#aaa", fontSize: 14, fontWeight: 700, padding: "13px", cursor: signed ? "pointer" : "default" } }, isExtend ? "Confirm Extension" : "Confirm Reservation"))),
                confirmed && React.createElement("div", { style: { textAlign: "center", padding: "20px 0 8px" } },
                    React.createElement("div", { style: { fontSize: 56, marginBottom: 12 } }, "\uD83C\uDF89"),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 22, fontWeight: 700, marginBottom: 6 } }, "You're confirmed!"),
                    React.createElement("div", { style: { color: "#555", fontSize: 13, lineHeight: 1.7, marginBottom: 20 } }, isExtend ? "Your rental has been extended." : "Your reservation for the " + car.name + " has been submitted. We'll confirm within 1 hour."),
                    React.createElement("div", { style: { background: "#f9f9f9", borderRadius: 12, padding: "14px 16px", marginBottom: 20, textAlign: "left" } },
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Vehicle"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, car.name)),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Renter"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, name)),
                        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Dates"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, isExtend ? "Return: " + end : start + " \u2192 " + end)),
                        !isExtend && React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 7 } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Total"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, money(total))),
                        delivery && React.createElement("div", { style: { display: "flex", justifyContent: "space-between" } },
                            React.createElement("span", { style: { color: "#888", fontSize: 12 } }, "Delivery"),
                            React.createElement("span", { style: { fontWeight: 600, fontSize: 12 } }, address || "TBD"))),
                    React.createElement("button", { onClick: onClose, style: { width: "100%", background: "#111", border: "none", borderRadius: 12, color: "#fff", fontSize: 14, fontWeight: 700, padding: "14px", cursor: "pointer" } }, "Done"))))));
}
// ── HOME PAGE ─────────────────────────────────────────────────────────────────
function HomePage({ cars, myRentals, onView, onBook }) {
    const [filter, setFilter] = useState("all");
    const available = cars.filter(c => c.status === "available");
    const displayed = filter === "all" ? cars : filter === "available" ? available : cars.filter(c => c.category === filter);
    const categories = ["all", "available", ...[...new Set(cars.map(c => c.category))]];
    const activeRental = myRentals.find(r => r.status === "active");
    const activeCar = activeRental ? cars.find(c => c.id === activeRental.carId) : null;
    return (React.createElement("div", { style: { padding: "20px 20px 40px", maxWidth: 900, margin: "0 auto" } },
        activeRental && activeCar && React.createElement("div", { style: { background: "linear-gradient(135deg,#1a1a2e,#16213e)", borderRadius: 16, padding: "16px 18px", marginBottom: 22, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" } },
            React.createElement("div", { style: { width: 50, height: 50, borderRadius: 12, background: activeCar.color + "18", border: "1px solid " + activeCar.color + "30", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
                React.createElement(CarSVG, { color: activeCar.color, size: 38 })),
            React.createElement("div", { style: { flex: 1 } },
                React.createElement("div", { style: { color: "rgba(255,255,255,.6)", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 } }, "Active Rental"),
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700 } }, activeCar.name),
                React.createElement("div", { style: { color: "rgba(255,255,255,.5)", fontSize: 11, marginTop: 1 } },
                    "Return by ",
                    activeRental.end,
                    " \u00B7 ",
                    money(activeRental.total),
                    " total")),
            React.createElement("div", { style: { display: "flex", gap: 8, flexShrink: 0 } },
                React.createElement("button", { onClick: () => onView(activeCar), style: { background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.2)", borderRadius: 9, color: "#fff", fontSize: 12, fontWeight: 600, padding: "8px 14px", cursor: "pointer" } }, "View"),
                React.createElement("button", { onClick: () => onBook(activeCar, "extend"), style: { background: "#f5a623", border: "none", borderRadius: 9, color: "#000", fontSize: 12, fontWeight: 700, padding: "8px 14px", cursor: "pointer" } }, "\uD83D\uDCC5 Extend"))),
        React.createElement("div", { style: { marginBottom: 22 } },
            React.createElement("div", { style: { fontSize: 10, letterSpacing: 3, color: "#888", textTransform: "uppercase", fontWeight: 600, marginBottom: 6 } }, "Miami \u00B7 Fleet Command"),
            React.createElement("h1", { style: { fontFamily: "serif", fontSize: 28, fontWeight: 800, margin: "0 0 6px", lineHeight: 1.2 } }, "Luxury Vehicle Rentals"),
            React.createElement("p", { style: { color: "#888", fontSize: 14, margin: 0 } },
                available.length,
                " vehicle",
                available.length !== 1 ? "s" : "",
                " available now \u00B7 Delivered to your door")),
        React.createElement("div", { style: { display: "flex", gap: 7, marginBottom: 18, overflowX: "auto", paddingBottom: 4 } }, categories.slice(0, 7).map(cat => (React.createElement("button", { key: cat, onClick: () => setFilter(cat), style: { background: filter === cat ? "#111" : "#f5f5f5", border: "none", borderRadius: 20, color: filter === cat ? "#fff" : "#444", fontSize: 12, fontWeight: filter === cat ? 700 : 400, padding: "7px 14px", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 } }, cat === "all" ? "All Cars" : cat === "available" ? "✅ Available Now" : cat)))),
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 14 } }, displayed.map(car => {
            const isAvail = car.status === "available";
            const ph = car.photos && car.photos[0];
            const d = dl(car.returnDT);
            return (React.createElement("div", { key: car.id, className: "card-w ch", onClick: () => onView(car), style: { cursor: "pointer" } },
                React.createElement("div", { style: { height: 155, background: ph ? "#111" : car.color + "18", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative" } },
                    ph ? React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement("div", { style: { transform: "scale(2.2)", marginTop: 10 } },
                        React.createElement(CarSVG, { color: car.color, size: 72 })),
                    React.createElement("div", { style: { position: "absolute", top: 10, left: 10 } },
                        React.createElement("span", { style: { background: isAvail ? "rgba(34,197,94,.9)" : "rgba(0,0,0,.6)", color: "#fff", borderRadius: 20, padding: "3px 10px", fontSize: 10, fontWeight: 700, backdropFilter: "blur(4px)" } }, isAvail ? "Available" : d === 0 ? "Returns Today" : d > 0 ? d + "d" : "Rented"))),
                React.createElement("div", { style: { padding: "13px 14px" } },
                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 3 } },
                        React.createElement(Stars, { n: 5, size: 10 }),
                        React.createElement("span", { style: { fontSize: 11, fontWeight: 600 } }, car.rating),
                        React.createElement("span", { style: { color: "#888", fontSize: 10 } },
                            "(",
                            car.trips,
                            ")")),
                    React.createElement("div", { style: { fontFamily: "serif", fontSize: 15, fontWeight: 700, marginBottom: 2 } }, car.name),
                    React.createElement("div", { style: { color: "#888", fontSize: 11, marginBottom: 10 } },
                        car.year,
                        " \u00B7 ",
                        car.category,
                        " \u00B7 ",
                        car.seats,
                        " seats"),
                    React.createElement("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between" } },
                        React.createElement("div", null,
                            React.createElement("span", { style: { fontFamily: "serif", fontSize: 19, fontWeight: 800 } }, money(car.pubRate)),
                            React.createElement("span", { style: { color: "#888", fontSize: 11 } }, "/day")),
                        isAvail ? React.createElement("button", { onClick: e => { e.stopPropagation(); onBook(car, {}); }, style: { background: "#111", border: "none", borderRadius: 8, color: "#fff", fontSize: 11, fontWeight: 700, padding: "7px 13px", cursor: "pointer" } }, "Reserve")
                            : React.createElement("span", { style: { color: uc(d), fontSize: 11, fontWeight: 600 } }, d === 0 ? "Back today" : d > 0 ? d + "d" : "")))));
        }))));
}
// ── MY TRIPS ──────────────────────────────────────────────────────────────────
function MyTrips({ myRentals, cars, onView }) {
    const [filter, setFilter] = useState("all");
    const displayed = filter === "all" ? myRentals : myRentals.filter(r => r.status === filter);
    const activeCount = myRentals.filter(r => r.status === "active").length;
    const totalSpent = myRentals.reduce((a, r) => a + r.total, 0);
    return (React.createElement("div", { style: { padding: "20px 20px 40px", maxWidth: 700, margin: "0 auto" } },
        React.createElement("h2", { style: { fontFamily: "serif", fontSize: 22, fontWeight: 700, margin: "0 0 14px" } }, "My Trips"),
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 18 } }, [{ l: "Trips", v: myRentals.length, c: "#111" }, { l: "Active", v: activeCount, c: "#d97706" }, { l: "Spent", v: money(totalSpent), c: "#111" }].map(s => (React.createElement("div", { key: s.l, style: { background: "#f9f9f9", borderRadius: 12, padding: "13px 14px", textAlign: "center" } },
            React.createElement("div", { style: { fontFamily: "serif", fontSize: 19, fontWeight: 800, color: s.c } }, s.v),
            React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: .8, marginTop: 2 } }, s.l))))),
        React.createElement("div", { style: { display: "flex", gap: 7, marginBottom: 16 } }, [["all", "All"], ["active", "Active"], ["returned", "Past"]].map(([k, l]) => (React.createElement("button", { key: k, onClick: () => setFilter(k), style: { background: filter === k ? "#111" : "#f5f5f5", border: "none", borderRadius: 20, color: filter === k ? "#fff" : "#444", fontSize: 12, fontWeight: filter === k ? 700 : 400, padding: "7px 14px", cursor: "pointer" } }, l)))),
        React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } },
            displayed.map(r => {
                const car = cars.find(c => c.id === r.carId) || {};
                const ph = car.photos && car.photos[0];
                const d = dl(r.end + "T12:00");
                const uColor = uc(d);
                return (React.createElement("div", { key: r.id, className: "card-w", onClick: () => onView(car), style: { padding: "14px 16px", cursor: "pointer" } },
                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" } },
                        React.createElement("div", { style: { width: 48, height: 48, borderRadius: 11, background: ph ? "#111" : car.color + "18", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 } }, ph ? React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color || "#888", size: 36 })),
                        React.createElement("div", { style: { flex: 1, minWidth: 150 } },
                            React.createElement("div", { style: { fontFamily: "serif", fontSize: 14, fontWeight: 700, marginBottom: 2 } }, r.carName),
                            React.createElement("div", { style: { color: "#888", fontSize: 11, marginBottom: 4 } },
                                r.start,
                                " \u2192 ",
                                r.end,
                                " \u00B7 ",
                                r.days,
                                "d"),
                            React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } },
                                r.signed && React.createElement("span", { style: { background: "#f0fff4", color: "#16a34a", border: "1px solid #86efac", borderRadius: 20, padding: "2px 8px", fontSize: 9, fontWeight: 700 } }, "\u2713 Signed"),
                                r.porterDropoff && React.createElement("span", { style: { background: "#f5f3ff", color: "#7c3aed", border: "1px solid #c4b5fd", borderRadius: 20, padding: "2px 8px", fontSize: 9, fontWeight: 700 } }, "\uD83D\uDD11 Porter Delivered"),
                                React.createElement("span", { style: { background: r.status === "active" ? "#fff8e1" : "#f9f9f9", color: r.status === "active" ? "#92400e" : "#888", border: "1px solid " + (r.status === "active" ? "#fde68a" : "#e0e0e0"), borderRadius: 20, padding: "2px 8px", fontSize: 9, fontWeight: 700 } }, r.status === "active" ? "Active" : "Completed"))),
                        React.createElement("div", { style: { textAlign: "right", flexShrink: 0 } },
                            React.createElement("div", { style: { fontFamily: "serif", fontSize: 16, fontWeight: 800, marginBottom: 3 } }, money(r.total)),
                            r.status === "active" && React.createElement("div", { style: { color: uColor, fontSize: 11, fontWeight: 600 } }, d === 0 ? "Returns today" : d > 0 ? d + "d left" : "Overdue")))));
            }),
            displayed.length === 0 && React.createElement("div", { style: { color: "#aaa", textAlign: "center", padding: "40px", fontSize: 13 } },
                "No ",
                filter,
                " trips yet."))));
}
// ── PROFILE ───────────────────────────────────────────────────────────────────
function Profile({ myRentals }) {
    const u = window.FC_USER || {};
    const [editing, setEditing] = React.useState(false);
    const [form, setForm] = React.useState({ phone:u.phone||'', address:u.address||'', dob:u.dob||'', license:u.license||'' });
    const [saving, setSaving] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const totalSpent = myRentals.reduce((a,r)=>a+r.total, 0);
    const trips = myRentals.length;
    const joined = u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US',{month:'long',year:'numeric'}) : '';
    async function saveProfile() {
        setSaving(true);
        try {
            const token = localStorage.getItem('fc_auth_token');
            const r = await fetch('/api/auth/profile',{ method:'PUT', headers:{'Content-Type':'application/json','x-auth-token':token}, body:JSON.stringify({...form,profileComplete:true}) });
            const data = await r.json();
            if (r.ok) { window.FC_USER={...u,...data}; localStorage.setItem('fc_auth_user',JSON.stringify(window.FC_USER)); setEditing(false); setMsg('Saved!'); setTimeout(()=>setMsg(''),2000); }
            else setMsg(data.error||'Error saving');
        } catch(e) { setMsg('Error saving'); }
        setSaving(false);
    }
    const INP = { width:'100%', border:'1px solid #e0e0e0', borderRadius:9, padding:'10px 13px', fontSize:13, outline:'none', boxSizing:'border-box', background:'#fff', marginBottom:10 };
    return React.createElement("div", { style:{ padding:"20px 20px 40px", maxWidth:540, margin:"0 auto" } },
        React.createElement("div", { style:{ textAlign:"center", marginBottom:24 } },
            React.createElement("div", { style:{ width:80, height:80, borderRadius:"50%", background:"linear-gradient(135deg,#667eea,#764ba2)", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:32, marginBottom:12 } }, "\uD83D\uDC64"),
            React.createElement("div", { style:{ fontFamily:"serif", fontSize:22, fontWeight:700 } }, u.name||"My Profile"),
            u.username && React.createElement("div", { style:{ color:"#888", fontSize:13, marginTop:2 } }, "@"+u.username),
            joined && React.createElement("div", { style:{ color:"#aaa", fontSize:12, marginTop:2 } }, "Member since "+joined)),
        React.createElement("div", { style:{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 } },
            [{l:"Trips",v:trips},{l:"Days",v:myRentals.reduce((a,r)=>a+r.days,0)},{l:"Spent",v:money(totalSpent)}].map(s=>
                React.createElement("div", { key:s.l, style:{ background:"#f9f9f9", borderRadius:12, padding:"13px", textAlign:"center" } },
                    React.createElement("div", { style:{ fontFamily:"serif", fontSize:18, fontWeight:800 } }, s.v),
                    React.createElement("div", { style:{ color:"#888", fontSize:10, textTransform:"uppercase", letterSpacing:.8, marginTop:2 } }, s.l)))),
        React.createElement("div", { style:{ background:"#f9f9f9", borderRadius:14, padding:"16px 18px", marginBottom:14 } },
            React.createElement("div", { style:{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 } },
                React.createElement("div", { style:{ fontWeight:700, fontSize:13 } }, "Account Info"),
                React.createElement("button", { onClick:()=>setEditing(v=>!v), style:{ background:"none", border:"1px solid #ddd", borderRadius:8, color:"#555", fontSize:12, padding:"5px 12px", cursor:"pointer" } }, editing?"Cancel":"\u270F\uFE0F Edit")),
            editing
                ? React.createElement("div", null,
                    [["Phone","phone","tel"],["Address","address","text"],["Date of Birth","dob","date"],["Driver's License #","license","text"]].map(([l,k,t])=>
                        React.createElement("div", { key:k },
                            React.createElement("div", { style:{ color:"#888", fontSize:10, textTransform:"uppercase", letterSpacing:.8, marginBottom:5 } }, l),
                            React.createElement("input", { type:t, value:form[k], onChange:e=>setForm(p=>({...p,[k]:e.target.value})), style:INP }))),
                    msg && React.createElement("div", { style:{ color:msg==='Saved!'?'#16a34a':'#e05c5c', fontSize:12, marginBottom:8 } }, msg),
                    React.createElement("button", { onClick:saveProfile, disabled:saving, style:{ width:"100%", background:saving?"#ccc":"#111", border:"none", borderRadius:10, color:"#fff", fontSize:14, fontWeight:700, padding:"12px", cursor:saving?"default":"pointer" } }, saving?"Saving\u2026":"Save Changes"))
                : React.createElement("div", null,
                    [["\uD83D\uDCDE","Phone",u.phone],["\u2709\uFE0F","Email",u.email],["\uD83D\uDCCD","Address",u.address],["\uD83C\uDF82","Date of Birth",u.dob],["\uD83E\uDDEA","License #",u.license]].map(([ic,l,v])=>
                        v ? React.createElement("div", { key:l, style:{ display:"flex", gap:10, alignItems:"center", marginBottom:9 } },
                            React.createElement("span", { style:{ fontSize:16, width:20, textAlign:"center", flexShrink:0 } }, ic),
                            React.createElement("div", { style:{ flex:1 } },
                                React.createElement("div", { style:{ color:"#888", fontSize:10, textTransform:"uppercase", letterSpacing:.8 } }, l),
                                React.createElement("div", { style:{ fontWeight:600, fontSize:12, marginTop:1 } }, v))) : null))),
        React.createElement("button", { onClick:()=>{ if(window.FC_LOGOUT) window.FC_LOGOUT(); }, style:{ width:"100%", background:"#f5f5f5", border:"none", borderRadius:12, color:"#888", fontSize:14, fontWeight:600, padding:"13px", cursor:"pointer" } }, "Sign Out"));
}
// ── APP ───────────────────────────────────────────────────────────────────────
// ── ONBOARDING WIZARD ─────────────────────────────────────────────────────────
function OnboardingWizard({ onComplete }) {
    var u = window.FC_USER || {};
    var _s = useState(0); var step=_s[0], setStep=_s[1];
    var _f = useState({ phone:'', address:'', dob:'', license:'' }); var form=_f[0], setForm=_f[1];
    var _sv = useState(false); var saving=_sv[0], setSaving=_sv[1];
    function SF(k,v){setForm(function(p){var n=Object.assign({},p);n[k]=v;return n;});}
    var OSTEPS=[
        {emoji:'👋',title:'Welcome, '+(u.name?u.name.split(' ')[0]:'there')+'!',sub:'Set up your renter profile in under a minute.',field:null},
        {emoji:'📞',title:'Your phone number',sub:"We'll use this to coordinate your rentals.",field:'phone',type:'tel',ph:'+1 (305) 000-0000'},
        {emoji:'📍',title:'Your address',sub:'Home or preferred delivery address.',field:'address',type:'text',ph:'1234 Main St, Miami FL 33101'},
        {emoji:'🎂',title:'Date of birth',sub:'Required for rental agreements. Must be 25+.',field:'dob',type:'date',ph:''},
        {emoji:'🪪',title:"Driver's license",sub:'License number for identity verification.',field:'license',type:'text',ph:'FL-DL-0000000'},
        {emoji:'🎉',title:"You're all set!",sub:'Profile complete. Time to browse the fleet.',field:null},
    ];
    var cur=OSTEPS[step]; var isLast=step===OSTEPS.length-1; var canNext=!cur.field||!!form[cur.field];
    function onext(){
        if(isLast){setSaving(true);var tok=localStorage.getItem('fc_auth_token');
            fetch('/api/auth/profile',{method:'PUT',headers:{'Content-Type':'application/json','x-auth-token':tok},body:JSON.stringify(Object.assign({},form,{profileComplete:true}))})
            .then(function(r){return r.json();}).then(function(d){if(d.id){window.FC_USER=Object.assign({},u,d);localStorage.setItem('fc_auth_user',JSON.stringify(window.FC_USER));}setSaving(false);onComplete();})
            .catch(function(){setSaving(false);onComplete();});return;}
        setStep(function(s){return s+1;});
    }
    var prog=step/(OSTEPS.length-1);
    return React.createElement('div',{style:{minHeight:'100vh',background:'#fff',display:'flex',flexDirection:'column',fontFamily:'-apple-system,sans-serif'}},
        React.createElement('div',{style:{height:4,background:'#f0f0f0'}},React.createElement('div',{style:{height:'100%',width:(prog*100)+'%',background:'linear-gradient(90deg,#c8a84b,#f5d485)',transition:'width .4s'}})),
        React.createElement('div',{style:{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'40px 32px',maxWidth:440,width:'100%',margin:'0 auto',textAlign:'center'}},
            React.createElement('div',{style:{fontSize:80,marginBottom:20,lineHeight:1}},cur.emoji),
            React.createElement('h2',{style:{fontFamily:'Georgia,serif',fontSize:28,fontWeight:800,marginBottom:12,color:'#111',lineHeight:1.2}},cur.title),
            React.createElement('p',{style:{color:'#888',fontSize:15,lineHeight:1.6,marginBottom:32}},cur.sub),
            cur.field&&React.createElement('input',{type:cur.type,placeholder:cur.ph,value:form[cur.field],onChange:function(e){SF(cur.field,e.target.value);},autoFocus:true,
                style:{width:'100%',border:'2px solid '+(form[cur.field]?'#111':'#e0e0e0'),borderRadius:12,padding:'16px 18px',fontSize:16,outline:'none',boxSizing:'border-box',textAlign:'center',transition:'border .2s'}})),
        React.createElement('div',{style:{padding:'0 32px 40px',maxWidth:440,width:'100%',margin:'0 auto',display:'flex',flexDirection:'column',gap:12}},
            React.createElement('button',{onClick:onext,disabled:saving||(!canNext&&!isLast),style:{background:(canNext||isLast)&&!saving?'#111':'#e0e0e0',border:'none',borderRadius:12,color:(canNext||isLast)&&!saving?'#fff':'#aaa',fontSize:15,fontWeight:800,padding:'16px',cursor:(canNext||isLast)&&!saving?'pointer':'default'}},
                saving?'Saving...':isLast?'Start Browsing >':'Continue >'),
            !isLast&&React.createElement('button',{onClick:function(){step>0?setStep(function(s){return s-1;}):onComplete();},style:{background:'none',border:'none',color:'#aaa',fontSize:13,padding:'8px',cursor:'pointer'}},step===0?'Skip for now':'< Back')));
}

function IncidentModal({ rental, onClose }) {
    var _t=useState('tire'); var incType=_t[0], setType=_t[1];
    var _n=useState(''); var note=_n[0], setNote=_n[1];
    var _d=useState(false); var done=_d[0], setDone=_d[1];
    var _snd=useState(false); var sending=_snd[0], setSending=_snd[1];
    var ITYPES=[
        {v:'police',l:'👮 Police Stop',d:'Show rental docs to officer',em:true},
        {v:'tire',l:'🛞 Flat Tyre',d:'Request porter tyre help'},
        {v:'breakdown',l:'🔧 Breakdown',d:'Car stopped / will not start'},
        {v:'accident',l:'💥 Accident',d:'Collision or body damage'},
        {v:'lockout',l:'🔑 Locked Out',d:'Keys locked inside'},
        {v:'service',l:'⚠️ Service Alert',d:'Dashboard warning light'},
        {v:'fuel',l:'⛽ Fuel Issue',d:'Out of fuel or wrong type'},
        {v:'other',l:'❓ Other',d:'Anything else'},
    ];
    var sel=ITYPES.find(function(t){return t.v===incType;})||ITYPES[0];
    function submit(){setSending(true);var tok=localStorage.getItem('fc_auth_token');
        fetch('/api/incidents',{method:'POST',headers:{'Content-Type':'application/json','x-auth-token':tok},body:JSON.stringify({rentalId:(rental||{}).id,carId:(rental||{}).carId,carName:(rental||{}).carName,clientName:(window.FC_USER||{}).name||'Customer',type:incType,note:note})})
        .then(function(){setDone(true);setSending(false);}).catch(function(){setSending(false);});}
    return React.createElement('div',{onClick:function(e){if(e.target===e.currentTarget)onClose();},style:{position:'fixed',inset:0,background:'rgba(0,0,0,.65)',display:'flex',alignItems:'flex-end',justifyContent:'center',zIndex:500,backdropFilter:'blur(6px)'}},
        React.createElement('div',{style:{background:'#fff',borderRadius:'22px 22px 0 0',width:'100%',maxWidth:560,padding:'8px 20px 40px',maxHeight:'92vh',overflowY:'auto'}},
            React.createElement('div',{style:{display:'flex',justifyContent:'center',padding:'10px 0 6px'}},React.createElement('div',{style:{width:40,height:4,background:'#e0e0e0',borderRadius:2}})),
            React.createElement('div',{style:{textAlign:'center',marginBottom:16}},
                React.createElement('div',{style:{fontSize:28,marginBottom:6}},'🚨'),
                React.createElement('div',{style:{fontFamily:'serif',fontSize:20,fontWeight:700,marginBottom:3}},'Emergency & Support'),
                React.createElement('div',{style:{color:'#888',fontSize:13}},(rental||{}).carName||'')),
            done?React.createElement('div',{style:{textAlign:'center',padding:'20px 0'}},
                React.createElement('div',{style:{fontSize:48,marginBottom:12}},incType==='police'?'📋':'✅'),
                React.createElement('div',{style:{fontFamily:'serif',fontSize:18,fontWeight:700,marginBottom:8}},incType==='police'?'Documents Ready':'Report Submitted'),
                React.createElement('div',{style:{color:'#888',fontSize:13,marginBottom:12,lineHeight:1.6}},incType==='police'?'Show this screen to the officer. Our team has been alerted.':'Our team has been notified and will assist you shortly.'),
                incType==='police'&&React.createElement('div',{style:{background:'#f9f9f9',border:'1px solid #e0e0e0',borderRadius:12,padding:'16px',textAlign:'left',marginBottom:16}},
                    React.createElement('div',{style:{fontWeight:700,fontSize:11,letterSpacing:1,textTransform:'uppercase',color:'#333',marginBottom:12}},'Official Rental Documentation'),
                    [['Vehicle',(rental||{}).carName],['Authorized Driver',(window.FC_USER||{}).name],["Driver's License",(window.FC_USER||{}).license],['Rental Ref','#'+((rental||{}).id||'').toString().slice(-6)],['Status','Active Rental — Fully Authorized']].map(function(r){
                        return r[1]?React.createElement('div',{key:r[0],style:{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:12,borderBottom:'1px solid #f0f0f0',paddingBottom:6}},
                            React.createElement('span',{style:{color:'#888'}},r[0]),React.createElement('span',{style:{fontWeight:600}},r[1])):null;})),
                React.createElement('button',{onClick:onClose,style:{width:'100%',background:'#111',border:'none',borderRadius:12,color:'#fff',fontSize:14,fontWeight:700,padding:'13px',cursor:'pointer'}},'Done'))
            :React.createElement('div',null,
                React.createElement('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:12}},
                    ITYPES.map(function(t){return React.createElement('button',{key:t.v,onClick:function(){setType(t.v);},
                        style:{padding:'11px 10px',borderRadius:10,border:'1.5px solid '+(incType===t.v?(t.em?'#e05c5c':'#111'):'#e0e0e0'),background:incType===t.v?(t.em?'rgba(224,92,92,.06)':'#f9f9f9'):'#fff',cursor:'pointer',textAlign:'left'}},
                        React.createElement('div',{style:{fontSize:12,fontWeight:incType===t.v?700:400,marginBottom:2,color:incType===t.v&&t.em?'#e05c5c':'inherit'}},t.l),
                        React.createElement('div',{style:{color:'#aaa',fontSize:10}},t.d));})),
                sel.em&&React.createElement('div',{style:{background:'rgba(224,92,92,.06)',border:'1px solid rgba(224,92,92,.2)',borderRadius:9,padding:'9px 12px',marginBottom:10,fontSize:11,color:'#c0392b',lineHeight:1.5}},'This will display your rental documents for the officer and alert our team immediately.'),
                React.createElement('textarea',{value:note,onChange:function(e){setNote(e.target.value);},placeholder:'Additional details or your current location...',rows:3,style:{width:'100%',border:'1px solid #e0e0e0',borderRadius:10,padding:'11px 13px',fontSize:13,outline:'none',boxSizing:'border-box',resize:'vertical',marginBottom:12,lineHeight:1.5}}),
                React.createElement('button',{onClick:submit,disabled:sending,style:{width:'100%',background:sending?'#e0e0e0':(sel.em?'#e05c5c':'#111'),border:'none',borderRadius:12,color:sending?'#aaa':'#fff',fontSize:14,fontWeight:700,padding:'13px',cursor:sending?'default':'pointer'}},
                    sending?'Sending...':(sel.em?'🚨 Show Documents & Alert Team':'🛞 Submit Report')))));
}

function App() {
    const [tab, setTab] = useState("home");
    const [viewing, setViewing] = useState(null);
    const [booking, setBooking] = useState(null);
    const [fleet, setFleet] = usePersisted("fc_cars", FLEET);
    const [onboarded, setOnboarded] = useState(!!(window.FC_USER && window.FC_USER.profileComplete));
    const [incidentRental, setIncidentRental] = useState(null);
    const [myRentals, setMyRentals] = usePersisted("fc_customer_rentals", MY_RENTALS);
    const activeCount = myRentals.filter(r => r.status === "active").length;
    function handleBook(car, prefill) { setBooking({ car, prefill }); setViewing(null); }
    function handleConfirm(data) {
        const rentalId = Date.now();
        const newRental = { id: rentalId, carId: data.car.id, carName: data.car.name, start: data.start, end: data.end, days: data.days, total: data.total, status: "active", porterDropoff: data.delivery, signed: true };
        setMyRentals(p => [newRental, ...p]);
        // Update shared car status
        setFleet(p => p.map(c => c.id === data.car.id ? Object.assign(Object.assign({}, c), { status: "rented", renterName: data.name || "Customer", renterPhone: data.phone || "", renterEmail: data.email || "", renterType: "public", rentStart: data.start, rentEnd: data.end, returnDT: data.end + "T12:00" }) : c));
        // Write to shared history so admin/broker can see it
        FC.pushHistory({ id: rentalId, carId: data.car.id, carName: data.car.name, clientId: 0, renterName: data.name || "Customer", renterPhone: data.phone || "", renterEmail: data.email || "", renterType: "public", start: data.start, end: data.end, amount: data.total, days: data.days, status: "active", signed: true, extended: false, source: "customer" });
        // If delivery: create porter job
        if (data.delivery) {
            FC.pushJob({ id: rentalId + 1, rentalId, type: "dropoff", carId: data.car.id, carName: data.car.name, clientId: 0, clientName: data.name || "Customer", address: data.address || "Customer address", unit: "", scheduledTime: data.start + "T12:00", status: "pending", porterPay: 30, notes: "Customer booked online with delivery.", brokerName: "Customer Portal", brokerPhone: data.phone || "", inspection: null, contract: null, licenseVerified: false, facePhoto: null, mileageOut: data.car.mileage || 0, mileageIn: null });
        }
        setBooking(null);
    }
    if (!onboarded)
        return React.createElement(OnboardingWizard, { onComplete: () => setOnboarded(true) });
    if (!onboarded) return React.createElement(OnboardingWizard, { onComplete: function() { setOnboarded(true); } });
    if (viewing && !booking)
        return (React.createElement("div", { style: { minHeight: "100vh", background: "#fff", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#111" } },
            React.createElement("style", null, CSS),
            React.createElement(ListingPage, { car: fleet.find(c => c.id === viewing.id) || viewing, myRentals: myRentals, onBack: () => setViewing(null), onBook: handleBook }),
            incidentRental && React.createElement(IncidentModal, { rental: incidentRental, onClose: function() { setIncidentRental(null); } }),
    booking && React.createElement(BookingModal, { car: booking.car, prefill: booking.prefill, onConfirm: handleConfirm, onClose: () => setBooking(null) })));
    return (React.createElement("div", { style: { minHeight: "100vh", background: tab === "home" ? "#fff" : "#fafafa", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#111", paddingBottom: 72 } },
        React.createElement("style", null, CSS),
        React.createElement("div", { style: { height: 52, borderBottom: "1px solid #efefef", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", position: "sticky", top: 0, background: "rgba(255,255,255,.95)", backdropFilter: "blur(8px)", zIndex: 50 } },
            React.createElement("div", { style: { fontFamily: "serif", fontSize: 17, fontWeight: 800, letterSpacing: "-0.5px" } }, "Fleet Command"),
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
                activeCount > 0 && React.createElement("div", { style: { background: "#fff8e1", border: "1px solid #fde68a", borderRadius: 20, padding: "3px 11px", color: "#92400e", fontSize: 11, fontWeight: 600 } },
                    "\u23F0 ",
                    activeCount,
                    " active rental",
                    activeCount > 1 ? "s" : ""),
                React.createElement("div", { style: { width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#667eea,#764ba2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 } }, "\uD83D\uDC64"))),
        tab === "home" && React.createElement(HomePage, { cars: fleet, myRentals: myRentals, onView: setViewing, onBook: handleBook }),
        tab === "trips" && React.createElement(MyTrips, { myRentals: myRentals, cars: fleet, onView: setViewing }),
        tab === "profile" && React.createElement(Profile, { myRentals: myRentals }),
        incidentRental && React.createElement(IncidentModal, { rental: incidentRental, onClose: function() { setIncidentRental(null); } }),
    booking && React.createElement(BookingModal, { car: booking.car, prefill: booking.prefill, onConfirm: handleConfirm, onClose: () => setBooking(null) }),
        React.createElement("div", { style: { position: "fixed", bottom: 0, left: 0, right: 0, background: "rgba(255,255,255,.97)", borderTop: "1px solid #efefef", height: 62, display: "flex", alignItems: "center", justifyContent: "space-around", backdropFilter: "blur(8px)", zIndex: 50, paddingBottom: "env(safe-area-inset-bottom)" } }, [["home", "🏠", "Home"], ["trips", "🚗", "My Trips"], ["profile", "👤", "Profile"]].map(([k, ic, l]) => (React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "none", border: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, cursor: "pointer", padding: "6px 16px", position: "relative" } },
            k === "trips" && activeCount > 0 && React.createElement("div", { style: { position: "absolute", top: 4, right: 10, width: 8, height: 8, borderRadius: "50%", background: "#f5a623" } }),
            React.createElement("span", { style: { fontSize: 20 } }, ic),
            React.createElement("span", { style: { fontSize: 10, fontWeight: tab === k ? 700 : 400, color: tab === k ? "#111" : "#aaa" } }, l)))))));
}

const _root = ReactDOM.createRoot(document.getElementById("root"));
_root.render(React.createElement(App));

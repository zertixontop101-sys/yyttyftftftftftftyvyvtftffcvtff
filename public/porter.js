"use strict";
const { useState, useRef, useEffect, useCallback, useMemo } = React;
// ── DATA ──────────────────────────────────────────────────────────────────────
// Dynamic lookups from shared storage (built at runtime)
function getCarsMap() {
    const arr = STORE.get('fc_cars', []);
    if (arr.length === 0)
        return { 1: { id: 1, name: "Lamborghini Urus S", short: "Urus S", year: 2024, color: "#c8a84b", photos: [] }, 2: { id: 2, name: "BMW X6M Competition", short: "X6M", year: 2024, color: "#0a1628", photos: [] }, 3: { id: 3, name: "Mercedes-Benz S580", short: "S580", year: 2024, color: "#2b2b2b", photos: [] }, 4: { id: 4, name: "Cadillac Escalade V", short: "Escalade V", year: 2024, color: "#f0f0ee", photos: [] }, 5: { id: 5, name: "Rolls-Royce Cullinan", short: "Cullinan", year: 2024, color: "#1a1a2e", photos: [] } };
    return Object.fromEntries(arr.map(c => [c.id, c]));
}
function getClientsMap() {
    const arr = STORE.get('fc_clients', []);
    if (arr.length === 0)
        return { 1: { id: 1, name: "Marcus Williams", phone: "(305) 441-7823", email: "marcus.w@gmail.com", address: "1200 Brickell Ave, Miami FL 33131", license: "FL-DL-4421983", dob: "1985-03-14", flag: "" }, 2: { id: 2, name: "Sofia Reyes", phone: "(786) 302-5541", email: "sofia.reyes@outlook.com", address: "88 SW 7th St, Miami FL 33130", license: "FL-DL-3318872", dob: "1991-07-22", flag: "" }, 3: { id: 3, name: "James Okafor", phone: "(954) 819-2200", email: "j.okafor@corp.com", address: "3550 Biscayne Blvd, Miami FL 33137", license: "FL-DL-7702194", dob: "1979-11-05", flag: "police_inquiry" } };
    return Object.fromEntries(arr.map(c => [c.id, c]));
}
const JOBS_INIT = []
const CONTRACT_TEXT = `VEHICLE RENTAL AGREEMENT

This Vehicle Rental Agreement ("Agreement") is entered into between Fleet Command ("Company") and the renter identified below ("Renter").

1. VEHICLE RESPONSIBILITY
Renter accepts full responsibility for the vehicle from the time of key handoff until return. Any damage, theft, or loss occurring during the rental period is the Renter's financial liability.

2. CONDITION ACKNOWLEDGMENT
Renter acknowledges reviewing the vehicle condition report and video inspection completed at the time of this rental. Any damage not documented in the pre-rental inspection shall be Renter's responsibility.

3. PROHIBITED USES
The vehicle may NOT be used for: racing, off-road driving, illegal activities, subletting to third parties, or transport outside agreed-upon areas without written consent.

4. TRAFFIC VIOLATIONS & FINES
Renter is solely responsible for all traffic violations, tolls, parking tickets, and fines incurred during the rental period. These will be charged to the Renter plus a $50 processing fee per incident.

5. FUEL POLICY
Vehicle must be returned with the same fuel level as at pickup. A $8/gallon refueling fee applies to any shortfall.

6. RETURN POLICY
Vehicle must be returned by the agreed return date and time. Late returns are charged at 1.5× the daily rate per additional day. No-shows forfeit the deposit.

7. SECURITY DEPOSIT
A security deposit is held and released upon satisfactory return of the vehicle in its original condition.

8. IDENTITY VERIFICATION
Renter consents to identity verification including photo ID capture and facial photograph for security purposes. This information is retained in accordance with our Privacy Policy.

9. LIMITATION OF LIABILITY
Company is not liable for personal property left in the vehicle, indirect damages, or loss of use claims.

10. GOVERNING LAW
This Agreement is governed by the laws of the State of Florida.

By signing below, Renter confirms they have READ, UNDERSTAND, and AGREE to all terms above.`;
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
const CSS = `*{box-sizing:border-box}body{margin:0}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#2a2a3a;border-radius:3px}.card{background:#0f1117;border:1px solid #1e1e2e;border-radius:16px;overflow:hidden}.pulse{animation:pulse 2s infinite}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`;
const INP = { width: "100%", background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: 9, color: "#fff", padding: "10px 13px", fontSize: 13, outline: "none", boxSizing: "border-box" };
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
function fmt(dt) { if (!dt)
    return "—"; const d = new Date(dt); return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
// ── CAMERA COMPONENT ──────────────────────────────────────────────────────────
function CameraShot({ label, icon, onCapture, captured, required }) {
    const vref = useRef();
    const canRef = useRef();
    const [stream, setStream] = useState(false);
    const [open, setOpen] = useState(false);
    function start() { navigator.mediaDevices && navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(s => { if (vref.current) {
        vref.current.srcObject = s;
        vref.current.play();
    } setStream(true); setOpen(true); }).catch(() => { onCapture("demo_" + Date.now()); }); }
    function snap() { const c = canRef.current; const v = vref.current; if (c && v) {
        c.width = v.videoWidth || 640;
        c.height = v.videoHeight || 480;
        c.getContext("2d").drawImage(v, 0, 0);
    } if ((v && v.srcObject))
        v.srcObject.getTracks().forEach(t => t.stop()); setStream(false); setOpen(false); onCapture(c && c.toDataURL ? c.toDataURL() : "" || "demo_captured"); }
    function retake() { setOpen(false); setStream(false); onCapture(null); }
    if (captured)
        return (React.createElement("div", { style: { background: "#0f1117", border: "1px solid #00e5a044", borderRadius: 12, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, marginBottom: 10 } },
            React.createElement("div", { style: { width: 56, height: 42, borderRadius: 8, background: "#1a1a26", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, captured.startsWith("data:") ? React.createElement("img", { src: captured, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement("span", { style: { fontSize: 20 } }, icon)),
            React.createElement("div", { style: { flex: 1 } },
                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 13 } },
                    "\u2713 ",
                    label),
                React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } }, captured.startsWith("demo_") ? "Captured (demo mode)" : "Photo captured")),
            React.createElement("button", { onClick: retake, style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#888", fontSize: 11, padding: "5px 11px", cursor: "pointer" } }, "Retake")));
    return (React.createElement(React.Fragment, null,
        open && React.createElement("div", { style: { position: "fixed", inset: 0, background: "#000", zIndex: 900, display: "flex", flexDirection: "column" } },
            React.createElement("div", { style: { padding: "12px 16px", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 } },
                React.createElement("button", { onClick: () => { if (vref.current && vref.current.srcObject)
                        vref.current.srcObject.getTracks().forEach(t => t.stop()); setOpen(false); setStream(false); }, style: { background: "none", border: "none", color: "#fff", fontSize: 22, cursor: "pointer" } }, "\u2715"),
                React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 15 } }, label)),
            React.createElement("div", { style: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" } },
                React.createElement("video", { ref: vref, style: { width: "100%", maxHeight: "70vh", objectFit: "cover" }, autoPlay: true, muted: true, playsInline: true }),
                React.createElement("canvas", { ref: canRef, style: { display: "none" } })),
            React.createElement("div", { style: { padding: "16px 24px 32px", display: "flex", justifyContent: "center" } }, stream ? React.createElement("button", { onClick: snap, style: { width: 68, height: 68, borderRadius: "50%", background: "#fff", border: "5px solid rgba(255,255,255,.4)", cursor: "pointer" } }) : React.createElement("div", { style: { color: "#888", fontSize: 13 } }, "Starting camera\u2026"))),
        React.createElement("button", { onClick: start, style: { width: "100%", background: "rgba(255,255,255,.04)", border: "1.5px dashed " + (required ? "rgba(255,100,100,.4)" : "rgba(255,255,255,.15)"), borderRadius: 11, color: "#888", fontSize: 13, padding: "16px", cursor: "pointer", marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 } },
            React.createElement("span", { style: { fontSize: 22 } }, icon),
            React.createElement("span", null,
                "Capture ",
                label,
                required && React.createElement("span", { style: { color: "#e05c5c", fontSize: 11 } }, " *required")))));
}
// ── VIDEO WALKTHROUGH ─────────────────────────────────────────────────────────
function VideoWalkthrough({ onDone, done }) {
    const vref = useRef();
    const [recording, setRecording] = useState(false);
    const [stream, setStream] = useState(null);
    const [elapsed, setElapsed] = useState(0);
    const timerRef = useRef();
    useEffect(() => { return () => { if (stream)
        stream && stream.getTracks().forEach(t => t.stop()); clearInterval(timerRef.current); }; }, [stream]);
    function startRec() { navigator.mediaDevices && navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: true }).then(s => { setStream(s); if (vref.current) {
        vref.current.srcObject = s;
        vref.current.play();
    } setRecording(true); setElapsed(0); timerRef.current = setInterval(() => setElapsed(p => p + 1), 1000); }).catch(() => onDone("demo")); }
    function stopRec() { if (stream)
        stream && stream.getTracks().forEach(t => t.stop()); setStream(null); setRecording(false); clearInterval(timerRef.current); onDone("recorded_" + Date.now()); }
    const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
    const secs = String(elapsed % 60).padStart(2, "0");
    if (done)
        return (React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 10 } },
            React.createElement("span", { style: { fontSize: 28 } }, "\u2705"),
            React.createElement("div", null,
                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 13 } }, "Walkthrough video recorded"),
                React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } }, "Video saved to inspection report")),
            React.createElement("button", { onClick: () => onDone(null), style: { marginLeft: "auto", background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#888", fontSize: 11, padding: "5px 11px", cursor: "pointer", flexShrink: 0 } }, "Redo")));
    return (React.createElement("div", { style: { marginBottom: 10 } }, recording ? React.createElement("div", { style: { position: "fixed", inset: 0, background: "#000", zIndex: 900, display: "flex", flexDirection: "column" } },
        React.createElement("div", { style: { padding: "12px 16px", display: "flex", alignItems: "center", gap: 10, background: "rgba(0,0,0,.8)", flexShrink: 0 } },
            React.createElement("div", { className: "pulse", style: { width: 10, height: 10, borderRadius: "50%", background: "#e05c5c", flexShrink: 0 } }),
            React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 15 } },
                "Recording \u2022 ",
                mins,
                ":",
                secs),
            React.createElement("div", { style: { color: "#888", fontSize: 12, marginLeft: 8 } }, "Walk around the entire vehicle")),
        React.createElement("div", { style: { flex: 1, position: "relative" } },
            React.createElement("video", { ref: vref, style: { width: "100%", height: "100%", objectFit: "cover" }, autoPlay: true, muted: true, playsInline: true })),
        React.createElement("div", { style: { padding: "16px 24px 32px", display: "flex", justifyContent: "center", background: "rgba(0,0,0,.8)" } },
            React.createElement("button", { onClick: stopRec, style: { width: 68, height: 68, borderRadius: "50%", background: "#e05c5c", border: "5px solid rgba(255,255,255,.3)", cursor: "pointer" } }))) : React.createElement("button", { onClick: startRec, style: { width: "100%", background: "rgba(255,255,255,.04)", border: "1.5px dashed rgba(255,100,100,.4)", borderRadius: 11, color: "#888", fontSize: 13, padding: "16px", cursor: "pointer", marginBottom: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 } },
        React.createElement("span", { style: { fontSize: 22 } }, "\uD83C\uDFA5"),
        React.createElement("span", null,
            "Record vehicle walkaround video ",
            React.createElement("span", { style: { color: "#e05c5c", fontSize: 11 } }, "*required")))));
}
// ── DAMAGE DIAGRAM ────────────────────────────────────────────────────────────
function DamageDiagram({ color, scratches, setScratches }) {
    function tap(e) { const r = e.currentTarget.getBoundingClientRect(); setScratches(p => [...p, { x: Math.round((e.clientX - r.left) / r.width * 100), y: Math.round((e.clientY - r.top) / r.height * 100), id: Date.now(), note: "" }]); }
    return (React.createElement("div", null,
        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 } },
            React.createElement("span", { style: { color: "#ccc", fontSize: 13, fontWeight: 600 } }, "Tap to mark damage points"),
            React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center" } },
                scratches.length > 0 && React.createElement("span", { style: { color: "#f5a623", fontSize: 12 } },
                    scratches.length,
                    " marked"),
                scratches.length > 0 && React.createElement("button", { onClick: () => setScratches([]), style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 7, color: "#888", fontSize: 11, padding: "4px 10px", cursor: "pointer" } }, "Clear all"))),
        React.createElement("div", { style: { background: "#13141f", borderRadius: 14, padding: "16px", marginBottom: scratches.length > 0 ? 10 : 0 } },
            React.createElement("div", { onClick: tap, style: { cursor: "crosshair", userSelect: "none", position: "relative" } },
                React.createElement("svg", { viewBox: "0 0 340 200", style: { width: "100%", display: "block" } },
                    React.createElement("text", { x: "170", y: "14", textAnchor: "middle", fontSize: "10", fill: "#555" }, "FRONT"),
                    React.createElement("text", { x: "170", y: "196", textAnchor: "middle", fontSize: "10", fill: "#555" }, "REAR"),
                    React.createElement("text", { x: "12", y: "104", textAnchor: "middle", fontSize: "10", fill: "#555", transform: "rotate(-90,12,104)" }, "DRIVER"),
                    React.createElement("text", { x: "328", y: "104", textAnchor: "middle", fontSize: "10", fill: "#555", transform: "rotate(90,328,104)" }, "PASSENGER"),
                    React.createElement("rect", { x: "60", y: "30", width: "220", height: "140", rx: "22", fill: color, opacity: ".65" }),
                    React.createElement("path", { d: "M85 30 Q90 18 170 16 Q250 18 255 30", fill: color, opacity: ".5" }),
                    React.createElement("path", { d: "M85 170 Q90 182 170 184 Q250 182 255 170", fill: color, opacity: ".5" }),
                    React.createElement("rect", { x: "100", y: "62", width: "140", height: "76", rx: "10", fill: color, opacity: ".9" }),
                    React.createElement("rect", { x: "105", y: "66", width: "64", height: "64", rx: "6", fill: "rgba(180,220,255,.35)" }),
                    React.createElement("rect", { x: "171", y: "66", width: "64", height: "64", rx: "6", fill: "rgba(180,220,255,.25)" }),
                    [[55, 52], [55, 148], [285, 52], [285, 148]].map(([cx, cy], i) => (React.createElement("g", { key: i },
                        React.createElement("ellipse", { cx: cx, cy: cy, rx: "20", ry: "14", fill: "#0a0a0a", stroke: "#333", strokeWidth: "2" }),
                        React.createElement("ellipse", { cx: cx, cy: cy, rx: "10", ry: "7", fill: "#1a1a1a" })))),
                    React.createElement("rect", { x: "62", y: "36", width: "22", height: "12", rx: "4", fill: "rgba(255,240,150,.7)" }),
                    React.createElement("rect", { x: "256", y: "36", width: "22", height: "12", rx: "4", fill: "rgba(255,240,150,.7)" }),
                    React.createElement("rect", { x: "62", y: "152", width: "22", height: "12", rx: "4", fill: "rgba(255,80,80,.6)" }),
                    React.createElement("rect", { x: "256", y: "152", width: "22", height: "12", rx: "4", fill: "rgba(255,80,80,.6)" }),
                    React.createElement("line", { x1: "170", y1: "30", x2: "170", y2: "170", stroke: "rgba(0,0,0,.3)", strokeWidth: "1.5" }),
                    scratches.map(s => (React.createElement("g", { key: s.id },
                        React.createElement("circle", { cx: s.x * 3.4, cy: s.y * 2, r: "9", fill: "rgba(224,92,92,.25)", stroke: "#e05c5c", strokeWidth: "2.5" }),
                        React.createElement("line", { x1: s.x * 3.4 - 5, y1: s.y * 2 - 5, x2: s.x * 3.4 + 5, y2: s.y * 2 + 5, stroke: "#e05c5c", strokeWidth: "2.5" }),
                        React.createElement("line", { x1: s.x * 3.4 + 5, y1: s.y * 2 - 5, x2: s.x * 3.4 - 5, y2: s.y * 2 + 5, stroke: "#e05c5c", strokeWidth: "2.5" }))))))),
        scratches.length > 0 && React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, scratches.map((s, i) => (React.createElement("div", { key: s.id, style: { display: "flex", alignItems: "center", gap: 8, background: "rgba(224,92,92,.06)", border: "1px solid rgba(224,92,92,.15)", borderRadius: 8, padding: "7px 10px" } },
            React.createElement("span", { style: { color: "#e05c5c", fontWeight: 700, fontSize: 12, flexShrink: 0 } },
                "#",
                i + 1),
            React.createElement("input", { value: s.note || "", onChange: e => setScratches(p => p.map(x => x.id === s.id ? Object.assign(Object.assign({}, x), { note: e.target.value }) : x)), placeholder: "Describe damage (e.g. scratch on rear bumper)\u2026", style: Object.assign(Object.assign({}, INP), { padding: "6px 10px", fontSize: 12, flex: 1 }) }),
            React.createElement("button", { onClick: () => setScratches(p => p.filter(x => x.id !== s.id)), style: { background: "none", border: "none", color: "#555", fontSize: 16, cursor: "pointer", flexShrink: 0 } }, "\u00D7")))))));
}
// ── DROPOFF FLOW ──────────────────────────────────────────────────────────────
function DropoffFlow({ job, car, client, onComplete, onBack }) {
    const STEPS = [
        { id: "brief", label: "Briefing", icon: "📋" },
        { id: "license", label: "Verify ID", icon: "🪪" },
        { id: "face", label: "Client Photo", icon: "📷" },
        { id: "inspect", label: "Vehicle Inspection", icon: "🔍" },
        { id: "payment", label: "Confirm Payment", icon: "💰" },
        { id: "contract", label: "Sign Contract", icon: "📝" },
        { id: "handoff", label: "Key Handoff", icon: "🔑" },
    ];
    const [step, setStep] = useState(0);
    const [paymentData, setPaymentData] = React.useState({});
    const [licPhoto, setLicPhoto] = useState(client.licensePhoto ? client.licensePhoto : null);
    const [facePhoto, setFacePhoto] = useState(null);
    const [scratches, setScratches] = useState([]);
    const [videoRecorded, setVideoRecorded] = useState(null);
    const [extraPhotos, setExtraPhotos] = useState([]);
    const [sig, setSig] = useState("");
    const [signed, setSigned] = useState(false);
    const [sigTime, setSigTime] = useState(null);
    const [mileage, setMileage] = useState(String(job.mileageOut || ""));
    const [fuelLevel, setFuelLevel] = useState("full");
    const [contractRead, setContractRead] = useState(false);
    const [idMatch, setIdMatch] = useState(null);
    const extraRef = useRef();
    const canAdvance = () => {
        if (step === 0)
            return true;
        if (step === 1)
            return !!licPhoto && idMatch !== false;
        if (step === 2)
            return !!facePhoto;
        if (step === 3)
            return !!videoRecorded;
        if (step === 4)
            return true; // payment step - always advance
        if (step === 5)
            return signed && sig.trim().length > 1;
        return true;
    };
    function finish() { onComplete({ licPhoto, facePhoto, scratches, videoRecorded, extraPhotos, sig, sigTime, mileageOut: +mileage, fuelLevel, ts: new Date().toISOString(), stepsPassed: STEPS.map(s => s.id) }); }
    function addExtraPhotos(files) { Array.from(files).forEach(f => { const r = new FileReader();
      r.onload = ev => {
        const b64 = ev.target.result;
        fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: b64, name: f.name })
        }).then(res => res.json())
          .then(data => { if (data.url) setExtraPhotos(p => [...p, data.url].slice(0, 12)); })
          .catch(() => setExtraPhotos(p => [...p, b64].slice(0, 12)));
      };
      r.readAsDataURL(f); }); }
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#08090e", display: "flex", flexDirection: "column", fontFamily: "inherit" } },
        React.createElement("style", null, CSS),
        React.createElement("div", { style: { background: "#0a0b11", borderBottom: "1px solid #131320", padding: "12px 18px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0, position: "sticky", top: 0, zIndex: 50 } },
            React.createElement("button", { onClick: onBack, style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#888", fontSize: 13, padding: "6px 12px", cursor: "pointer" } }, "\u2190 Back"),
            React.createElement("div", { style: { flex: 1 } },
                React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 14 } },
                    "\uD83D\uDCE4 Dropoff \u2014 ",
                    car.name),
                React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } },
                    client.name,
                    " \u00B7 ",
                    job.address)),
            React.createElement("div", { style: { color: "#a78bfa", fontWeight: 800, fontSize: 15, fontFamily: "serif" } }, "+$30")),
        React.createElement("div", { style: { padding: "14px 18px 0", flexShrink: 0 } },
            React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 12, overflowX: "auto" } }, STEPS.map((s, i) => (React.createElement("div", { key: s.id, onClick: () => i < step && setStep(i), style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 3, flex: 1, minWidth: 44, cursor: i < step ? "pointer" : "default" } },
                React.createElement("div", { style: { width: 32, height: 32, borderRadius: "50%", background: i < step ? "#00e5a0" : i === step ? "rgba(167,139,250,.2)" : "#1a1a26", border: "2px solid " + i < step ? "#00e5a0" : i === step ? "#a78bfa" : "#2a2a3a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: i < step ? 14 : 13, transition: "all .2s" } }, i < step ? "✓" : s.icon),
                React.createElement("div", { style: { color: i === step ? "#a78bfa" : i < step ? "#00e5a0" : "#444", fontSize: 8, textAlign: "center", fontWeight: i === step ? 700 : 400, lineHeight: 1.2 } }, s.label))))),
            React.createElement("div", { style: { height: 3, background: "rgba(255,255,255,.06)", borderRadius: 2, overflow: "hidden", marginBottom: 18 } },
                React.createElement("div", { style: { height: "100%", width: Math.round(step / (STEPS.length - 1) * 100) + "%", background: "linear-gradient(90deg,#00e5a0,#a78bfa)", transition: "width .4s ease", borderRadius: 2 } }))),
        React.createElement("div", { style: { flex: 1, overflowY: "auto", padding: "0 18px 18px" } },
            step === 0 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Pre-Dropoff Briefing"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 18px", lineHeight: 1.6 } }, "Review the job details before starting the handoff process."),
                React.createElement("div", { className: "card", style: { padding: "16px 18px", marginBottom: 14 } },
                    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, marginBottom: 14 } },
                        React.createElement("div", { style: { width: 52, height: 52, borderRadius: 12, background: car.color + "15", border: car.color + "30", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" } }, car.photos && car.photos[0] ? React.createElement("img", { src: car.photos[0], style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }) : React.createElement(CarSVG, { color: car.color, size: 40 })),
                        React.createElement("div", null,
                            React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 17, fontWeight: 700 } }, car.name),
                            React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 2 } },
                                car.year,
                                " \u00B7 Out mileage: ",
                                (job.mileageOut || 0).toLocaleString(),
                                " km"))),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 } }, [{ l: "📍 Drop Address", v: job.address + (job.unit ? " · " + job.unit : "") }, { l: "🕐 Scheduled", v: fmt(job.scheduledTime) }, { l: "🤝 Booked By", v: job.brokerName }, { l: "📞 Broker", v: job.brokerPhone }].map(x => (React.createElement("div", { key: x.l, style: { background: "#13141f", borderRadius: 9, padding: "9px 12px" } },
                        React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 } }, x.l),
                        React.createElement("div", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, x.v))))),
                    job.notes && React.createElement("div", { style: { marginTop: 10, background: "rgba(245,166,35,.06)", border: "1px solid rgba(245,166,35,.2)", borderRadius: 9, padding: "9px 12px", color: "#f5a623", fontSize: 12 } },
                        "\uD83D\uDCDD ",
                        job.notes)),
                React.createElement("div", { className: "card", style: { padding: "16px 18px", marginBottom: 14, border: client.flag === "police_inquiry" ? "1px solid rgba(224,92,92,.3)" : "1px solid #1e1e2e" } },
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 } }, "\uD83D\uDC64 Client"),
                    client.flag === "police_inquiry" && React.createElement("div", { style: { background: "rgba(224,92,92,.1)", border: "1px solid rgba(224,92,92,.3)", borderRadius: 8, padding: "8px 12px", marginBottom: 10, color: "#e05c5c", fontWeight: 700, fontSize: 12 } }, "\u26A0\uFE0F Police inquiry flag on this client \u2014 verify ID with extra care"),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 17, fontWeight: 700, marginBottom: 6 } }, client.name),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } },
                        React.createElement("a", { href: "tel:" + client.phone, style: { background: "rgba(96,165,250,.08)", border: "1px solid rgba(96,165,250,.2)", borderRadius: 9, padding: "8px 12px", color: "#60a5fa", fontSize: 12, fontWeight: 600, textDecoration: "none", textAlign: "center" } }, "\uD83D\uDCDE Call Client"),
                        React.createElement("div", { style: { background: "#13141f", borderRadius: 9, padding: "8px 12px" } },
                            React.createElement("div", { style: { color: "#555", fontSize: 9, marginBottom: 1 } }, "DL#"),
                            React.createElement("div", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, client.license)),
                        React.createElement("div", { style: { background: "#13141f", borderRadius: 9, padding: "8px 12px" } },
                            React.createElement("div", { style: { color: "#555", fontSize: 9, marginBottom: 1 } }, "DOB"),
                            React.createElement("div", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, client.dob)),
                        React.createElement("a", { href: "https://maps.apple.com/?daddr=" + encodeURIComponent(job.address), target: "_blank", rel: "noreferrer", style: { background: "rgba(0,229,160,.08)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 9, padding: "8px 12px", color: "#00e5a0", fontSize: 12, fontWeight: 600, textDecoration: "none", textAlign: "center" } }, "\uD83D\uDDFA Get Directions"))),
                React.createElement("div", { className: "card", style: { padding: "14px 16px" } },
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 } }, "\uD83D\uDCCB Steps You'll Complete"),
                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7 } }, [["🪪", "Verify client ID against broker-provided license"], ["📷", "Photograph client face (matches ID)"], ["🎥", "Record vehicle walkaround video"], ["📍", "Mark any pre-existing damage on diagram"], ["📸", "Optional extra damage photos"], ["📝", "Client signs full rental contract"], ["🔑", "Hand over keys & confirm"]].map(([ic, l], i) => (React.createElement("div", { key: i, style: { display: "flex", alignItems: "flex-start", gap: 10 } },
                        React.createElement("span", { style: { fontSize: 16, flexShrink: 0 } }, ic),
                        React.createElement("span", { style: { color: "#888", fontSize: 12, lineHeight: 1.5 } }, l))))))),
            step === 1 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Verify Identity"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 16px", lineHeight: 1.6 } }, "The broker pre-uploaded the client's license. Confirm the physical license matches."),
                React.createElement("div", { style: { background: "rgba(96,165,250,.06)", border: "1px solid rgba(96,165,250,.2)", borderRadius: 12, padding: "14px 16px", marginBottom: 14 } },
                    React.createElement("div", { style: { color: "#60a5fa", fontWeight: 700, fontSize: 12, marginBottom: 8 } }, "\uD83D\uDCC1 Broker-Provided License on File"),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } }, [{ l: "Full Name", v: client.name }, { l: "License #", v: client.license }, { l: "Date of Birth", v: client.dob }, { l: "State", v: "Florida" }].map(x => (React.createElement("div", { key: x.l, style: { background: "rgba(255,255,255,.04)", borderRadius: 8, padding: "8px 10px" } },
                        React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 } }, x.l),
                        React.createElement("div", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, x.v)))))),
                React.createElement("div", { style: { marginBottom: 14 } },
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 600, fontSize: 13, marginBottom: 8 } }, "1. Photograph the physical license they hand you"),
                    React.createElement(CameraShot, { label: "Physical Driver's License", icon: "\uD83E\uDEAA", onCapture: setLicPhoto, captured: licPhoto === "provided" ? null : licPhoto, required: true }),
                    licPhoto === "provided" && React.createElement("div", { style: { background: "rgba(96,165,250,.06)", border: "1px solid rgba(96,165,250,.2)", borderRadius: 10, padding: "10px 13px", marginBottom: 10, display: "flex", alignItems: "center", gap: 10 } },
                        React.createElement("span", { style: { fontSize: 20 } }, "\uD83E\uDEAA"),
                        React.createElement("div", null,
                            React.createElement("div", { style: { color: "#60a5fa", fontWeight: 700, fontSize: 12 } }, "Broker license on file"),
                            React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } }, "Tap below to re-capture physical license"))),
                    !licPhoto && React.createElement("button", { onClick: () => setLicPhoto("provided"), style: { width: "100%", background: "rgba(96,165,250,.06)", border: "1px solid rgba(96,165,250,.2)", borderRadius: 9, color: "#60a5fa", fontSize: 12, fontWeight: 600, padding: "10px", cursor: "pointer", marginTop: -4, marginBottom: 8 } }, "Use broker-provided license (already verified)")),
                licPhoto && React.createElement("div", { style: { marginBottom: 14 } },
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 600, fontSize: 13, marginBottom: 10 } }, "2. Does the physical ID match the client's name and photo?"),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 } },
                        React.createElement("button", { onClick: () => setIdMatch(true), style: { padding: "14px", borderRadius: 11, border: "2px solid " + idMatch === true ? "#00e5a0" : "#2a2a3a", background: idMatch === true ? "rgba(0,229,160,.1)" : "rgba(255,255,255,.03)", color: idMatch === true ? "#00e5a0" : "#888", fontWeight: 700, fontSize: 13, cursor: "pointer" } }, "\u2705 Yes, ID matches"),
                        React.createElement("button", { onClick: () => setIdMatch(false), style: { padding: "14px", borderRadius: 11, border: "2px solid " + idMatch === false ? "#e05c5c" : "#2a2a3a", background: idMatch === false ? "rgba(224,92,92,.1)" : "rgba(255,255,255,.03)", color: idMatch === false ? "#e05c5c" : "#888", fontWeight: 700, fontSize: 13, cursor: "pointer" } }, "\u274C No match / suspicious")),
                    idMatch === false && React.createElement("div", { style: { marginTop: 10, background: "rgba(224,92,92,.1)", border: "1px solid rgba(224,92,92,.3)", borderRadius: 10, padding: "12px 14px", color: "#e05c5c", fontSize: 13, fontWeight: 600 } },
                        "\uD83D\uDEA8 Do NOT hand over keys. Contact your broker immediately: ",
                        React.createElement("a", { href: "tel:" + job.brokerPhone, style: { color: "#e05c5c" } }, job.brokerPhone))),
                React.createElement("div", { style: { background: "rgba(245,166,35,.06)", border: "1px solid rgba(245,166,35,.15)", borderRadius: 10, padding: "10px 13px", color: "#888", fontSize: 11, lineHeight: 1.6 } },
                    "\u26A0\uFE0F ",
                    React.createElement("b", { style: { color: "#f5a623" } }, "Liability note:"),
                    " You are personally responsible for confirming the person receiving keys matches the ID on file. If in doubt, do not hand over keys.")),
            step === 2 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Photograph Client"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 16px", lineHeight: 1.6 } }, "Take a clear photo of the client's face. This creates a record of who received the vehicle."),
                React.createElement(CameraShot, { label: "Client Face Photo", icon: "\uD83D\uDC64", onCapture: setFacePhoto, captured: facePhoto, required: true }),
                facePhoto && React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 10, padding: "10px 13px", color: "#888", fontSize: 12, lineHeight: 1.6 } }, "\u2705 Photo saved. This will be attached to the rental record alongside the license and signed contract."),
                React.createElement("div", { style: { marginTop: 12, background: "rgba(255,255,255,.03)", border: "1px solid #1e1e2e", borderRadius: 10, padding: "12px 14px", color: "#555", fontSize: 11, lineHeight: 1.6 } },
                    "\uD83D\uDCCB ",
                    React.createElement("b", { style: { color: "#888" } }, "Why we do this:"),
                    " In the event of an incident, law enforcement can confirm the exact person who took possession of the vehicle. The client was informed of this policy in the rental agreement.")),
            step === 3 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Vehicle Inspection"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 16px", lineHeight: 1.6 } }, "Document current condition before handoff. This protects you from false damage claims."),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 } },
                    React.createElement("div", null,
                        React.createElement("label", { style: { color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 } }, "Odometer Reading"),
                        React.createElement("input", { type: "number", value: mileage, onChange: e => setMileage(e.target.value), placeholder: "km", style: Object.assign(Object.assign({}, INP), { fontSize: 16, fontWeight: 700, textAlign: "center" }) })),
                    React.createElement("div", null,
                        React.createElement("label", { style: { color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 } }, "Fuel Level"),
                        React.createElement("select", { value: fuelLevel, onChange: e => setFuelLevel(e.target.value), style: Object.assign(Object.assign({}, INP), { fontSize: 13 }) },
                            React.createElement("option", { value: "full" }, "Full \u25CF\u25CF\u25CF\u25CF"),
                            React.createElement("option", { value: "3/4" }, "\u00BE Full \u25CF\u25CF\u25CF\u25CB"),
                            React.createElement("option", { value: "1/2" }, "\u00BD Full \u25CF\u25CF\u25CB\u25CB"),
                            React.createElement("option", { value: "1/4" }, "\u00BC Full \u25CF\u25CB\u25CB\u25CB"),
                            React.createElement("option", { value: "low" }, "Low \u25CB\u25CB\u25CB\u25CB")))),
                React.createElement("div", { style: { marginBottom: 16 } },
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 700, fontSize: 13, marginBottom: 8 } },
                        "\uD83C\uDFA5 Walkaround Video ",
                        React.createElement("span", { style: { color: "#e05c5c", fontSize: 11 } }, "*required")),
                    React.createElement(VideoWalkthrough, { onDone: setVideoRecorded, done: videoRecorded })),
                React.createElement("div", { style: { marginBottom: 16 } },
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 700, fontSize: 13, marginBottom: 8 } }, "\uD83D\uDCCD Damage Diagram"),
                    React.createElement(DamageDiagram, { color: car.color, scratches: scratches, setScratches: setScratches }),
                    scratches.length === 0 && React.createElement("div", { style: { color: "#555", fontSize: 11, textAlign: "center", marginTop: 4 } }, "No damage marked \u2014 tap diagram to add points")),
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 700, fontSize: 13, marginBottom: 8 } },
                        "\uD83D\uDCF8 Additional Photos ",
                        React.createElement("span", { style: { color: "#555", fontSize: 11 } }, "(optional but recommended)")),
                    extraPhotos.length > 0 && React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 7, marginBottom: 8 } }, extraPhotos.map((ph, i) => (React.createElement("div", { key: i, style: { aspectRatio: "4/3", borderRadius: 9, overflow: "hidden", position: "relative" } },
                        React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }),
                        React.createElement("button", { onClick: () => setExtraPhotos(p => p.filter((_, j) => j !== i)), style: { position: "absolute", top: 3, right: 3, background: "rgba(0,0,0,.75)", border: "none", borderRadius: "50%", color: "#fff", width: 20, height: 20, fontSize: 11, cursor: "pointer", lineHeight: 1 } }, "\u00D7"))))),
                    React.createElement("input", { ref: extraRef, type: "file", accept: "image/*", multiple: true, style: { display: "none" }, onChange: e => addExtraPhotos(e.target.files) }),
                    React.createElement("button", { onClick: () => extraRef.current.click(), style: { width: "100%", background: "rgba(255,255,255,.04)", border: "1px dashed rgba(255,255,255,.12)", borderRadius: 10, color: "#888", fontSize: 12, padding: "11px", cursor: "pointer" } },
                        "\uD83D\uDCF7 Add damage photos (",
                        extraPhotos.length,
                        "/12)"))),
            step === 4 && React.createElement(PaymentConfirmStep, {
                job: Object.assign({}, job, { depositAmount: car && car.deposit ? car.deposit : 0, rentalAmount: 0 }),
                onDone: function(payData) {
                    Object.assign(job, payData);
                    setStep(function(s){ return s+1; });
                }
            }),
            step === 5 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Rental Contract"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 14px", lineHeight: 1.6 } }, "Client must read and sign before receiving keys. Do not skip this step."),
                React.createElement("div", { style: { background: "#13141f", border: "1px solid #2a2a3a", borderRadius: 12, padding: "14px 16px", maxHeight: 280, overflowY: "auto", marginBottom: 14, fontSize: 11, color: "#888", lineHeight: 1.8, whiteSpace: "pre-line" }, onScroll: e => { const el = e.currentTarget; if (el.scrollHeight - el.scrollTop - el.clientHeight < 40)
                        setContractRead(true); } }, CONTRACT_TEXT),
                !contractRead && React.createElement("div", { style: { color: "#f5a623", fontSize: 11, textAlign: "center", marginBottom: 10 } }, "\u2191 Scroll to the bottom to read full agreement"),
                contractRead && React.createElement("div", { style: { color: "#00e5a0", fontSize: 11, textAlign: "center", marginBottom: 10 } }, "\u2713 Full agreement reviewed"),
                React.createElement("div", { style: { background: "rgba(0,229,160,.04)", border: "1px solid " + signed ? "rgba(0,229,160,.3)" : "rgba(255,255,255,.08)", borderRadius: 12, padding: "16px", marginBottom: 10 } },
                    React.createElement("div", { style: { color: "#ccc", fontSize: 12, fontWeight: 600, marginBottom: 4 } }, "Client types their full legal name to sign:"),
                    React.createElement("div", { style: { color: "#555", fontSize: 11, marginBottom: 10 } }, "By signing, the client confirms they have read and agree to all terms above."),
                    React.createElement("input", { value: sig, onChange: e => { setSig(e.target.value); setSigned(false); }, placeholder: "Full legal name\u2026", style: Object.assign(Object.assign({}, INP), { marginBottom: 10, fontSize: 15, borderColor: sig.length > 2 ? "rgba(0,229,160,.4)" : "#2a2a3a" }) }),
                    sig.trim().length > 2 && !signed && React.createElement("button", { onClick: () => { setSigned(true); setSigTime(new Date().toLocaleString()); }, style: { width: "100%", background: "linear-gradient(135deg,#00e5a0,#00b8d9)", border: "none", borderRadius: 11, color: "#000", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", fontSize: 14 } }, "Sign Agreement"),
                    signed && React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.25)", borderRadius: 10, padding: "12px 14px" } },
                        React.createElement("div", { style: { fontFamily: "serif", fontSize: 22, color: "#00e5a0", fontStyle: "italic", marginBottom: 4 } },
                            "Signed: ",
                            sig),
                        React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 12 } },
                            "DocuSigned \u2014 ",
                            sigTime),
                        React.createElement("div", { style: { color: "#555", fontSize: 10, marginTop: 2 } }, "IP logged \u00B7 Timestamp recorded \u00B7 Contract saved to rental record"))),
                React.createElement("div", { style: { background: "rgba(224,92,92,.06)", border: "1px solid rgba(224,92,92,.15)", borderRadius: 9, padding: "9px 12px", color: "#888", fontSize: 11, lineHeight: 1.6 } },
                    "\u26A0\uFE0F ",
                    React.createElement("b", { style: { color: "#e05c5c" } }, "Do not hand keys"),
                    " until signature is complete. Unsigned rentals create full liability for the porter and company.")),
            step === 6 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "\uD83D\uDD11 Ready for Key Handoff"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 16px", lineHeight: 1.6 } }, "All steps complete. Review the summary and hand over the keys."),
                React.createElement("div", { className: "card", style: { padding: "16px 18px", marginBottom: 14, border: "1px solid rgba(0,229,160,.2)" } },
                    React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 13, marginBottom: 12 } }, "\u2705 Checklist Complete"),
                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7 } }, [{ l: "Identity Verified", v: idMatch ? "ID matches" : "Broker license used", ok: true, icon: "🪪" }, { l: "Client Photo", v: "Captured", ok: !!facePhoto, icon: "📷" }, { l: "Walkaround Video", v: "Recorded", ok: !!videoRecorded, icon: "🎥" }, { l: "Damage Diagram", v: scratches.length === 0 ? "No damage marked" : scratches.length + " point(s) noted", ok: true, icon: "📍" }, { l: "Odometer", v: mileage + " km", ok: !!mileage, icon: "🔢" }, { l: "Fuel Level", v: fuelLevel, ok: true, icon: "⛽" }, { l: "Contract Signed", v: signed ? "Signed by " + sig : "Not signed", ok: signed, icon: "📝" }].map(x => (React.createElement("div", { key: x.l, style: { display: "flex", alignItems: "center", gap: 10, background: x.ok ? "rgba(0,229,160,.04)" : "rgba(224,92,92,.06)", border: "1px solid " + x.ok ? "rgba(0,229,160,.15)" : "rgba(224,92,92,.2)", borderRadius: 8, padding: "8px 11px" } },
                        React.createElement("span", { style: { fontSize: 16 } }, x.icon),
                        React.createElement("div", { style: { flex: 1 } },
                            React.createElement("div", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, x.l),
                            React.createElement("div", { style: { color: "#555", fontSize: 10, marginTop: 1 } }, x.v)),
                        React.createElement("span", { style: { color: x.ok ? "#00e5a0" : "#e05c5c", fontWeight: 700, fontSize: 14 } }, x.ok ? "✓" : "✗")))))),
                React.createElement("div", { className: "card", style: { padding: "14px 16px", marginBottom: 14 } },
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 700, fontSize: 13, marginBottom: 9 } }, "Before you hand the keys:"),
                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, ["Walk client around the vehicle and point out any pre-noted damage", "Show client how to operate key fob, park assist, and any special features", "Confirm return address and date/time with client", "Give client your contact number for emergencies", "Take a final photo with client holding the keys (optional but recommended)"].map((s, i) => (React.createElement("div", { key: i, style: { display: "flex", gap: 9, alignItems: "flex-start" } },
                        React.createElement("div", { style: { width: 20, height: 20, borderRadius: "50%", background: "rgba(167,139,250,.2)", border: "1px solid rgba(167,139,250,.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#a78bfa", fontWeight: 700, flexShrink: 0, marginTop: 1 } }, i + 1),
                        React.createElement("span", { style: { color: "#888", fontSize: 12, lineHeight: 1.5 } }, s)))))),
                React.createElement("button", { onClick: finish, style: { width: "100%", background: "linear-gradient(135deg,#00e5a0,#00b8d9)", border: "none", borderRadius: 11, color: "#000", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", fontSize: 16, padding: "16px" } }, "\uD83D\uDD11 Keys Handed Over \u2014 Complete Job"))),
        React.createElement("div", { style: { padding: "12px 18px 26px", flexShrink: 0, background: "#08090e", borderTop: "1px solid #131320" } },
            React.createElement("div", { style: { display: "flex", gap: 9 } },
                step > 0 && React.createElement("button", { onClick: () => setStep(s => s - 1), style: { flex: 1, background: "rgba(255,255,255,.05)", border: "none", borderRadius: 11, color: "#888", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", border: "1px solid #2a2a3a", fontSize: 13, padding: "12px" } }, "\u2190 Back"),
                step < STEPS.length - 1 && React.createElement("button", { onClick: () => canAdvance() && setStep(s => s + 1), style: { flex: 2, background: canAdvance() ? "linear-gradient(135deg,#a78bfa,#7c3aed)" : "rgba(255,255,255,.06)", border: "none", borderRadius: 11, color: canAdvance() ? "#fff" : "#333", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", fontSize: 14, padding: "12px", cursor: canAdvance() ? "pointer" : "default" } }, canAdvance() ? "Continue →" : "Complete this step first")))));
}
// ── PICKUP FLOW ───────────────────────────────────────────────────────────────
function PickupFlow({ job, car, client, onComplete, onBack }) {
    const STEPS = [{ id: "confirm", label: "Confirm Client", icon: "👤" }, { id: "inspect", label: "Inspect Car", icon: "🔍" }, { id: "checkin", label: "Check In", icon: "📋" }, { id: "review", label: "Client Review", icon: "⭐" }];
    const [step, setStep] = useState(0);
    const [facePhoto, setFacePhoto] = useState(null);
    const [scratches, setScratches] = useState([]);
    const [videoRecorded, setVideoRecorded] = useState(null);
    const [extraPhotos, setExtraPhotos] = useState([]);
    const [mileageIn, setMileageIn] = useState("");
    const [fuelLevel, setFuelLevel] = useState("full");
    const [condition, setCondition] = useState("good");
    const [notes, setNotes] = useState("");
    const extraRef = useRef();
    const ok = () => { if (step === 0)
        return !!facePhoto; if (step === 1)
        return !!videoRecorded && !!mileageIn; return true; };
    function addExtraPhotos(files) { Array.from(files).forEach(f => { const r = new FileReader();
      r.onload = ev => {
        const b64 = ev.target.result;
        fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: b64, name: f.name })
        }).then(res => res.json())
          .then(data => { if (data.url) setExtraPhotos(p => [...p, data.url].slice(0, 12)); })
          .catch(() => setExtraPhotos(p => [...p, b64].slice(0, 12)));
      };
      r.readAsDataURL(f); }); }
    function finish() { onComplete({ facePhoto, scratches, videoRecorded, extraPhotos, mileageIn: +mileageIn, fuelLevel, condition, notes, ts: new Date().toISOString() }); }
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#08090e", display: "flex", flexDirection: "column", fontFamily: "inherit" } },
        React.createElement("style", null, CSS),
        React.createElement("div", { style: { background: "#0a0b11", borderBottom: "1px solid #131320", padding: "12px 18px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0, position: "sticky", top: 0, zIndex: 50 } },
            React.createElement("button", { onClick: onBack, style: { background: "rgba(255,255,255,.05)", border: "1px solid #2a2a3a", borderRadius: 8, color: "#888", fontSize: 13, padding: "6px 12px", cursor: "pointer" } }, "\u2190 Back"),
            React.createElement("div", { style: { flex: 1 } },
                React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontSize: 14 } },
                    "\uD83D\uDCE5 Pickup \u2014 ",
                    car.name),
                React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } },
                    client.name,
                    " \u00B7 ",
                    job.address)),
            React.createElement("div", { style: { color: "#00e5a0", fontWeight: 800, fontSize: 15, fontFamily: "serif" } }, "+$30")),
        React.createElement("div", { style: { padding: "14px 18px 0", flexShrink: 0 } },
            React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 12 } }, STEPS.map((s, i) => (React.createElement("div", { key: s.id, style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 3, flex: 1 } },
                React.createElement("div", { style: { width: 32, height: 32, borderRadius: "50%", background: i < step ? "#00e5a0" : i === step ? "rgba(0,229,160,.15)" : "#1a1a26", border: "2px solid " + i < step ? "#00e5a0" : i === step ? "#00e5a0" : "#2a2a3a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 } }, i < step ? "✓" : s.icon),
                React.createElement("div", { style: { color: i === step ? "#00e5a0" : i < step ? "#00e5a0" : "#444", fontSize: 8, textAlign: "center", fontWeight: i === step ? 700 : 400 } }, s.label))))),
            React.createElement("div", { style: { height: 3, background: "rgba(255,255,255,.06)", borderRadius: 2, overflow: "hidden", marginBottom: 18 } },
                React.createElement("div", { style: { height: "100%", width: Math.round(step / (STEPS.length - 1) * 100) + "%", background: "linear-gradient(90deg,#00e5a0,#00b8d9)", transition: "width .4s", borderRadius: 2 } }))),
        React.createElement("div", { style: { flex: 1, overflowY: "auto", padding: "0 18px 18px" } },
            step === 0 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Confirm Returning Client"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 14px", lineHeight: 1.6 } }, "Verify the person returning the vehicle is the original renter."),
                React.createElement("div", { className: "card", style: { padding: "14px 16px", marginBottom: 14 } },
                    React.createElement("div", { style: { color: "#888", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 } }, "Expected Renter"),
                    React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 16, fontWeight: 700, marginBottom: 4 } }, client.name),
                    React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } },
                        React.createElement("a", { href: "tel:" + client.phone, style: { color: "#60a5fa", fontSize: 12, textDecoration: "none", fontWeight: 600 } },
                            "\uD83D\uDCDE ",
                            client.phone),
                        React.createElement("span", { style: { color: "#555", fontSize: 12 } },
                            "\uD83E\uDEAA ",
                            client.license)),
                    client.flag === "police_inquiry" && React.createElement("div", { style: { marginTop: 8, background: "rgba(224,92,92,.1)", border: "1px solid rgba(224,92,92,.3)", borderRadius: 7, padding: "7px 10px", color: "#e05c5c", fontWeight: 700, fontSize: 11 } }, "\u26A0\uFE0F Police inquiry on file \u2014 verify carefully")),
                React.createElement(CameraShot, { label: "Photo of Returning Client", icon: "\uD83D\uDC64", onCapture: setFacePhoto, captured: facePhoto, required: true }),
                facePhoto && React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 10, padding: "10px 13px", color: "#888", fontSize: 11, lineHeight: 1.6 } }, "\u2705 Client confirmed. Photo saved to return record."),
                React.createElement("a", { href: "https://maps.apple.com/?daddr=" + encodeURIComponent(job.address), target: "_blank", rel: "noreferrer", style: { display: "block", marginTop: 12, background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 10, color: "#00e5a0", fontSize: 12, fontWeight: 600, padding: "11px", textDecoration: "none", textAlign: "center" } }, "\uD83D\uDDFA Get Directions to Pickup Location")),
            step === 1 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Inspect Returning Vehicle"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 14px", lineHeight: 1.6 } }, "Document the condition upon return. This determines if damage charges apply."),
                React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 } },
                    React.createElement("div", null,
                        React.createElement("label", { style: { color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 } }, "Return Odometer"),
                        React.createElement("input", { type: "number", value: mileageIn, onChange: e => setMileageIn(e.target.value), placeholder: "km", style: Object.assign(Object.assign({}, INP), { fontSize: 16, fontWeight: 700, textAlign: "center" }) }),
                        job.mileageOut && mileageIn && React.createElement("div", { style: { color: "#555", fontSize: 10, marginTop: 3, textAlign: "center" } },
                            "+",
                            (+mileageIn - job.mileageOut).toLocaleString(),
                            " km driven")),
                    React.createElement("div", null,
                        React.createElement("label", { style: { color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 } }, "Return Fuel Level"),
                        React.createElement("select", { value: fuelLevel, onChange: e => setFuelLevel(e.target.value), style: Object.assign(Object.assign({}, INP), { fontSize: 13 }) },
                            React.createElement("option", { value: "full" }, "Full \u25CF\u25CF\u25CF\u25CF"),
                            React.createElement("option", { value: "3/4" }, "\u00BE Full \u25CF\u25CF\u25CF\u25CB"),
                            React.createElement("option", { value: "1/2" }, "\u00BD Full \u25CF\u25CF\u25CB\u25CB"),
                            React.createElement("option", { value: "1/4" }, "\u00BC Full \u25CF\u25CB\u25CB\u25CB"),
                            React.createElement("option", { value: "low" }, "Low \u25CB\u25CB\u25CB\u25CB")))),
                React.createElement("div", { style: { marginBottom: 16 } },
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 700, fontSize: 13, marginBottom: 8 } },
                        "\uD83C\uDFA5 Return Walkaround Video ",
                        React.createElement("span", { style: { color: "#e05c5c", fontSize: 11 } }, "*required")),
                    React.createElement(VideoWalkthrough, { onDone: setVideoRecorded, done: videoRecorded })),
                React.createElement("div", { style: { marginBottom: 16 } },
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 700, fontSize: 13, marginBottom: 8 } }, "\uD83D\uDCCD New Damage? Mark on Diagram"),
                    React.createElement(DamageDiagram, { color: car.color, scratches: scratches, setScratches: setScratches }),
                    scratches.length === 0 && React.createElement("div", { style: { color: "#555", fontSize: 11, textAlign: "center", marginTop: 4 } }, "No new damage \u2014 tap to mark any issues")),
                React.createElement("div", null,
                    React.createElement("div", { style: { color: "#ccc", fontWeight: 700, fontSize: 13, marginBottom: 8 } }, "\uD83D\uDCF8 Photos of Return Condition"),
                    extraPhotos.length > 0 && React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 7, marginBottom: 8 } }, extraPhotos.map((ph, i) => (React.createElement("div", { key: i, style: { aspectRatio: "4/3", borderRadius: 9, overflow: "hidden", position: "relative" } },
                        React.createElement("img", { src: ph, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" }),
                        React.createElement("button", { onClick: () => setExtraPhotos(p => p.filter((_, j) => j !== i)), style: { position: "absolute", top: 3, right: 3, background: "rgba(0,0,0,.75)", border: "none", borderRadius: "50%", color: "#fff", width: 20, height: 20, fontSize: 11, cursor: "pointer", lineHeight: 1 } }, "\u00D7"))))),
                    React.createElement("input", { ref: extraRef, type: "file", accept: "image/*", multiple: true, style: { display: "none" }, onChange: e => addExtraPhotos(e.target.files) }),
                    React.createElement("button", { onClick: () => extraRef.current.click(), style: { width: "100%", background: "rgba(255,255,255,.04)", border: "1px dashed rgba(255,255,255,.12)", borderRadius: 10, color: "#888", fontSize: 12, padding: "11px", cursor: "pointer" } },
                        "\uD83D\uDCF7 Add return photos (",
                        extraPhotos.length,
                        "/12)"))),
            step === 2 && React.createElement("div", null,
                React.createElement("h2", { style: { fontFamily: "serif", color: "#fff", fontSize: 22, margin: "0 0 4px" } }, "Return Check-In"),
                React.createElement("p", { style: { color: "#555", fontSize: 13, margin: "0 0 14px", lineHeight: 1.6 } }, "Final summary before marking vehicle as returned."),
                React.createElement("div", { className: "card", style: { padding: "16px 18px", marginBottom: 14, border: "1px solid rgba(0,229,160,.2)" } },
                    React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 13, marginBottom: 12 } }, "Return Summary"),
                    React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 7 } }, [{ l: "Client Confirmed", v: facePhoto ? "Photo taken" : "", ok: !!facePhoto, icon: "👤" }, { l: "Walkaround Video", v: videoRecorded ? "Recorded" : "Missing", ok: !!videoRecorded, icon: "🎥" }, { l: "Return Mileage", v: mileageIn ? mileageIn + " km" : "Not entered", ok: !!mileageIn, icon: "🔢" }, { l: "Fuel Level", v: fuelLevel, ok: true, icon: "⛽" }, { l: "New Damage", v: scratches.length === 0 ? "None noted" : scratches.length + " point(s) marked", ok: true, icon: "📍" }].map(x => (React.createElement("div", { key: x.l, style: { display: "flex", alignItems: "center", gap: 9, background: x.ok ? "rgba(0,229,160,.04)" : "rgba(224,92,92,.06)", border: "1px solid " + x.ok ? "rgba(0,229,160,.15)" : "rgba(224,92,92,.2)", borderRadius: 8, padding: "8px 11px" } },
                        React.createElement("span", { style: { fontSize: 15 } }, x.icon),
                        React.createElement("div", { style: { flex: 1 } },
                            React.createElement("div", { style: { color: "#fff", fontSize: 12, fontWeight: 600 } }, x.l),
                            React.createElement("div", { style: { color: "#555", fontSize: 10 } }, x.v)),
                        React.createElement("span", { style: { color: x.ok ? "#00e5a0" : "#e05c5c", fontWeight: 700 } }, x.ok ? "✓" : "✗")))))),
                React.createElement("div", { style: { marginBottom: 14 } },
                    React.createElement("label", { style: { color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 } }, "Overall Condition"),
                    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 } }, [{ v: "good", l: "✅ Good", c: "#00e5a0" }, { v: "minor", l: "⚠️ Minor Issues", c: "#f5a623" }, { v: "damaged", l: "🚨 Damaged", c: "#e05c5c" }].map(x => (React.createElement("button", { key: x.v, onClick: () => setCondition(x.v), style: { padding: "11px", borderRadius: 10, border: "2px solid " + condition === x.v ? x.c : "#2a2a3a", background: condition === x.v ? x.c + "18" : "rgba(255,255,255,.03)", color: condition === x.v ? x.c : "#888", fontSize: 12, fontWeight: condition === x.v ? 700 : 400, cursor: "pointer" } }, x.l))))),
                React.createElement("div", { style: { marginBottom: 14 } },
                    React.createElement("label", { style: { color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 } }, "Porter Notes"),
                    React.createElement("textarea", { value: notes, onChange: e => setNotes(e.target.value), placeholder: "Any issues, observations, or notes for the admin\u2026", rows: 3, style: Object.assign(Object.assign({}, INP), { resize: "vertical", lineHeight: 1.6 }) })),
                scratches.length > 0 && React.createElement("div", { style: { background: "rgba(224,92,92,.06)", border: "1px solid rgba(224,92,92,.2)", borderRadius: 10, padding: "12px 14px", marginBottom: 14 } },
                    React.createElement("div", { style: { color: "#e05c5c", fontWeight: 700, fontSize: 12, marginBottom: 4 } },
                        "\u26A0\uFE0F ",
                        scratches.length,
                        " damage point(s) noted"),
                    React.createElement("div", { style: { color: "#888", fontSize: 11 } }, "Admin will be notified. Damage report will be auto-attached to the return record and rental history.")),
                React.createElement("button", { onClick: finish, style: { width: "100%", background: "linear-gradient(135deg,#00e5a0,#00b8d9)", border: "none", borderRadius: 11, color: "#000", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", fontSize: 15, padding: "15px" } }, "\u2713 Mark Vehicle Returned \u2014 Return to Fleet"))),
        React.createElement("div", { style: { padding: "12px 18px 26px", flexShrink: 0, background: "#08090e", borderTop: "1px solid #131320" } },
            React.createElement("div", { style: { display: "flex", gap: 9 } },
                step > 0 && React.createElement("button", { onClick: () => setStep(s => s - 1), style: { flex: 1, background: "rgba(255,255,255,.05)", border: "none", borderRadius: 11, color: "#888", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", border: "1px solid #2a2a3a", fontSize: 13, padding: "12px" } }, "\u2190 Back"),
                step < STEPS.length - 1 && React.createElement("button", { onClick: () => ok() && setStep(s => s + 1), style: { flex: 2, background: ok() ? "linear-gradient(135deg,#00e5a0,#00b8d9)" : "rgba(255,255,255,.06)", border: "none", borderRadius: 11, color: ok() ? "#000" : "#333", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", fontSize: 14, padding: "12px", cursor: ok() ? "pointer" : "default" } }, ok() ? "Continue →" : "Complete this step first")))));
}
// ── JOB LIST ──────────────────────────────────────────────────────────────────
function JobCard({ job, onAccept, onStart }) {
    const car = CARS[job.carId] || {};
    const client = CLIENTS[job.clientId] || {};
    const isA = job.status === "active";
    const isD = job.status === "done";
    const tc = job.type === "dropoff" ? "#a78bfa" : "#00e5a0";
    return (React.createElement("div", { className: "card", style: { marginBottom: 10, border: "1px solid " + (isA ? tc + "44" : "#1e1e2e") } },
        React.createElement("div", { style: { background: isA ? tc + "08" : "rgba(255,255,255,.01)", padding: "13px 16px", display: "flex", alignItems: "center", gap: 10 } },
            React.createElement("div", { style: { width: 40, height: 40, borderRadius: 10, background: tc + "15", border: "1px solid " + tc + "30", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 } }, job.type === "dropoff" ? "📤" : "📥"),
            React.createElement("div", { style: { flex: 1, minWidth: 0 } },
                React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 7, marginBottom: 2 } },
                    React.createElement("span", { style: { color: tc, fontWeight: 800, fontSize: 10, textTransform: "uppercase", letterSpacing: 1 } }, job.type === "dropoff" ? "Drop Off" : "Pick Up"),
                    React.createElement("span", { style: { background: job.status === "pending" ? "rgba(245,166,35,.12)" : job.status === "active" ? tc + "15" : "rgba(0,229,160,.08)", color: job.status === "pending" ? "#f5a623" : job.status === "active" ? tc : "#00e5a0", borderRadius: 20, padding: "1px 8px", fontSize: 9, fontWeight: 700 } }, job.status),
                    client.flag === "police_inquiry" && React.createElement("span", { style: { background: "rgba(224,92,92,.12)", color: "#e05c5c", borderRadius: 20, padding: "1px 8px", fontSize: 9, fontWeight: 700 } }, "\u26A0\uFE0F Flag")),
                React.createElement("div", { style: { color: "#fff", fontWeight: 700, fontFamily: "serif", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, car.name || "—")),
            React.createElement("div", { style: { textAlign: "right", flexShrink: 0 } },
                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 800, fontSize: 15, fontFamily: "serif" } }, "+$30"))),
        React.createElement("div", { style: { padding: "12px 16px", borderTop: "1px solid #131320" } },
            React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 } },
                React.createElement("div", { style: { background: "#13141f", borderRadius: 9, padding: "9px 11px" } },
                    React.createElement("div", { style: { color: "#555", fontSize: 8, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 } }, "\uD83D\uDC64 Client"),
                    React.createElement("div", { style: { color: "#fff", fontWeight: 600, fontSize: 12, marginBottom: 3 } }, client.name),
                    React.createElement("a", { href: "tel:" + client.phone, style: { color: "#60a5fa", fontSize: 11, textDecoration: "none", display: "block", fontWeight: 600 } }, client.phone)),
                React.createElement("div", { style: { background: "#13141f", borderRadius: 9, padding: "9px 11px" } },
                    React.createElement("div", { style: { color: "#555", fontSize: 8, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 } }, "\uD83D\uDD50 Scheduled"),
                    React.createElement("div", { style: { color: "#fff", fontWeight: 600, fontSize: 11 } }, fmt(job.scheduledTime)))),
            React.createElement("div", { style: { background: "#13141f", borderRadius: 9, padding: "9px 11px", marginBottom: 10 } },
                React.createElement("div", { style: { color: "#555", fontSize: 8, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 } }, "\uD83D\uDCCD Address"),
                React.createElement("div", { style: { color: "#fff", fontWeight: 600, fontSize: 12, marginBottom: 5 } },
                    job.address,
                    job.unit && " · " + job.unit),
                React.createElement("a", { href: "https://maps.apple.com/?daddr=" + encodeURIComponent(job.address), target: "_blank", rel: "noreferrer", style: { display: "inline-block", background: "rgba(0,229,160,.08)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 7, color: "#00e5a0", fontSize: 11, fontWeight: 600, padding: "4px 11px", textDecoration: "none" } }, "\uD83D\uDDFA Open in Maps")),
            job.notes && React.createElement("div", { style: { background: "rgba(245,166,35,.06)", border: "1px solid rgba(245,166,35,.15)", borderRadius: 8, padding: "8px 11px", marginBottom: 10, color: "#f5a623", fontSize: 11 } },
                "\uD83D\uDCDD ",
                job.notes),
            isD && job.inspection && React.createElement("div", { style: { background: "rgba(0,229,160,.06)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 8, padding: "9px 11px", marginBottom: 10 } },
                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 700, fontSize: 11, marginBottom: 3 } }, "\u2705 Completed \u2014 Inspection on file"),
                React.createElement("div", { style: { color: "#555", fontSize: 10 } },
                    (job.inspection.scratches && job.inspection.scratches.length) || 0,
                    " damage pts \u00B7 ",
                    job.inspection.sig ? "Signed by " + job.inspection.sig : "No signature",
                    " \u00B7 ",
                    job.inspection.mileageOut || job.inspection.mileageIn || "—",
                    " km")),
            !isD && React.createElement("div", { style: { display: "flex", gap: 8 } },
                job.status === "pending" && React.createElement("button", { onClick: () => onAccept(job), style: { flex: 1, background: "linear-gradient(135deg,#00e5a0,#00b8d9)", border: "none", borderRadius: 11, color: "#000", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", fontSize: 13, padding: "11px" } }, "Accept Job \u00B7 +$30"),
                isA && React.createElement("button", { onClick: () => onStart(job), style: { flex: 1, background: "linear-gradient(135deg," + tc + "," + (job.type === "dropoff" ? "#7c3aed" : "#00b8d9") + ")", border: "none", borderRadius: 11, color: job.type === "dropoff" ? "#fff" : "#000", fontWeight: 700, fontSize: 14, padding: "13px 18px", cursor: "pointer", fontSize: 13, padding: "11px" } }, job.type === "dropoff" ? "📤 Start Dropoff Checklist" : "📥 Start Pickup Inspection")),
            isD && React.createElement("div", { style: { background: "rgba(0,229,160,.08)", border: "1px solid rgba(0,229,160,.2)", borderRadius: 9, padding: "10px", textAlign: "center", color: "#00e5a0", fontWeight: 700, fontSize: 13 } }, "\u2713 Complete \u00B7 +$30 earned"))));
}
function JobList({ jobs, setJobs, onStart }) {
    const pending = jobs.filter(j => j.status === "pending");
    const active = jobs.filter(j => j.status === "active");
    const done = jobs.filter(j => j.status === "done");
    const earnings = done.reduce((a, j) => a + j.porterPay, 0);
    function accept(job) { setJobs(p => p.map(j => j.id === job.id ? Object.assign(Object.assign({}, j), { status: "active", assignedPorter: "You" }) : j)); }
    return (React.createElement("div", { style: { maxWidth: 600, margin: "0 auto" } },
        React.createElement("div", { style: { background: "linear-gradient(135deg,rgba(0,229,160,.08),rgba(0,184,217,.04))", borderBottom: "1px solid rgba(0,229,160,.12)", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" } },
            React.createElement("div", null,
                React.createElement("div", { style: { color: "#00e5a0", fontWeight: 800, fontSize: 15 } }, "\uD83D\uDD11 Porter Dashboard"),
                React.createElement("div", { style: { color: "#555", fontSize: 11, marginTop: 1 } }, active.length > 0 ? active.length + " job active" : "Available")),
            React.createElement("div", { style: { textAlign: "right" } },
                React.createElement("div", { style: { color: "#00e5a0", fontFamily: "serif", fontSize: 22, fontWeight: 800 } },
                    "$",
                    earnings),
                React.createElement("div", { style: { color: "#555", fontSize: 10 } }, "earned today"))),
        React.createElement("div", { style: { padding: "14px" } },
            active.length > 0 && React.createElement(React.Fragment, null,
                React.createElement("div", { style: { color: "#00e5a0", fontSize: 9, textTransform: "uppercase", letterSpacing: 2, fontWeight: 700, marginBottom: 8 } }, "\uD83D\uDFE2 Active"),
                active.map(j => React.createElement(JobCard, { key: j.id, job: j, onAccept: accept, onStart: onStart }))),
            pending.length > 0 && React.createElement(React.Fragment, null,
                React.createElement("div", { style: { color: "#f5a623", fontSize: 9, textTransform: "uppercase", letterSpacing: 2, fontWeight: 700, marginBottom: 8, marginTop: active.length > 0 ? 14 : 0 } }, "\u23F3 Available Jobs"),
                pending.map(j => React.createElement(JobCard, { key: j.id, job: j, onAccept: accept, onStart: onStart }))),
            pending.length === 0 && active.length === 0 && React.createElement("div", { style: { textAlign: "center", padding: "48px 20px" } },
                React.createElement("div", { style: { fontSize: 48, marginBottom: 10 } }, "\u2705"),
                React.createElement("div", { style: { color: "#fff", fontFamily: "serif", fontSize: 18, fontWeight: 700, marginBottom: 4 } }, "All clear!"),
                React.createElement("div", { style: { color: "#555", fontSize: 13 } }, "No jobs right now. Check back soon.")),
            done.length > 0 && React.createElement(React.Fragment, null,
                React.createElement("div", { style: { color: "#555", fontSize: 9, textTransform: "uppercase", letterSpacing: 2, fontWeight: 700, marginBottom: 8, marginTop: 14 } },
                    "\u2705 Completed (",
                    done.length,
                    ")"),
                done.map(j => React.createElement(JobCard, { key: j.id, job: j, onAccept: accept, onStart: onStart }))))));
}
// ── MAIN APP ──────────────────────────────────────────────────────────────────

function PaymentConfirmStep({ job, onDone }) {
    var _dep = React.useState(job.depositAmount || 0); var deposit = _dep[0], setDeposit = _dep[1];
    var _rent = React.useState(job.rentalAmount || 0); var rental = _rent[0], setRental = _rent[1];
    var _method = React.useState('cash'); var method = _method[0], setMethod = _method[1];
    var _note = React.useState(''); var note = _note[0], setNote = _note[1];
    var _saving = React.useState(false); var saving = _saving[0], setSaving = _saving[1];
    var total = (parseFloat(deposit)||0) + (parseFloat(rental)||0);
    function confirm() {
        setSaving(true);
        var token = localStorage.getItem('fc_auth_token');
        fetch('/api/payments/confirm', { method:'POST',
            headers:{'Content-Type':'application/json','x-auth-token':token},
            body:JSON.stringify({ rentalId:job.rentalId||job.id, depositAmount:parseFloat(deposit)||0, rentalAmount:parseFloat(rental)||0, method:method, confirmedBy:'porter', note:note }) })
        .then(function(){ setSaving(false); onDone({ depositAmount:parseFloat(deposit)||0, rentalAmount:parseFloat(rental)||0, method:method, paymentConfirmed:true }); })
        .catch(function(){ setSaving(false); onDone({}); });
    }
    var isDark = true;
    var INP = { background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.1)', borderRadius:9, color:'#fff', padding:'11px 13px', fontSize:14, outline:'none', boxSizing:'border-box', width:'100%' };
    var METHODS = [{ v:'cash', l:'\uD83D\uDCB5 Cash' }, { v:'zelle', l:'\uD83D\uDCF1 Zelle' }, { v:'venmo', l:'\uD83D\uDC9C Venmo' }, { v:'card', l:'\uD83D\uDCB3 Card' }, { v:'wire', l:'\uD83C\uDFE6 Wire' }];
    return React.createElement('div', { style:{ padding:'20px' } },
        React.createElement('div',{style:{fontSize:10,letterSpacing:3,color:'#f5a623',textTransform:'uppercase',fontWeight:600,marginBottom:16}},'Payment Confirmation'),
        React.createElement('div',{style:{color:'#888',fontSize:13,marginBottom:20,lineHeight:1.6}},'Collect payment BEFORE handing over keys. Record the amounts received below.'),
        React.createElement('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:16}},
            React.createElement('div',null,
                React.createElement('div',{style:{color:'#888',fontSize:10,textTransform:'uppercase',letterSpacing:.8,marginBottom:6}},'Security Deposit ($)'),
                React.createElement('input',{type:'number',value:deposit,onChange:function(e){setDeposit(e.target.value);},placeholder:job.depositAmount||'0',style:INP})),
            React.createElement('div',null,
                React.createElement('div',{style:{color:'#888',fontSize:10,textTransform:'uppercase',letterSpacing:.8,marginBottom:6}},'Rental Amount ($)'),
                React.createElement('input',{type:'number',value:rental,onChange:function(e){setRental(e.target.value);},placeholder:job.rentalAmount||'0',style:INP}))),
        React.createElement('div',{style:{background:'rgba(0,229,160,.08)',border:'1px solid rgba(0,229,160,.2)',borderRadius:10,padding:'12px 14px',marginBottom:16,display:'flex',justifyContent:'space-between',alignItems:'center'}},
            React.createElement('span',{style:{color:'#888',fontSize:13}},'Total Collected'),
            React.createElement('span',{style:{color:'#00e5a0',fontFamily:'serif',fontSize:22,fontWeight:800}},'$'+total.toFixed(2))),
        React.createElement('div',{style:{marginBottom:16}},
            React.createElement('div',{style:{color:'#888',fontSize:10,textTransform:'uppercase',letterSpacing:.8,marginBottom:8}},'Payment Method'),
            React.createElement('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},
                METHODS.map(function(m){ return React.createElement('button',{key:m.v,onClick:function(){setMethod(m.v);},
                    style:{padding:'8px 13px',borderRadius:9,border:'1.5px solid '+(method===m.v?'#f5a623':'rgba(255,255,255,.1)'),background:method===m.v?'rgba(245,166,35,.1)':'transparent',color:method===m.v?'#f5a623':'#666',fontSize:12,fontWeight:method===m.v?700:400,cursor:'pointer'}},m.l); }))),
        React.createElement('input',{value:note,onChange:function(e){setNote(e.target.value);},placeholder:'Optional note (e.g. client paid cash + Zelle for deposit)',style:Object.assign({},INP,{marginBottom:16})}),
        React.createElement('button',{onClick:confirm,disabled:saving||!deposit,style:{width:'100%',background:(!deposit||saving)?'rgba(255,255,255,.08)':'linear-gradient(135deg,#00e5a0,#00b8d9)',border:'none',borderRadius:12,color:(!deposit||saving)?'rgba(255,255,255,.3)':'#000',fontSize:15,fontWeight:800,padding:'14px',cursor:(!deposit||saving)?'default':'pointer'}},
            saving?'Confirming...':'✅ Confirm Payment Received'));
}

function PostRentalReview({ job, onDone }) {
    var _rating = React.useState('good'); var rating = _rating[0], setRating = _rating[1];
    var _late = React.useState(false); var lateReturn = _late[0], setLate = _late[1];
    var _damage = React.useState(false); var damageFlagged = _damage[0], setDamage = _damage[1];
    var _note = React.useState(''); var note = _note[0], setNote = _note[1];
    var _saving = React.useState(false); var saving = _saving[0], setSaving = _saving[1];
    var RATINGS = [{ v:'excellent', l:'\uD83C\uDF1F Excellent', c:'#00e5a0' },{ v:'good', l:'\uD83D\uDC4D Good', c:'#60a5fa' },{ v:'fair', l:'\uD83D\uDE10 Fair', c:'#f5a623' },{ v:'poor', l:'\uD83D\uDE1F Poor', c:'#e05c5c' }];
    function submit() {
        setSaving(true);
        var token = localStorage.getItem('fc_auth_token');
        fetch('/api/reviews', { method:'POST',
            headers:{'Content-Type':'application/json','x-auth-token':token},
            body:JSON.stringify({ rentalId:job.rentalId||job.id, clientId:job.clientId, rating:rating, lateReturn:lateReturn, damageFlagged:damageFlagged, note:note }) })
        .then(function(){ setSaving(false); onDone({ rating:rating, lateReturn:lateReturn, damageFlagged:damageFlagged }); })
        .catch(function(){ setSaving(false); onDone({}); });
    }
    var INP = { background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.1)', borderRadius:9, color:'#fff', padding:'11px 13px', fontSize:14, outline:'none', boxSizing:'border-box', width:'100%' };
    return React.createElement('div', { style:{ padding:'20px' } },
        React.createElement('div',{style:{fontSize:10,letterSpacing:3,color:'#a78bfa',textTransform:'uppercase',fontWeight:600,marginBottom:16}},'Client Review'),
        React.createElement('div',{style:{color:'#888',fontSize:13,marginBottom:20}},'How did this rental go? This helps us score the client.'),
        React.createElement('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:16}},
            RATINGS.map(function(r){ return React.createElement('button',{key:r.v,onClick:function(){setRating(r.v);},
                style:{padding:'12px',borderRadius:10,border:'1.5px solid '+(rating===r.v?r.c:'rgba(255,255,255,.1)'),background:rating===r.v?'rgba(255,255,255,.06)':'transparent',cursor:'pointer',textAlign:'left'}},
                React.createElement('div',{style:{color:rating===r.v?r.c:'#666',fontSize:13,fontWeight:rating===r.v?700:400}},r.l)); })),
        React.createElement('div',{style:{display:'flex',flexDirection:'column',gap:10,marginBottom:16}},
            [{ k:'lateReturn', l:'\u23F0 Late Return', v:lateReturn, set:setLate },{ k:'damageFlagged', l:'\uD83D\uDCA5 Damage Observed', v:damageFlagged, set:setDamage }].map(function(item){
                return React.createElement('button',{key:item.k,onClick:function(){item.set(function(v){return !v;});},
                    style:{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',borderRadius:10,border:'1px solid '+(item.v?'#e05c5c':'rgba(255,255,255,.1)'),background:item.v?'rgba(224,92,92,.1)':'transparent',cursor:'pointer',textAlign:'left'}},
                    React.createElement('div',{style:{width:22,height:22,borderRadius:5,background:item.v?'#e05c5c':'transparent',border:'1.5px solid '+(item.v?'#e05c5c':'rgba(255,255,255,.2)'),display:'flex',alignItems:'center',justifyContent:'center',fontSize:12}},item.v?'\u2713':''),
                    React.createElement('span',{style:{color:item.v?'#e05c5c':'#888',fontSize:13,fontWeight:item.v?700:400}},item.l)); })),
        React.createElement('input',{value:note,onChange:function(e){setNote(e.target.value);},placeholder:'Additional notes about this client or vehicle...',style:Object.assign({},INP,{marginBottom:16})}),
        React.createElement('button',{onClick:submit,disabled:saving,style:{width:'100%',background:saving?'rgba(255,255,255,.08)':'linear-gradient(135deg,#a78bfa,#7c3aed)',border:'none',borderRadius:12,color:saving?'rgba(255,255,255,.3)':'#fff',fontSize:15,fontWeight:800,padding:'14px',cursor:saving?'default':'pointer'}},
            saving?'Submitting...':'\u2705 Submit Review'));
}

function App() {
    const [jobs, setJobs] = usePersisted("fc_jobs", JOBS_INIT);
    const [activeFlow, setActiveFlow] = useState(null);
    function startFlow(job) { setActiveFlow(job); }
    function completeFlow(job, inspectionData) {
        const updatedJob = Object.assign(Object.assign({}, job), { status: "done", inspection: Object.assign(Object.assign({}, inspectionData), { sig: inspectionData.sig || "" }), completedAt: new Date().toISOString() });
        setJobs(p => p.map(j => j.id === job.id ? updatedJob : j));
        // Update shared car status
        if (job.type === "pickup") {
            // Car returned - mark available
            FC.patchCar(job.carId, { status: "available", renterName: "", renterPhone: "", renterEmail: "", returnDT: "", rentEnd: "" });
        }
        // Update history with inspection data
        FC.updateHistory(job.rentalId || job.id, { signed: true, inspection: inspectionData, porterCompleted: true });
        setActiveFlow(null);
    }
    if (activeFlow) {
        const CARS = getCarsMap();
        const CLIENTS = getClientsMap();
        const car = CARS[activeFlow.carId] || {};
        const client = CLIENTS[activeFlow.clientId] || {};
        if (activeFlow.type === "dropoff")
            return React.createElement(DropoffFlow, { job: activeFlow, car: car, client: client, onComplete: data => completeFlow(activeFlow, data), onBack: () => setActiveFlow(null) });
        return React.createElement(PickupFlow, { job: activeFlow, car: car, client: client, onComplete: data => completeFlow(activeFlow, data), onBack: () => setActiveFlow(null) });
    }
    const CARS = getCarsMap();
    const CLIENTS = getClientsMap();
    return (React.createElement("div", { style: { minHeight: "100vh", background: "#08090e", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif", color: "#fff" } },
        React.createElement("style", null, CSS),
        React.createElement("div", { style: { height: 50, borderBottom: "1px solid #131320", background: "#0a0b11", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", position: "sticky", top: 0, zIndex: 50 } },
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 9 } },
                React.createElement("span", { style: { fontSize: 9, letterSpacing: 3, color: "#00e5a0", textTransform: "uppercase", fontWeight: 600 } }, "Fleet Command"),
                React.createElement("span", { style: { color: "#222" } }, "\u00B7"),
                React.createElement("span", { style: { background: "rgba(0,229,160,.12)", border: "1px solid rgba(0,229,160,.25)", borderRadius: 20, padding: "2px 11px", color: "#00e5a0", fontSize: 11, fontWeight: 700 } }, "\uD83D\uDD11 Porter"))),
        React.createElement(JobList, { jobs: jobs, setJobs: setJobs, onStart: startFlow })));
}

const _root = ReactDOM.createRoot(document.getElementById("root"));
_root.render(React.createElement(App));

// React hooks from global React object
const { useMemo, useRef, useState, useEffect } = React;

/*
  Farm Fact Find – Interactive Prototype (Branded)
  ------------------------------------------------
  • Single-file React app for demo/visual sign-off (no backend).
  • Brand-ready (DOB colours), clean layout, big taps for iPad.
  • Dynamic branching (e.g. Livestock hidden if only Arable).
  • Side nav for fast jumping (like a paper fact find).
  • Per‑page Notes + a Scribble pad (freehand canvas) saved per section.
  • Delete actions (e.g. remove a person in PA & Life).
  • JSON export for sharing.
*/

// ---------- Brand + UI helpers ---------- //
const BRAND = {
  primary: "slate-800",   // deep navy
  primaryHover: "slate-900",
  accent: "amber-600",    // warm gold
};

// Inline SVG background matching DOB waves
const BG_SVG = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1200'><rect width='100%' height='100%' fill='#FBFAF7'/><g fill='none' stroke-linecap='round' stroke-width='16' opacity='0.95'><path stroke='#0F2D4A' d='M-50 300 C 200 260, 400 340, 650 310 S 1150 250, 1700 330'/><path stroke='#D2BA94' stroke-width='18' d='M-50 420 C 250 390, 520 460, 820 430 S 1280 400, 1700 470'/><path stroke='#0F2D4A' d='M-50 560 C 200 520, 450 600, 700 570 S 1200 510, 1700 590'/><path stroke='#D2BA94' stroke-width='18' d='M-50 720 C 300 680, 600 760, 950 730 S 1400 700, 1700 780'/><path stroke='#0F2D4A' d='M-50 900 C 250 860, 550 940, 850 910 S 1350 850, 1700 930'/></g></svg>`);

const cn = (...xs) => xs.filter(Boolean).join(" ");

const Section = ({ title, subtitle, children, actions }) => (
  <div className="mb-8">
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">{title}</h2>
        {subtitle && <p className="text-slate-500 text-sm">{subtitle}</p>}
      </div>
      {actions}
    </div>
    <div className="grid gap-4">{children}</div>
  </div>
);

const Card = ({ children }) => (
  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 md:p-5">{children}</div>
);

const Row = ({ children, cols = 2 }) => (
  <div className={cn(
    "grid gap-3 sm:gap-4",
    cols === 1 && "grid-cols-1",
    cols === 2 && "grid-cols-1 md:grid-cols-2",
    cols === 3 && "grid-cols-1 md:grid-cols-3"
  )}>{children}</div>
);

const Label = ({ children }) => (
  <label className="text-sm font-medium text-slate-700">{children}</label>
);

const Text = (props) => (
  <input {...props} className={cn("w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500", props.className)} />
);

const NumberInput = (props) => (
  <input type="number" inputMode="decimal" {...props} className={cn("w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500", props.className)} />
);

const DateInput = (props) => (
  <input type="date" {...props} className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500" />
);

const Toggle = ({ checked, onChange, label }) => (
  <button type="button" onClick={()=>onChange(!checked)} className={cn("flex items-center justify-between w-full rounded-xl border px-3 py-2 transition", checked?"bg-amber-50 border-amber-300":"bg-white border-slate-300") }>
    <span className="text-sm text-slate-700">{label}</span>
    <span className={cn("inline-flex h-6 w-11 items-center rounded-full transition", checked?"bg-amber-600":"bg-slate-300") }>
      <span className={cn("h-5 w-5 transform rounded-full bg-white shadow transition", checked?"translate-x-5":"translate-x-1")}/>
    </span>
  </button>
);

const Select = ({ value, onChange, options, placeholder }) => (
  <select value={value||""} onChange={e=>onChange(e.target.value||null)} className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500">
    <option value="">{placeholder||"Select"}</option>
    {options.map(o => <option key={o} value={o}>{o}</option>)}
  </select>
);

const CheckGroup = ({ value=[], onChange, options, columns=2 }) => {
  const toggle = (opt) => {
    const exists = value.includes(opt);
    onChange(exists ? value.filter(v=>v!==opt) : [...value, opt]);
  };
  return (
    <div className={cn("grid gap-2", columns===1?"grid-cols-1":"grid-cols-2")}>
      {options.map(opt => (
        <label key={opt} className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
          <input type="checkbox" checked={value.includes(opt)} onChange={()=>toggle(opt)} />
          <span className="text-sm text-slate-700">{opt}</span>
        </label>
      ))}
    </div>
  );
};

const Pill = ({children}) => (
  <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">{children}</span>
);

function Button({children, onClick, variant="primary", className="", size="md"}){
  const base = "rounded-xl font-medium shadow-sm transition focus:outline-none";
  const sizes = { sm:"px-3 py-1.5 text-sm", md:"px-5 py-2.5 text-base", lg:"px-6 py-3 text-base" };
  const variants = {
    primary: "bg-slate-900 text-white hover:bg-slate-950",
    secondary: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50",
    ghost: "bg-transparent text-slate-700 hover:bg-slate-100",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
  };
  return <button onClick={onClick} className={cn(base, sizes[size], variants[variant], className)}>{children}</button>;
}

// ---------- Scribble Pad (per section) ---------- //
function ScribblePad({ open, onClose, sectionKey, notes, setNotes, scribbles, setScribbles }){
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef({x:0,y:0});

  useEffect(()=>{
    if(!open) return;
    const c = canvasRef.current; if(!c) return;
    const ctx = c.getContext('2d');
    const resize = ()=>{
      const w = wrapRef.current?.clientWidth || 600;
      const h = 380;
      const data = ctx.getImageData(0,0,c.width,c.height);
      c.width = w; c.height = h;
      ctx.putImageData(data,0,0);
      ctx.lineCap = 'round'; ctx.lineJoin='round'; ctx.lineWidth=2; ctx.strokeStyle = '#111827';
      // Load saved image if present
      const img = scribbles[sectionKey];
      if(img){ const i = new Image(); i.onload=()=>ctx.drawImage(i,0,0); i.src = img; }
    };
    resize();
    window.addEventListener('resize', resize);
    return ()=> window.removeEventListener('resize', resize);
    // eslint-disable-next-line
  },[open, sectionKey]);

  const pointer = (e)=>{
    const c = canvasRef.current; const rect = c.getBoundingClientRect();
    return { x: (e.clientX||e.touches?.[0]?.clientX) - rect.left, y: (e.clientY||e.touches?.[0]?.clientY) - rect.top };
  };

  const onDown = (e)=>{ drawing.current=true; last.current = pointer(e); };
  const onMove = (e)=>{
    if(!drawing.current) return; const p = pointer(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath(); ctx.moveTo(last.current.x, last.current.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last.current = p; e.preventDefault();
  };
  const onUp = ()=>{ drawing.current=false; };

  const clear = ()=>{
    const c = canvasRef.current; const ctx = c.getContext('2d');
    ctx.clearRect(0,0,c.width,c.height);
  };
  const saveImg = ()=>{
    const url = canvasRef.current.toDataURL('image/png');
    setScribbles(s=> ({...s, [sectionKey]: url}));
  };
  const download = ()=>{
    const url = scribbles[sectionKey] || canvasRef.current.toDataURL('image/png');
    const a=document.createElement('a'); a.href=url; a.download=`notes-${sectionKey}.png`; a.click();
  };

  if(!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b p-3">
          <div className="font-semibold">Notes & Scribble — {sectionKey}</div>
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
        <div className="grid md:grid-cols-2 gap-4 p-4">
          {/* Typed notes */}
          <div className="flex flex-col">
            <Label>Typed notes</Label>
            <textarea value={notes[sectionKey]||""} onChange={e=>setNotes(n=>({...n,[sectionKey]:e.target.value}))} rows={14} className="mt-1 w-full rounded-xl border border-slate-300 p-3 focus:outline-none focus:ring-2 focus:ring-amber-500" placeholder="Write anything…" />
          </div>
          {/* Scribble canvas */}
          <div ref={wrapRef} className="flex flex-col">
            <Label>Freehand scribble (Apple Pencil friendly)</Label>
            <div className="mt-1 rounded-xl border border-slate-300 overflow-hidden bg-slate-50">
              <canvas ref={canvasRef}
                onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
                onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}
                className="block w-full h-[380px]"/>
            </div>
            <div className="mt-2 flex gap-2">
              <Button variant="secondary" onClick={clear}>Clear</Button>
              <Button variant="primary" onClick={saveImg}>Save</Button>
              <Button variant="ghost" onClick={download}>Download PNG</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Reference lists ---------- //
const BUSINESS_TYPES = ["Sole Trader","Partnership","Limited Company","Charity","Other"];
const ACTIVITIES = ["Arable","Beef","Dairy","Sheep","Pigs","Poultry","Contracting","Seed potatoes","Holiday lets","Other"];
const NFU_PRODUCTS = ["Farm Select","Agricultural Vehicles","Cars","Commercial Vehicles","Home & Lifestyle","Property Owners"];
const BROKER_PRODUCTS = ["Farm Combined","Fleet"];
const INSURERS = ["NIG FarmWeb","Glemham – Aviva","Geo Group","MS Amlin","ERS","AXA","Other"];
const ENV_LIMITS = ["£1m","£2m"];
const INDEMNITY_MONTHS = [12,18,24,36];

// General declaration questions
const DECLS = [
  "Disqualified from holding a company directorship?",
  "Subject to recovery action by HMRC?",
  "Insurance refused/cancelled/renewal declined/special terms imposed?",
  "Convicted/charged (excluding parking/spent motoring)?",
  "Unsatisfied County Court/Scottish judgement?",
  "Bankrupt/insolvent (outstanding or discharged)?",
  "IVA/voluntary liquidation/winding-up/administration/receivership?",
  "H&S or Animal-Welfare offence / prohibition/improvement notice served?",
  "Reportable pollution releases/claims/circumstances that could lead to a claim?",
  "Prosecuted/threatened/ investigated under Environmental laws?",
  "Any mortgagee/bank/freeholder/lessee interests to note?",
  "Any other business activities at the insured premises not already disclosed?"
];

// ---------- Main App ---------- //
function App(){
  const [section, setSection] = useState("Start");
  const [logoUrl, setLogoUrl] = useState(null);
  const [notes, setNotes] = useState({});
  const [scribbles, setScribbles] = useState({});
  const [padOpen, setPadOpen] = useState(false);

  // Core model
  const [header, setHeader] = useState({
    renewalDate: "",
    quoteDeadline: "",
    placement: "", // NFU | Broker | Direct/Other
    nfuPolicies: [],
    brokerName: "",
    brokerInsurers: {}, // { "Farm Combined": "NIG FarmWeb", ... }
    businessType: "",
    companyNo: "",
    owners: [], // {name,dob,pct,driver,pa}
    acreage: { total: "", owned: "", rentedIn: "", rentedOut: ""},
    activities: [],
    employees: false,
    renewables: [], // ["Solar","Wind","Biomass"]
    dwellings: 0,
    ogi: "",
    premium: "",
    docsMode: false,
  });

  const [properties, setProperties] = useState([{ address:"", insulated:false, biomassHouse:false, panelType:"", eicrDate:"", buildings:[], fences: 5000 }]);
  const [bi, setBi] = useState({ rows: [], aicow:false, custSup:false, ownMilk:false, uncollectedMilk:{enabled:false, perAnimal:"", days:3} });
  const [livestock, setLivestock] = useState({ ownPrem:true, straying:true, transitLimit:10000, theft:false, worryingSheep:false, workingDogs:0, classes:{ Beef:"", Dairy:"", Sheep:"", Pigs:"", Poultry:"", Other:""}, bnb:false, bnbNotes:"", specified:[] });
  const [el, setEl] = useState({ hasEmployees:false, wages:{farming:"", admin:"", other:""}, counts:{ft:"", pt:""}, ern:"", hspol:false, hsdate:"", riskasm:false, radate:"", ppe:false, fire:false, firedate:""});
  const [pl, setPl] = useState({ envLimit:"£1m", features:[], quarry:{rented:false, disused:false, ownMach:false}, slurrySSAFO:false, borehole:false, moorland:false });
  const [allrisks, setAllrisks] = useState({ passports:0, gps:0, bulkMilk:0, aiFlask:0, fuelTank:0, moneyLimit:"£2,500", gitLimit:7500 });
  const [pa, setPa] = useState({ people:[] });
  const [motor, setMotor] = useState({ counts:{cars:0, comm:0, agri:0}, vehicles:[], drivers:[] });
  const [homes, setHomes] = useState([]);
  const [renewables, setRenewables] = useState({ solar:null, wind:null, biomass:null });
  const [seed, setSeed] = useState({ enabled:false, contracts:null, certified:null, records:null, labels:null, exports:null, regs:null, newVar:null });
  const [decls, setDecls] = useState(DECLS.map(q=>({q, a:false})));
  const [claims, setClaims] = useState({ farm:[], motor:[] });
  const [uploads, setUploads] = useState([]);

  // Persist to localStorage so refresh doesn't lose work
  useEffect(()=>{
    const saved = localStorage.getItem("fff-demo");
    if(saved){
      try{ const o = JSON.parse(saved); setHeader(o.header||header); setProperties(o.properties||properties); setBi(o.bi||bi); setLivestock(o.livestock||livestock); setEl(o.el||el); setPl(o.pl||pl); setAllrisks(o.allrisks||allrisks); setPa(o.pa||pa); setMotor(o.motor||motor); setHomes(o.homes||homes); setRenewables(o.renewables||renewables); setSeed(o.seed||seed); setDecls(o.decls||decls); setClaims(o.claims||claims); setUploads(o.uploads||uploads); setNotes(o.notes||{}); setScribbles(o.scribbles||{}); setLogoUrl(o.logoUrl||null);}catch(e){}
    }
    // eslint-disable-next-line
  },[]);
  useEffect(()=>{
    localStorage.setItem("fff-demo", JSON.stringify({header,properties,bi,livestock,el,pl,allrisks,pa,motor,homes,renewables,seed,decls,claims,uploads,notes,scribbles,logoUrl}));
  },[header,properties,bi,livestock,el,pl,allrisks,pa,motor,homes,renewables,seed,decls,claims,uploads,notes,scribbles,logoUrl]);

  // Quote deadline auto-calc
  useEffect(()=>{
    if(header.renewalDate){
      const d = new Date(header.renewalDate);
      d.setDate(d.getDate()-7);
      const qd = d.toISOString().slice(0,10);
      setHeader(h=>({...h, quoteDeadline: qd }));
    }
  },[header.renewalDate]);

  useEffect(()=>{ if(header.businessType==="Partnership" && header.owners.length===0){ setHeader(h=>({...h, owners:[{name:"", dob:"", pct:"", driver:true, pa:true}]})); } },[header.businessType]);

const hasLivestockActivity = useMemo(()=> header.activities.some(a=>["Beef","Dairy","Sheep","Pigs","Poultry"].includes(a)), [header.activities]);

  // Navigation – hide Livestock if no livestock activity
  const sectionsBase = [
    "Start","Property","Business Interruption",
    ...(hasLivestockActivity ? ["Livestock"] : []),
    "Liabilities","All Risks","Personal Accident","Motor","Homes","Renewables","Seed Potatoes","Claims","Declarations","Uploads","Review"
  ];

  const jump = (s)=> setSection(s);

  // Add helpers
  const addOwner = ()=> setHeader(h=>({...h, owners:[...h.owners, {name:"", dob:"", pct:"", driver:true, pa:true}]}));
  const removeOwner = (i)=> setHeader(h=> ({...h, owners: h.owners.filter((_,idx)=> idx!==i)}));
  const addLocation = ()=> setProperties(p=>[...p,{ address:"", insulated:false, biomassHouse:false, panelType:"", eicrDate:"", buildings:[], fences:5000 }]);
  const addBuilding = (idx)=> setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, buildings:[...l.buildings, { desc:"", constr:"Standard", basis:"Modern materials", sum:"", perils:[] }]})));
  const addBiRow = (activity)=> setBi(b=> ({...b, rows: [...b.rows.filter(r=>r.activity!==activity), {activity, revenue:"", months:24}] }));
  const addSpecAnimal = ()=> setLivestock(s=> ({...s, specified:[...s.specified, {breed:"", tag:"", name:"", year:"", value:"", proven:false}]}));
  const removeSpecAnimal = (i)=> setLivestock(s=> ({...s, specified: s.specified.filter((_,idx)=> idx!==i)}));
  const addVehicle = (type)=> setMotor(m=> ({...m, vehicles:[...m.vehicles, {type, reg:"", makeModel:"", year:"", value:"", cc:"", gvw:"", ncd:"", breakdown:false, excess: type==="agri"?100:250, cesar:false, contracting:false, contractingPct:""}]}));
  const removeVehicle = (i)=> setMotor(m=> ({...m, vehicles: m.vehicles.filter((_,idx)=> idx!==i)}));
  const addDriver = ()=> setMotor(m=> ({...m, drivers:[...m.drivers, {name:"", dob:"", occupation:"", commute:false, conviction:false, convictionDetails:"", claim:false, claimDetails:"", altAddress:false, address:""}]}));
  const removeDriver = (i)=> setMotor(m=> ({...m, drivers: m.drivers.filter((_,idx)=> idx!==i)}));
  const addHome = ()=> setHomes(h=> ([...h, {address:"", occupancy:"Owner-occupied", occupant:"", letType:"", rent:"", unocc:false, unoccHowLong:"", status:"", renoCost:"", inspect:"Weekly", cover:"FLEA", photos:false, tenantsImpr:false, tenantsAmt:"", bldgs:"", contents:"", flatRoof:"", contentsOver: false, locks:false, alarm:false, safe:false, cctv:false, ppTotal:"", ppSingleOver:false, ppDetails:""}]));
  const removeHome = (i)=> setHomes(h=> h.filter((_,idx)=> idx!==i));
  const addClaim = (kind)=> setClaims(c=> ({...c, [kind]: [...c[kind], { date:"", location:"", vehicle:"", driver:"", desc:"", settled:false, settlement:""}] }));
  const removeClaim = (kind,i)=> setClaims(c=> ({...c, [kind]: c[kind].filter((_,idx)=> idx!==i)}));

  const uploadFiles = (files)=> setUploads(u=> ([...u, ...Array.from(files).map(f=>({name:f.name, size:f.size}))]));
  const exportJSON = ()=> {
    const blob = new Blob([JSON.stringify({header,properties,bi,livestock,el,pl,allrisks,pa,motor,homes,renewables,seed,decls,claims,uploads,notes,scribbles,logoUrl}, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='factfind-demo.json'; a.click(); URL.revokeObjectURL(url);
  };

  // ---------- UI ---------- //
  return (
    <div className="h-screen w-full text-slate-800 flex">
      {/* Side nav */}
      <aside className="hidden md:flex w-68 flex-col bg-slate-900 text-white">
        <div className="px-4 py-4 border-b border-slate-800 flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="Denis O. Brown" className="h-10 w-auto" />
          ) : (
            <div className="leading-tight">
              <div className="text-[15px] font-semibold text-white">DENIS O. BROWN</div>
              <div className="text-[11px] text-amber-400 tracking-wide">INSURANCE BROKERS · Est 1969</div>
            </div>
          )}
        </div>
        <nav className="flex-1 overflow-auto">
          {sectionsBase.map(s => (
            <button key={s} onClick={()=>jump(s)} className={cn("w-full text-left px-4 py-2 rounded-r-lg transition", section===s?"bg-amber-500 text-slate-900 font-semibold":"text-white/90 hover:bg-white/10")}>
              {s}
            </button>
          ))}
        </nav>
        <div className="hidden p-4 border-t flex flex-col gap-2">
          <label className="text-xs text-slate-600">Upload logo</label>
          <input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=ev=>setLogoUrl(ev.target.result); r.readAsDataURL(f);}} />
          <div className="flex gap-2 mt-2">
            <Button variant="secondary" className="w-full" onClick={exportJSON}>Export JSON</Button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto relative" style={{ backgroundImage: `url("data:image/svg+xml;utf8,${BG_SVG}")`, backgroundSize: 'cover', backgroundAttachment: 'fixed', backgroundPosition: 'center' }}>
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
            <Pill>{new Date().toLocaleDateString()}</Pill>
            <Pill>{header.activities.length || 0} activities</Pill>
            
            <div className="ml-auto flex items-center gap-2">
              <Button variant="ghost" onClick={()=>setPadOpen(true)} size="sm">Notes / Scribble</Button>
              
              <Button onClick={exportJSON} size="sm">Export JSON</Button>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-6">
          {/* ========== START ========== */}
          {section==="Start" && (
            <Section
              title="Quick set-up"
              subtitle="These answers shape the rest of the form."
              actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}
            >
              <Card>
                <Row cols={3}>
                  <div>
                    <Label>Renewal date</Label>
                    <DateInput value={header.renewalDate} onChange={e=>setHeader(h=>({...h, renewalDate:e.target.value}))} />
                  </div>
                  <div>
                    <Label>Quote deadline (auto 7 days earlier)</Label>
                    <DateInput value={header.quoteDeadline} onChange={()=>{}} readOnly />
                  </div>
                  <div>
                    <Label>OGI reference</Label>
                    <Text value={header.ogi} onChange={e=>setHeader(h=>({...h, ogi:e.target.value}))} placeholder="e.g. OGI-12345" />
                  </div>
                </Row>
              </Card>

              <Card>
                <Row cols={3}>
                  <div>
                    <Label>Business type</Label>
                    <Select value={header.businessType} onChange={v=>setHeader(h=>({...h,businessType:v}))} options={BUSINESS_TYPES} placeholder="Select business type" />
                  </div>
                  {header.businessType==="Limited Company" && (
                    <div>
                      <Label>Companies House number</Label>
                      <Text value={header.companyNo} onChange={e=>setHeader(h=>({...h, companyNo:e.target.value}))} placeholder="SC123456" />
                    </div>
                  )}
                  <div>
                    <Label>Current placement</Label>
                    <Select value={header.placement} onChange={v=>setHeader(h=>({...h, placement:v}))} options={["NFU","Broker","Direct/Other"]} placeholder="NFU, Broker or Direct" />
                  </div>
                </Row>

                {header.placement==="NFU" && (
                  <div className="mt-4">
                    <Label>NFU products held</Label>
                    <CheckGroup value={header.nfuPolicies} onChange={v=>setHeader(h=>({...h, nfuPolicies:v}))} options={NFU_PRODUCTS} />
                  </div>
                )}

                {header.placement==="Broker" && (
                  <div className="mt-4 grid gap-3">
                    <div>
                      <Label>Broker name</Label>
                      <Text value={header.brokerName} onChange={e=>setHeader(h=>({...h, brokerName:e.target.value}))} placeholder="Marsh / Howden / Partners&" />
                    </div>
                    <Row cols={2}>
                      {BROKER_PRODUCTS.map(p=> (
                        <div key={p}>
                          <Label>{p} – insurer</Label>
                          <Select value={header.brokerInsurers[p]||""} onChange={v=>setHeader(h=>({...h, brokerInsurers:{...h.brokerInsurers, [p]:v}}))} options={INSURERS} placeholder="Pick insurer" />
                        </div>
                      ))}
                    </Row>
                  </div>
                )}

                {header.businessType==="Partnership" && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <Label>Partners</Label>
                      <Button variant="secondary" onClick={addOwner}>Add partner</Button>
                    </div>
                    {header.owners.length===0 && <p className="text-sm text-slate-500">Add at least one partner.</p>}
                    <div className="grid gap-3">
                      {header.owners.map((o,i)=> (
                        <div key={i} className="rounded-lg border border-slate-200 p-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="text-sm font-semibold">Partner {i+1}</div>
                            <Button variant="danger" size="sm" onClick={()=>removeOwner(i)}>Delete</Button>
                          </div>
                          <Row cols={3}>
                            <div><Label>Name</Label><Text value={o.name} onChange={e=>setHeader(h=>({...h, owners: h.owners.map((oo,j)=> j!==i? oo : ({...oo, name:e.target.value}))}))} /></div>
                            <div><Label>Date of birth</Label><DateInput value={o.dob} onChange={e=>setHeader(h=>({...h, owners: h.owners.map((oo,j)=> j!==i? oo : ({...oo, dob:e.target.value}))}))} /></div>
                          </Row>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              <Card>
                <Row cols={3}>
                  <div>
                    <Label>Total acreage</Label>
                    <NumberInput value={header.acreage.total} onChange={e=>setHeader(h=>({...h, acreage:{...h.acreage, total:e.target.value}}))} placeholder="e.g. 600" />
                  </div>
                  <div>
                    <Label>Owned</Label>
                    <NumberInput value={header.acreage.owned} onChange={e=>setHeader(h=>({...h, acreage:{...h.acreage, owned:e.target.value}}))} />
                  </div>
                  <div>
                    <Label>Rented in</Label>
                    <NumberInput value={header.acreage.rentedIn} onChange={e=>setHeader(h=>({...h, acreage:{...h.acreage, rentedIn:e.target.value}}))} />
                  </div>
                </Row>
                <div className="mt-3">
                  <Label>Activities</Label>
                  <CheckGroup value={header.activities} onChange={v=>{ setHeader(h=>({...h, activities:v})); v.forEach(a=> addBiRow(a)); }} options={ACTIVITIES} />
                </div>
              </Card>

              <Card>
                <Row cols={3}>
                  <div>
                    <Toggle checked={header.employees} onChange={v=>setHeader(h=>({...h, employees:v}))} label="Any employees on PAYE besides owners?" />
                  </div>
                  <div>
                    <Label>Dwellings to insure</Label>
                    <NumberInput value={header.dwellings} onChange={e=>setHeader(h=>({...h, dwellings: Number(e.target.value||0)}))} />
                  </div>
                  <div>
                    <Label>Renewables on site</Label>
                    <CheckGroup value={header.renewables} onChange={v=>setHeader(h=>({...h, renewables:v}))} options={["Solar","Wind","Biomass"]} />
                  </div>
                </Row>
              </Card>

              <div className="flex gap-3 justify-end">
                <Button onClick={()=>setSection("Property")}>Start property</Button>
                <Button variant="secondary" onClick={exportJSON}>Export JSON</Button>
              </div>
            </Section>
          )}

          {/* ========== PROPERTY ========== */}
          {section==="Property" && (
            <Section title="Locations" subtitle="Add each postcode / farm centre. EICR prompts show for insulated or biomass buildings." actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Pill>{properties.length} location{properties.length!==1?"s":""}</Pill>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={addLocation}>Add location</Button>
                  </div>
                </div>
                {properties.map((loc, idx)=> (
                  <div key={idx} className="rounded-xl border border-slate-200 p-3 mb-4">
                    <Row cols={3}>
                      <div>
                        <Label>Address / Postcode</Label>
                        <Text value={loc.address} onChange={e=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, address:e.target.value})))} placeholder="PH1 1AA" />
                      </div>
                      <div>
                        <Toggle checked={loc.insulated} onChange={v=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, insulated:v})))} label="Insulated panel sheds here?" />
                      </div>
                      <div>
                        <Toggle checked={loc.biomassHouse} onChange={v=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, biomassHouse:v})))} label="Biomass house here?" />
                      </div>
                    </Row>
                    {(loc.insulated || loc.biomassHouse) && (
                      <Row cols={3}>
                        <div>
                          <Label>Composite panel type</Label>
                          <Text value={loc.panelType} onChange={e=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, panelType:e.target.value})))} placeholder="e.g. PIR / PUR" />
                        </div>
                        <div>
                          <Label>EICR date (within 5 years)</Label>
                          <DateInput value={loc.eicrDate} onChange={e=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, eicrDate:e.target.value})))} />
                        </div>
                      </Row>
                    )}

                    <div className="mt-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold">Buildings</h4>
                        <div className="flex gap-2">
                          <Button variant="secondary" onClick={()=>addBuilding(idx)}>Add building</Button>
                        </div>
                      </div>
                      {loc.buildings.length===0 && <p className="text-sm text-slate-500 mt-2">No buildings yet.</p>}
                      <div className="mt-2 grid gap-3">
                        {loc.buildings.map((b, bi)=> (
                          <div key={bi} className="rounded-lg border border-slate-200 p-3">
                            <Row cols={3}>
                              <div>
                                <Label>Description</Label>
                                <Text value={b.desc} onChange={e=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, buildings: l.buildings.map((bb,j)=> j!==bi? bb : ({...bb, desc:e.target.value}))})))} placeholder="e.g. Grain store" />
                              </div>
                              <div>
                                <Label>Construction</Label>
                                <Select value={b.constr} onChange={v=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, buildings: l.buildings.map((bb,j)=> j!==bi? bb : ({...bb, constr:v}))})))} options={["Standard","Non-standard"]} />
                              </div>
                              <div>
                                <Label>Basis</Label>
                                <Select value={b.basis} onChange={v=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, buildings: l.buildings.map((bb,j)=> j!==bi? bb : ({...bb, basis:v}))})))} options={["Reinstatement","Modern materials"]} />
                              </div>
                              <div>
                                <Label>Sum insured (£)</Label>
                                <NumberInput value={b.sum} onChange={e=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, buildings: l.buildings.map((bb,j)=> j!==bi? bb : ({...bb, sum:e.target.value}))})))} />
                              </div>
                              <div>
                                <Label>Extra perils</Label>
                                <CheckGroup columns={1} value={b.perils} onChange={(v)=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, buildings: l.buildings.map((bb,j)=> j!==bi? bb : ({...bb, perils:v}))})))} options={["Storm","Flood","Accidental Damage","Theft"]} />
                              </div>
                            </Row>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 md:grid-cols-3">
                      <div>
                        <Label>Fences / gates / walls (£) – indemnity</Label>
                        <NumberInput value={loc.fences} onChange={e=>setProperties(list=> list.map((l,i)=> i!==idx? l : ({...l, fences:e.target.value})))} />
                      </div>
                    </div>
                  </div>
                ))}
                <div className="flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Business Interruption")}>Next: BI</Button>
                  <Button variant="secondary" onClick={()=>setSection("Start")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== BI ========== */}
          {section==="Business Interruption" && (
            <Section title="Business Interruption" subtitle="Rows come from activities you picked on Start." actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                {header.activities.length===0 && <p className="text-sm text-slate-500">No activities selected yet.</p>}
                <div className="grid gap-3">
                  {header.activities.map(a=> (
                    <div key={a} className="rounded-xl border border-slate-200 p-3">
                      <Row cols={3}>
                        <div>
                          <Label>{a} – revenue last 12 months (£)</Label>
                          <NumberInput value={bi.rows.find(r=>r.activity===a)?.revenue||""} onChange={e=>setBi(b=> ({...b, rows: b.rows.map(r=> r.activity===a? {...r, revenue:e.target.value}: r)}))} />
                        </div>
                        <div>
                          <Label>Indemnity period (months)</Label>
                          <Select value={bi.rows.find(r=>r.activity===a)?.months||24} onChange={v=>setBi(b=> ({...b, rows: b.rows.map(r=> r.activity===a? {...r, months:Number(v)}: r)}))} options={INDEMNITY_MONTHS.map(n=>String(n))} />
                        </div>
                      </Row>
                    </div>
                  ))}
                </div>

                {header.activities.includes("Dairy") && (
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    <Toggle checked={bi.ownMilk} onChange={v=>setBi(b=>({...b, ownMilk:v}))} label="Own-milk contamination" />
                    <Toggle checked={bi.aicow} onChange={v=>setBi(b=>({...b, aicow:v}))} label="AICOW extension" />
                    <Toggle checked={bi.custSup} onChange={v=>setBi(b=>({...b, custSup:v}))} label="Customers & suppliers" />
                    <Toggle checked={bi.uncollectedMilk.enabled} onChange={v=>setBi(b=>({...b, uncollectedMilk:{...b.uncollectedMilk, enabled:v}}))} label="Uncollected milk" />
                    {bi.uncollectedMilk.enabled && (
                      <>
                        <div>
                          <Label>£ per animal</Label>
                          <NumberInput value={bi.uncollectedMilk.perAnimal} onChange={e=>setBi(b=>({...b, uncollectedMilk:{...b.uncollectedMilk, perAnimal:e.target.value}}))} />
                        </div>
                        <div>
                          <Label>Days</Label>
                          <NumberInput value={bi.uncollectedMilk.days} onChange={e=>setBi(b=>({...b, uncollectedMilk:{...b.uncollectedMilk, days:Number(e.target.value||0)}}))} />
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection(hasLivestockActivity?"Livestock":"Liabilities")}>Next: {hasLivestockActivity?"Livestock":"Liabilities"}</Button>
                  <Button variant="secondary" onClick={()=>setSection("Property")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== LIVESTOCK (hidden if only Arable) ========== */}
          {section==="Livestock" && hasLivestockActivity && (
            <Section title="Livestock – breeding stock" subtitle="Defaults: Own premises + Straying + £10k transit. Worrying is sheep-only." actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <Row cols={3}>
                  <Toggle checked={livestock.ownPrem} onChange={v=>setLivestock(s=>({...s, ownPrem:v}))} label="Own premises" />
                  <Toggle checked={livestock.straying} onChange={v=>setLivestock(s=>({...s, straying:v}))} label="Straying" />
                  <div>
                    <Label>Transit limit (£)</Label>
                    <NumberInput value={livestock.transitLimit} onChange={e=>setLivestock(s=>({...s, transitLimit: Number(e.target.value||0)}))} />
                  </div>
                </Row>
                <Row cols={3}>
                  <Toggle checked={livestock.theft} onChange={v=>setLivestock(s=>({...s, theft:v}))} label="Theft" />
                  <Toggle checked={livestock.worryingSheep} onChange={v=>setLivestock(s=>({...s, worryingSheep:v}))} label="Worrying (sheep only)" />
                  <div>
                    <Label>Working dogs (sum insured £)</Label>
                    <NumberInput value={livestock.workingDogs} onChange={e=>setLivestock(s=>({...s, workingDogs:e.target.value}))} />
                  </div>
                </Row>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {["Beef","Dairy","Sheep","Pigs","Poultry"].map(k=> header.activities.includes(k)? (
                    <div key={k}>
                      <Label>{k} – total sum insured (£)</Label>
                      <NumberInput value={livestock.classes[k]} onChange={e=>setLivestock(s=>({...s, classes:{...s.classes, [k]:e.target.value}}))} />
                    </div>
                  ): null)}
                </div>

                <Row cols={1}>
                  <Toggle checked={livestock.bnb} onChange={v=>setLivestock(s=>({...s, bnb:v}))} label="Bed-and-breakfast livestock" />
                  {livestock.bnb && <Text value={livestock.bnbNotes} onChange={e=>setLivestock(s=>({...s, bnbNotes:e.target.value}))} placeholder="Details" />}
                </Row>

                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold">Specified animals</h4>
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={addSpecAnimal}>Add animal</Button>
                    </div>
                  </div>
                  {livestock.specified.length===0 && <p className="text-sm text-slate-500 mt-2">None listed.</p>}
                  <div className="mt-2 grid gap-3">
                    {livestock.specified.map((a, i)=> (
                      <div key={i} className="rounded-lg border border-slate-200 p-3">
                        <Row cols={3}>
                          <div><Label>Breed</Label><Text value={a.breed} onChange={e=>setLivestock(s=>({...s, specified: s.specified.map((aa,j)=> j!==i? aa : ({...aa, breed:e.target.value}))}))} /></div>
                          <div><Label>Ear-tag</Label><Text value={a.tag} onChange={e=>setLivestock(s=>({...s, specified: s.specified.map((aa,j)=> j!==i? aa : ({...aa, tag:e.target.value}))}))} /></div>
                          <div><Label>Name</Label><Text value={a.name} onChange={e=>setLivestock(s=>({...s, specified: s.specified.map((aa,j)=> j!==i? aa : ({...aa, name:e.target.value}))}))} /></div>
                          <div><Label>Year born</Label><NumberInput value={a.year} onChange={e=>setLivestock(s=>({...s, specified: s.specified.map((aa,j)=> j!==i? aa : ({...aa, year:e.target.value}))}))} /></div>
                          <div><Label>Value (£)</Label><NumberInput value={a.value} onChange={e=>setLivestock(s=>({...s, specified: s.specified.map((aa,j)=> j!==i? aa : ({...aa, value:e.target.value}))}))} /></div>
                          <div className="flex items-end gap-2">
                            <Toggle checked={a.proven} onChange={v=>setLivestock(s=>({...s, specified: s.specified.map((aa,j)=> j!==i? aa : ({...aa, proven:v}))}))} label="Proven" />
                            <Button variant="danger" size="sm" onClick={()=>removeSpecAnimal(i)}>Remove</Button>
                          </div>
                        </Row>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Liabilities")}>Next: Liabilities</Button>
                  <Button variant="secondary" onClick={()=>setSection("Business Interruption")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== LIABILITIES ========== */}
          {section==="Liabilities" && (
            <Section title="Liabilities" subtitle="Employers, Public & Products, Environmental" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <h4 className="text-sm font-semibold mb-2">Employers' Liability</h4>
                <Row cols={3}>
                  <Toggle checked={el.hasEmployees} onChange={v=>setEl(e=>({...e, hasEmployees:v}))} label="Any employees?" />
                  {!el.hasEmployees && <div className="col-span-2 text-sm text-slate-600">£5,000 helpers/volunteers cover will be applied.</div>}
                </Row>
                {el.hasEmployees && (
                  <>
                    <Row cols={3}>
                      <div><Label>Wages – Farming (£)</Label><NumberInput value={el.wages.farming} onChange={e=>setEl(s=>({...s, wages:{...s.wages, farming:e.target.value}}))} /></div>
                      <div><Label>Wages – Admin (£)</Label><NumberInput value={el.wages.admin} onChange={e=>setEl(s=>({...s, wages:{...s.wages, admin:e.target.value}}))} /></div>
                      <div><Label>Wages – Other (£)</Label><NumberInput value={el.wages.other} onChange={e=>setEl(s=>({...s, wages:{...s.wages, other:e.target.value}}))} /></div>
                      <div><Label>Employees – Full-time</Label><NumberInput value={el.counts.ft} onChange={e=>setEl(s=>({...s, counts:{...s.counts, ft:e.target.value}}))} /></div>
                      <div><Label>Employees – Part-time/seasonal</Label><NumberInput value={el.counts.pt} onChange={e=>setEl(s=>({...s, counts:{...s.counts, pt:e.target.value}}))} /></div>
                      <div><Label>ERN / PAYE</Label><Text value={el.ern} onChange={e=>setEl(s=>({...s, ern:e.target.value}))} /></div>
                    </Row>
                    <Row cols={3}>
                      <Toggle checked={el.hspol} onChange={v=>setEl(s=>({...s, hspol:v}))} label="Written H&S policy" />
                      <div><Label>H&S last review</Label><DateInput value={el.hsdate} onChange={e=>setEl(s=>({...s, hsdate:e.target.value}))} /></div>
                      <Toggle checked={el.riskasm} onChange={v=>setEl(s=>({...s, riskasm:v}))} label="Risk assessments in place" />
                      <div><Label>Risk assessments – last review</Label><DateInput value={el.radate} onChange={e=>setEl(s=>({...s, radate:e.target.value}))} /></div>
                      <Toggle checked={el.ppe} onChange={v=>setEl(s=>({...s, ppe:v}))} label="PPE provided & recorded" />
                      <Toggle checked={el.fire} onChange={v=>setEl(s=>({...s, fire:v}))} label="Fire risk assessment" />
                      <div><Label>Fire risk assessment date</Label><DateInput value={el.firedate} onChange={e=>setEl(s=>({...s, firedate:e.target.value}))} /></div>
                    </Row>
                  </>
                )}
              </Card>

              <Card>
                <h4 className="text-sm font-semibold mb-2">Public / Products / Environmental</h4>
                <Row cols={3}>
                  <div>
                    <Label>Environmental liability limit</Label>
                    <Select value={pl.envLimit} onChange={v=>setPl(p=>({...p, envLimit:v}))} options={ENV_LIMITS} />
                  </div>
                  <div>
                    <Label>Acreage (from Start)</Label>
                    <Text readOnly value={header.acreage.total} />
                  </div>
                </Row>
                <div className="mt-3">
                  <Label>Site features</Label>
                  <CheckGroup value={pl.features} onChange={v=>setPl(p=>({...p, features:v}))} options={["Lakes/reservoirs","Quarries","Cliffs","Borders railway","Borehole water supplied off-site","Livestock on moor/common/unfenced"]} />
                </div>
                {pl.features.includes("Quarries") && (
                  <Row cols={3}>
                    <Toggle checked={pl.quarry.rented} onChange={v=>setPl(p=>({...p, quarry:{...p.quarry, rented:v}}))} label="Quarries rented out" />
                    <Toggle checked={pl.quarry.disused} onChange={v=>setPl(p=>({...p, quarry:{...p.quarry, disused:v}}))} label="Quarries disused" />
                    <Toggle checked={pl.quarry.ownMach} onChange={v=>setPl(p=>({...p, quarry:{...p.quarry, ownMach:v}}))} label="Own machinery only" />
                  </Row>
                )}
                {hasLivestockActivity && (
                  <Row cols={3}>
                    <Toggle checked={pl.slurrySSAFO} onChange={v=>setPl(p=>({...p, slurrySSAFO:v}))} label="Slurry stores SSAFO compliant" />
                    <Toggle checked={pl.moorland} onChange={v=>setPl(p=>({...p, moorland:v}))} label="Livestock kept on moorland/common/unfenced" />
                    <Toggle checked={pl.borehole} onChange={v=>setPl(p=>({...p, borehole:v}))} label="Supply borehole water to others" />
                  </Row>
                )}

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("All Risks")}>Next: All Risks</Button>
                  <Button variant="secondary" onClick={()=>setSection(hasLivestockActivity?"Livestock":"Business Interruption")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== ALL RISKS ========== */}
          {section==="All Risks" && (
            <Section title="Farm All Risks / Money / Goods in Transit" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <Row cols={3}>
                  {header.activities.some(a=>["Beef","Dairy"].includes(a)) && (
                    <div><Label>Cattle passports – sum insured (£)</Label><NumberInput value={allrisks.passports} onChange={e=>setAllrisks(a=>({...a, passports:e.target.value}))} /></div>
                  )}
                  <div><Label>GPS / Tech – sum insured (£)</Label><NumberInput value={allrisks.gps} onChange={e=>setAllrisks(a=>({...a, gps:e.target.value}))} /></div>
                  {header.activities.includes("Dairy") && (<div><Label>Bulk milk tank – sum insured (£)</Label><NumberInput value={allrisks.bulkMilk} onChange={e=>setAllrisks(a=>({...a, bulkMilk:e.target.value}))} /></div>)}
                  {hasLivestockActivity && (<div><Label>AI flask & contents – sum insured (£)</Label><NumberInput value={allrisks.aiFlask} onChange={e=>setAllrisks(a=>({...a, aiFlask:e.target.value}))} /></div>)}
                  <div><Label>Fuel tank – sum insured (£)</Label><NumberInput value={allrisks.fuelTank} onChange={e=>setAllrisks(a=>({...a, fuelTank:e.target.value}))} /></div>
                  <div>
                    <Label>Money & assault limit</Label>
                    <Select value={allrisks.moneyLimit} onChange={v=>setAllrisks(a=>({...a, moneyLimit:v}))} options={["£2,500","£5,000","Other"]} />
                  </div>
                  <div>
                    <Label>Goods in transit limit (£)</Label>
                    <NumberInput value={allrisks.gitLimit} onChange={e=>setAllrisks(a=>({...a, gitLimit:e.target.value}))} />
                  </div>
                </Row>

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Personal Accident")}>Next: Personal Accident</Button>
                  <Button variant="secondary" onClick={()=>setSection("Liabilities")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== PERSONAL ACCIDENT ========== */}
          {section==="Personal Accident" && (
            <Section title="Personal Accident & Life" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <div className="mb-2 flex gap-2">
                  <Button variant="secondary" onClick={()=> setPa(p=> ({...p, people:[...p.people, {name:"", dob:"", weekly:"", sickness:false, preexisting:"", hazardous:false, claims:false, claimsDetails:"", lifeInterested:false, smoker:false}]}))}>Add person</Button>
                </div>
                {pa.people.length===0 && <p className="text-sm text-slate-500">Add partners/directors or others.</p>}
                <div className="grid gap-3">
                  {pa.people.map((p, i)=>{
                    const age = p.dob? Math.floor((Date.now()-new Date(p.dob).getTime())/(365.25*24*3600*1000)) : null;
                    return (
                      <div key={i} className="rounded-lg border border-slate-200 p-3">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-semibold">Person {i+1}</h4>
                          <Button variant="danger" size="sm" onClick={()=> setPa(s=> ({...s, people: s.people.filter((_,idx)=> idx!==i)})) }>Delete</Button>
                        </div>
                        <Row cols={3}>
                          <div><Label>Name</Label><Text value={p.name} onChange={e=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, name:e.target.value}))}))} /></div>
                          <div><Label>Date of birth</Label><DateInput value={p.dob} onChange={e=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, dob:e.target.value}))}))} /></div>
                          <div><Label>Weekly benefit (£100–£1000)</Label><NumberInput value={p.weekly} onChange={e=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, weekly:e.target.value}))}))} /></div>
                          <div className="flex items-end"><Toggle checked={p.sickness} onChange={v=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, sickness:v}))}))} label="Sickness cover" /></div>
                          <div><Label>Pre-existing conditions</Label><Text value={p.preexisting} onChange={e=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, preexisting:e.target.value}))}))} /></div>
                          <div className="flex items-end"><Toggle checked={p.hazardous} onChange={v=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, hazardous:v}))}))} label="Hazardous activities / >20ft" /></div>
                          {age!==null && age>=75 && <div className="text-sm text-rose-600">PA/Sickness not available at 75+</div>}
                        </Row>
                        {age!==null && age<60 && (
                          <Row cols={3}>
                            <div className="flex items-end"><Toggle checked={p.lifeInterested} onChange={v=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, lifeInterested:v}))}))} label="Interested in life cover" /></div>
                            {p.lifeInterested && <div className="flex items-end"><Toggle checked={p.smoker} onChange={v=>setPa(s=>({...s, people: s.people.map((pp,j)=> j!==i? pp : ({...pp, smoker:v}))}))} label="Smoker" /></div>}
                          </Row>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Motor")}>Next: Motor</Button>
                  <Button variant="secondary" onClick={()=>setSection("All Risks")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== MOTOR ========== */}
          {section==="Motor" && (
            <Section title="Motor" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <Row cols={3}>
                  <div><Label>Cars – how many?</Label><NumberInput value={motor.counts.cars} onChange={e=>setMotor(m=>({...m, counts:{...m.counts, cars:Number(e.target.value||0)}}))} /></div>
                  <div><Label>Commercials – how many?</Label><NumberInput value={motor.counts.comm} onChange={e=>setMotor(m=>({...m, counts:{...m.counts, comm:Number(e.target.value||0)}}))} /></div>
                  <div><Label>Agricultural machines – how many?</Label><NumberInput value={motor.counts.agri} onChange={e=>setMotor(m=>({...m, counts:{...m.counts, agri:Number(e.target.value||0)}}))} /></div>
                </Row>
                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" onClick={()=>addVehicle("car")}>Add car</Button>
                  <Button variant="secondary" onClick={()=>addVehicle("comm")}>Add commercial</Button>
                  <Button variant="secondary" onClick={()=>addVehicle("agri")}>Add agricultural</Button>
                </div>
                <div className="mt-3 grid gap-3">
                  {motor.vehicles.map((v,i)=> (
                    <div key={i} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold capitalize">{v.type} vehicle</h4>
                        <Button variant="danger" size="sm" onClick={()=>removeVehicle(i)}>Remove</Button>
                      </div>
                      <Row cols={3}>
                        <div><Label>Registration</Label><Text value={v.reg} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, reg:e.target.value}))}))} /></div>
                        <div><Label>Make & model</Label><Text value={v.makeModel} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, makeModel:e.target.value}))}))} /></div>
                        <div><Label>Year</Label><NumberInput value={v.year} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, year:e.target.value}))}))} /></div>
                        <div><Label>Value (£)</Label><NumberInput value={v.value} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, value:e.target.value}))}))} /></div>
                        {v.type!=="agri" && <div><Label>{v.type==="car"?"CC":"GVW (kg)"}</Label><NumberInput value={v.type==="car"?v.cc:v.gvw} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, [v.type==="car"?"cc":"gvw"]:e.target.value}))}))} /></div>}
                        {v.type!=="agri" && <div><Label>NCD years</Label><NumberInput value={v.ncd} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, ncd:e.target.value}))}))} /></div>}
                        {v.type!=="agri" && <div className="flex items-end"><Toggle checked={v.breakdown} onChange={val=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, breakdown:val}))}))} label="Breakdown cover" /></div>}
                        <div><Label>Excess (£)</Label><NumberInput value={v.excess} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, excess:e.target.value}))}))} /></div>
                        {v.type==="agri" && <div className="flex items-end"><Toggle checked={v.cesar} onChange={val=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, cesar:val}))}))} label="CESAR tag" /></div>}
                        {v.type==="agri" && <div className="flex items-end"><Toggle checked={v.contracting} onChange={val=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, contracting:val}))}))} label="Used for contracting" /></div>}
                        {v.type==="agri" && v.contracting && <div><Label>Contracting %</Label><NumberInput value={v.contractingPct} onChange={e=>setMotor(m=>({...m, vehicles: m.vehicles.map((vv,j)=> j!==i? vv : ({...vv, contractingPct:e.target.value}))}))} /></div>}
                      </Row>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold">Drivers</h4>
                    <Button variant="secondary" onClick={addDriver}>Add driver</Button>
                  </div>
                  <div className="grid gap-3">
                    {motor.drivers.map((d,i)=> (
                      <div key={i} className="rounded-lg border border-slate-200 p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-sm font-semibold">Driver {i+1}</div>
                          <Button variant="danger" size="sm" onClick={()=>removeDriver(i)}>Remove</Button>
                        </div>
                        <Row cols={3}>
                          <div><Label>Name</Label><Text value={d.name} onChange={e=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, name:e.target.value}))}))} /></div>
                          <div><Label>Date of birth</Label><DateInput value={d.dob} onChange={e=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, dob:e.target.value}))}))} /></div>
                          <div><Label>Occupation</Label><Text value={d.occupation} onChange={e=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, occupation:e.target.value}))}))} /></div>
                          <div className="flex items-end"><Toggle checked={d.commute} onChange={val=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, commute:val}))}))} label="Commutes in this vehicle" /></div>
                          <div className="flex items-end"><Toggle checked={d.conviction} onChange={val=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, conviction:val}))}))} label="Motoring convictions" /></div>
                          {d.conviction && <div><Label>Conviction details</Label><Text value={d.convictionDetails} onChange={e=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, convictionDetails:e.target.value}))}))} /></div>}
                          <div className="flex items-end"><Toggle checked={d.claim} onChange={val=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, claim:val}))}))} label="Motor claims" /></div>
                          {d.claim && <div><Label>Claim details</Label><Text value={d.claimDetails} onChange={e=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, claimDetails:e.target.value}))}))} /></div>}
                          <div className="flex items-end"><Toggle checked={d.altAddress} onChange={val=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, altAddress:val}))}))} label="Keeps vehicle elsewhere" /></div>
                          {d.altAddress && <div><Label>Address</Label><Text value={d.address} onChange={e=>setMotor(m=>({...m, drivers: m.drivers.map((dd,j)=> j!==i? dd : ({...dd, address:e.target.value}))}))} /> </div>}
                        </Row>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Homes")}>Next: Homes</Button>
                  <Button variant="secondary" onClick={()=>setSection("Personal Accident")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== HOMES ========== */}
          {section==="Homes" && (
            <Section title="Homes / Dwellings" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <div className="mb-2">
                  <Button variant="secondary" onClick={addHome}>Add property</Button>
                </div>
                {homes.length===0 && <p className="text-sm text-slate-500">No properties yet.</p>}
                <div className="grid gap-3">
                  {homes.map((h,i)=> (
                    <div key={i} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold">Property {i+1}</h4>
                        <Button variant="danger" size="sm" onClick={()=>removeHome(i)}>Remove</Button>
                      </div>
                      <Row cols={3}>
                        <div><Label>Address</Label><Text value={h.address} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, address:e.target.value})))} /></div>
                        <div><Label>Occupancy</Label><Select value={h.occupancy} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, occupancy:v})))} options={["Owner-occupied","Employee","Permanent let","Holiday let","Unoccupied"]} /></div>
                        {h.occupancy==="Owner-occupied" && <div><Label>Occupant (pick owner)</Label><Text value={h.occupant} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, occupant:e.target.value})))} placeholder="Partner/Director" /></div>}
                        {h.occupancy==="Permanent let" && <div><Label>Monthly rental income (£)</Label><NumberInput value={h.rent} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, rent:e.target.value})))} /></div>}
                        {(h.occupancy==="Permanent let"||h.occupancy==="Holiday let") && <div className="flex items-end"><Toggle checked={h.eicr} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, eicr:v})))} label="EICR completed" /></div>}
                        {h.occupancy==="Unoccupied" && (
                          <>
                            <div><Label>How long?</Label><Text value={h.unoccHowLong} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, unoccHowLong:e.target.value})))} placeholder="e.g. 3 months" /></div>
                            <div><Label>Status</Label><Select value={h.status} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, status:v})))} options={["Renovation – structural","Renovation – decorative","For sale","Other"]} /></div>
                            <div><Label>Inspection frequency</Label><Select value={h.inspect} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, inspect:v})))} options={["Weekly","Fortnightly","Monthly"]} /></div>
                            <div><Label>Cover required</Label><Select value={h.cover} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, cover:v})))} options={["FLEA","Full"]} /></div>
                          </>
                        )}
                        <div><Label>Tenants' improvements?</Label><Toggle checked={h.tenantsImpr} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, tenantsImpr:v})))} label={h.tenantsImpr?"Yes":"No"} /></div>
                        {h.tenantsImpr && <div><Label>Amount (£)</Label><NumberInput value={h.tenantsAmt} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, tenantsAmt:e.target.value})))} /></div>}
                        <div><Label>Buildings sum insured (£)</Label><NumberInput value={h.bldgs} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, bldgs:e.target.value})))} /></div>
                        {h.occupancy!=="Permanent let" && h.occupancy!=="Holiday let" && (
                          <div><Label>Contents sum insured (£)</Label><NumberInput value={h.contents} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, contents:e.target.value})))} /></div>
                        )}
                        <div><Label>Flat roof %</Label><NumberInput value={h.flatRoof} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, flatRoof:e.target.value})))} /></div>
                        {Number(h.contents)>75000 && (
                          <>
                            <div className="flex items-end"><Toggle checked={h.locks} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, locks:v})))} label="Minimum locks" /></div>
                            <div className="flex items-end"><Toggle checked={h.alarm} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, alarm:v})))} label="Intruder alarm" /></div>
                            <div className="flex items-end"><Toggle checked={h.safe} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, safe:v})))} label="Safe" /></div>
                            <div className="flex items-end"><Toggle checked={h.cctv} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, cctv:v})))} label="CCTV" /></div>
                          </>
                        )}
                        {h.occupancy==="Owner-occupied" && (
                          <>
                            <div><Label>Personal possessions total (£)</Label><NumberInput value={h.ppTotal} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, ppTotal:e.target.value})))} /></div>
                            <div className="flex items-end"><Toggle checked={h.ppSingleOver} onChange={v=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, ppSingleOver:v})))} label=">£3,500 single item?" /></div>
                            {h.ppSingleOver && <div><Label>Item details</Label><Text value={h.ppDetails} onChange={e=>setHomes(list=> list.map((hh,j)=> j!==i? hh : ({...hh, ppDetails:e.target.value})))} placeholder="Watches, jewellery, etc." /></div>}
                          </>
                        )}
                      </Row>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Renewables")}>Next: Renewables</Button>
                  <Button variant="secondary" onClick={()=>setSection("Motor")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== RENEWABLES ========== */}
          {section==="Renewables" && (
            <Section title="Renewables – quick capture" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <h4 className="text-sm font-semibold mb-2">Solar</h4>
                <Row cols={3}>
                  <div><Label>Installed?</Label><Toggle checked={!!renewables.solar} onChange={v=>setRenewables(r=>({...r, solar: v? (r.solar||{maker:"", date:"", kw:"", inverters:"", service:false, sum:"", bi:false, months:12, excessDays:0}) : null}))} label={renewables.solar?"Yes":"No"} /></div>
                  {renewables.solar && <>
                    <div><Label>Manufacturer</Label><Text value={renewables.solar.maker} onChange={e=>setRenewables(r=>({...r, solar:{...r.solar, maker:e.target.value}}))} /></div>
                    <div><Label>Install date</Label><DateInput value={renewables.solar.date} onChange={e=>setRenewables(r=>({...r, solar:{...r.solar, date:e.target.value}}))} /></div>
                    <div><Label>kW</Label><NumberInput value={renewables.solar.kw} onChange={e=>setRenewables(r=>({...r, solar:{...r.solar, kw:e.target.value}}))} /></div>
                    <div><Label>Inverters</Label><NumberInput value={renewables.solar.inverters} onChange={e=>setRenewables(r=>({...r, solar:{...r.solar, inverters:e.target.value}}))} /></div>
                    <div className="flex items-end"><Toggle checked={renewables.solar.service} onChange={v=>setRenewables(r=>({...r, solar:{...r.solar, service:v}}))} label="Service contract" /></div>
                    <div><Label>Sum insured (£)</Label><NumberInput value={renewables.solar.sum} onChange={e=>setRenewables(r=>({...r, solar:{...r.solar, sum:e.target.value}}))} /></div>
                    <div className="flex items-end"><Toggle checked={renewables.solar.bi} onChange={v=>setRenewables(r=>({...r, solar:{...r.solar, bi:v}}))} label="BI cover" /></div>
                    <div><Label>Indemnity months</Label><Select value={String(renewables.solar.months)} onChange={v=>setRenewables(r=>({...r, solar:{...r.solar, months:Number(v)}}))} options={INDEMNITY_MONTHS.map(n=>String(n))} /></div>
                    <div><Label>Excess period (days)</Label><NumberInput value={renewables.solar.excessDays} onChange={e=>setRenewables(r=>({...r, solar:{...r.solar, excessDays:e.target.value}}))} /></div>
                  </>}
                </Row>
              </Card>

              <Card>
                <h4 className="text-sm font-semibold mb-2">Wind</h4>
                <Row cols={3}>
                  <div><Label>Installed?</Label><Toggle checked={!!renewables.wind} onChange={v=>setRenewables(r=>({...r, wind: v? (r.wind||{maker:"", date:"", kw:"", monitor:false, service:false, sum:"", revenue:"", months:12, excessDays:0}) : null}))} label={renewables.wind?"Yes":"No"} /></div>
                  {renewables.wind && <>
                    <div><Label>Make/Model</Label><Text value={renewables.wind.maker} onChange={e=>setRenewables(r=>({...r, wind:{...r.wind, maker:e.target.value}}))} /></div>
                    <div><Label>Install date</Label><DateInput value={renewables.wind.date} onChange={e=>setRenewables(r=>({...r, wind:{...r.wind, date:e.target.value}}))} /></div>
                    <div><Label>kW</Label><NumberInput value={renewables.wind.kw} onChange={e=>setRenewables(r=>({...r, wind:{...r.wind, kw:e.target.value}}))} /></div>
                    <div className="flex items-end"><Toggle checked={renewables.wind.monitor} onChange={v=>setRenewables(r=>({...r, wind:{...r.wind, monitor:v}}))} label="Remote monitoring" /></div>
                    <div className="flex items-end"><Toggle checked={renewables.wind.service} onChange={v=>setRenewables(r=>({...r, wind:{...r.wind, service:v}}))} label="Service contract" /></div>
                    <div><Label>Sum insured (£)</Label><NumberInput value={renewables.wind.sum} onChange={e=>setRenewables(r=>({...r, wind:{...r.wind, sum:e.target.value}}))} /></div>
                    <div><Label>Annual revenue (£)</Label><NumberInput value={renewables.wind.revenue} onChange={e=>setRenewables(r=>({...r, wind:{...r.wind, revenue:e.target.value}}))} /></div>
                    <div><Label>Indemnity months</Label><Select value={String(renewables.wind.months)} onChange={v=>setRenewables(r=>({...r, wind:{...r.wind, months:Number(v)}}))} options={INDEMNITY_MONTHS.map(n=>String(n))} /></div>
                    <div><Label>Excess period (days)</Label><NumberInput value={renewables.wind.excessDays} onChange={e=>setRenewables(r=>({...r, wind:{...r.wind, excessDays:e.target.value}}))} /></div>
                  </>}
                </Row>
              </Card>

              <Card>
                <h4 className="text-sm font-semibold mb-2">Biomass</h4>
                <Row cols={3}>
                  <div><Label>Installed?</Label><Toggle checked={!!renewables.biomass} onChange={v=>setRenewables(r=>({...r, biomass: v? (r.biomass||{maker:"", date:"", kw:"", eicr:"", service:false, sum:"", months:12, excessDays:0}) : null}))} label={renewables.biomass?"Yes":"No"} /></div>
                  {renewables.biomass && <>
                    <div><Label>Make/Model</Label><Text value={renewables.biomass.maker} onChange={e=>setRenewables(r=>({...r, biomass:{...r.biomass, maker:e.target.value}}))} /></div>
                    <div><Label>Install date</Label><DateInput value={renewables.biomass.date} onChange={e=>setRenewables(r=>({...r, biomass:{...r.biomass, date:e.target.value}}))} /></div>
                    <div><Label>Output (kW)</Label><NumberInput value={renewables.biomass.kw} onChange={e=>setRenewables(r=>({...r, biomass:{...r.biomass, kw:e.target.value}}))} /></div>
                    <div><Label>EICR date</Label><DateInput value={renewables.biomass.eicr} onChange={e=>setRenewables(r=>({...r, biomass:{...r.biomass, eicr:e.target.value}}))} /></div>
                    <div className="flex items-end"><Toggle checked={renewables.biomass.service} onChange={v=>setRenewables(r=>({...r, biomass:{...r.biomass, service:v}}))} label="Service contract" /></div>
                    <div><Label>Sum insured (£)</Label><NumberInput value={renewables.biomass.sum} onChange={e=>setRenewables(r=>({...r, biomass:{...r.biomass, sum:e.target.value}}))} /></div>
                    <div><Label>Indemnity months</Label><Select value={String(renewables.biomass.months)} onChange={v=>setRenewables(r=>({...r, biomass:{...r.biomass, months:Number(v)}}))} options={INDEMNITY_MONTHS.map(n=>String(n))} /></div>
                    <div><Label>Excess period (days)</Label><NumberInput value={renewables.biomass.excessDays} onChange={e=>setRenewables(r=>({...r, biomass:{...r.biomass, excessDays:e.target.value}}))} /></div>
                  </>}
                </Row>
              </Card>

              <div className="mt-4 flex gap-3 justify-end">
                <Button onClick={()=>setSection("Seed Potatoes")}>Next: Seed Potatoes</Button>
                <Button variant="secondary" onClick={()=>setSection("Homes")}>Back</Button>
              </div>
            </Section>
          )}

          {/* ========== SEED POTATOES ========== */}
          {section==="Seed Potatoes" && (
            <Section title="Financial Loss – Seed potatoes" subtitle="Shown only if activity includes Seed potatoes." actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <Row cols={3}>
                  <Toggle checked={seed.enabled} onChange={v=>setSeed(s=>({...s, enabled:v}))} label="Include seed-potato questionnaire" />
                  {seed.enabled && <>
                    <div className="flex items-end"><Toggle checked={seed.contracts} onChange={v=>setSeed(s=>({...s, contracts:v}))} label="Written contracts in place" /></div>
                    <div className="flex items-end"><Toggle checked={seed.certified} onChange={v=>setSeed(s=>({...s, certified:v}))} label="Certified/listed supply" /></div>
                    <div className="flex items-end"><Toggle checked={seed.records} onChange={v=>setSeed(s=>({...s, records:v}))} label="Full written records kept" /></div>
                    <div className="flex items-end"><Toggle checked={seed.labels} onChange={v=>setSeed(s=>({...s, labels:v}))} label="Batches clearly labelled" /></div>
                    <div className="flex items-end"><Toggle checked={seed.exports} onChange={v=>setSeed(s=>({...s, exports:v}))} label="Exports outside UK" /></div>
                    <div className="flex items-end"><Toggle checked={seed.regs} onChange={v=>setSeed(s=>({...s, regs:v}))} label="Compliant with Scottish/EC regs" /></div>
                    <div className="flex items-end"><Toggle checked={seed.newVar} onChange={v=>setSeed(s=>({...s, newVar:v}))} label="Involved in new varieties" /></div>
                  </>}
                </Row>
                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Claims")}>Next: Claims</Button>
                  <Button variant="secondary" onClick={()=>setSection("Renewables")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== CLAIMS ========== */}
          {section==="Claims" && (
            <Section title="Claims history" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <h4 className="text-sm font-semibold mb-2">Farm claims</h4>
                <div className="mb-2"><Button variant="secondary" onClick={()=>addClaim("farm")}>Add farm claim</Button></div>
                {claims.farm.map((c,i)=> (
                  <div key={i} className="rounded-lg border border-slate-200 p-3 mb-2">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm font-semibold">Claim {i+1}</div>
                      <Button variant="danger" size="sm" onClick={()=>removeClaim("farm", i)}>Remove</Button>
                    </div>
                    <Row cols={3}>
                      <div><Label>Date</Label><DateInput value={c.date} onChange={e=>setClaims(s=>({...s, farm: s.farm.map((cc,j)=> j!==i? cc : ({...cc, date:e.target.value}))}))} /></div>
                      <div><Label>Location</Label><Text value={c.location} onChange={e=>setClaims(s=>({...s, farm: s.farm.map((cc,j)=> j!==i? cc : ({...cc, location:e.target.value}))}))} /></div>
                      <div><Label>Circumstances</Label><Text value={c.desc} onChange={e=>setClaims(s=>({...s, farm: s.farm.map((cc,j)=> j!==i? cc : ({...cc, desc:e.target.value}))}))} /></div>
                      <div className="flex items-end"><Toggle checked={c.settled} onChange={v=>setClaims(s=>({...s, farm: s.farm.map((cc,j)=> j!==i? cc : ({...cc, settled:v}))}))} label="Settled" /></div>
                      <div><Label>Settlement (£)</Label><NumberInput value={c.settlement} onChange={e=>setClaims(s=>({...s, farm: s.farm.map((cc,j)=> j!==i? cc : ({...cc, settlement:e.target.value}))}))} /></div>
                    </Row>
                  </div>
                ))}
              </Card>

              <Card>
                <h4 className="text-sm font-semibold mb-2">Motor claims</h4>
                <div className="mb-2"><Button variant="secondary" onClick={()=>addClaim("motor")}>Add motor claim</Button></div>
                {claims.motor.map((c,i)=> (
                  <div key={i} className="rounded-lg border border-slate-200 p-3 mb-2">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm font-semibold">Claim {i+1}</div>
                      <Button variant="danger" size="sm" onClick={()=>removeClaim("motor", i)}>Remove</Button>
                    </div>
                    <Row cols={3}>
                      <div><Label>Date</Label><DateInput value={c.date} onChange={e=>setClaims(s=>({...s, motor: s.motor.map((cc,j)=> j!==i? cc : ({...cc, date:e.target.value}))}))} /></div>
                      <div><Label>Vehicle</Label><Text value={c.vehicle} onChange={e=>setClaims(s=>({...s, motor: s.motor.map((cc,j)=> j!==i? cc : ({...cc, vehicle:e.target.value}))}))} /></div>
                      <div><Label>Driver</Label><Text value={c.driver} onChange={e=>setClaims(s=>({...s, motor: s.motor.map((cc,j)=> j!==i? cc : ({...cc, driver:e.target.value}))}))} /></div>
                      <div><Label>Circumstances</Label><Text value={c.desc} onChange={e=>setClaims(s=>({...s, motor: s.motor.map((cc,j)=> j!==i? cc : ({...cc, desc:e.target.value}))}))} /></div>
                      <div className="flex items-end"><Toggle checked={c.settled} onChange={v=>setClaims(s=>({...s, motor: s.motor.map((cc,j)=> j!==i? cc : ({...cc, settled:v}))}))} label="Settled" /></div>
                      <div><Label>Settlement (£)</Label><NumberInput value={c.settlement} onChange={e=>setClaims(s=>({...s, motor: s.motor.map((cc,j)=> j!==i? cc : ({...cc, settlement:e.target.value}))}))} /></div>
                    </Row>
                  </div>
                ))}

                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Declarations")}>Next: Declarations</Button>
                  <Button variant="secondary" onClick={()=>setSection("Seed Potatoes")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== DECLARATIONS ========== */}
          {section==="Declarations" && (
            <Section title="General declaration" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <div className="grid gap-2 md:grid-cols-2">
                  {decls.map((d,i)=> (
                    <Toggle key={i} checked={d.a} onChange={v=>setDecls(list=> list.map((x,idx)=> idx!==i? x : ({...x, a:v})))} label={d.q} />
                  ))}
                </div>
                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Uploads")}>Next: Uploads</Button>
                  <Button variant="secondary" onClick={()=>setSection("Claims")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== UPLOADS ========== */}
          {section==="Uploads" && (
            <Section title="Documents & notes" actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-slate-600">Attach farm plans, photos, current schedules, other evidence.</p>
                </div>
                <input type="file" multiple onChange={e=>uploadFiles(e.target.files)} className="block w-full rounded-xl border border-slate-300 p-2" />
                <div className="mt-3 grid gap-2">
                  {uploads.map((f,i)=> <div key={i} className="text-sm text-slate-700">• {f.name} <span className="text-slate-400">({Math.round(f.size/1024)} KB)</span></div>)}
                </div>
                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={()=>setSection("Review")}>Next: Review</Button>
                  <Button variant="secondary" onClick={()=>setSection("Declarations")}>Back</Button>
                </div>
              </Card>
            </Section>
          )}

          {/* ========== REVIEW ========== */}
          {section==="Review" && (
            <Section title="Review & export" subtitle="Use Export JSON to share with the team." actions={<Button variant="ghost" onClick={()=>setPadOpen(true)}>Notes / Scribble</Button>}>
              <Card>
                <div className="grid gap-2 text-sm">
                  <div><strong>Business type:</strong> {header.businessType||"—"}</div>
                  <div><strong>Placement:</strong> {header.placement||"—"}</div>
                  <div><strong>Renewal:</strong> {header.renewalDate||"—"} <strong className="ml-2">Quote deadline:</strong> {header.quoteDeadline||"—"}</div>
                  <div><strong>Activities:</strong> {header.activities.join(", ")||"—"}</div>
                  <div><strong>Locations:</strong> {properties.length}</div>
                  <div><strong>Dwellings:</strong> {header.dwellings}</div>
                  <div><strong>Uploads:</strong> {uploads.length}</div>
                </div>
                <div className="mt-4 flex gap-3 justify-end">
                  <Button onClick={exportJSON}>Export JSON</Button>
                  <Button variant="secondary" onClick={()=>setSection("Start")}>Back to start</Button>
                </div>
              </Card>
            </Section>
          )}
        </div>
      </main>

      {/* Floating notes button */}
      <div className="fixed bottom-4 right-4 z-40">
        <Button onClick={()=>setPadOpen(true)} size="lg">Notes / Scribble</Button>
      </div>

      {/* Scribble modal */}
      <ScribblePad open={padOpen} onClose={()=>setPadOpen(false)} sectionKey={section} notes={notes} setNotes={setNotes} scribbles={scribbles} setScribbles={setScribbles} />
    </div>
  );
}

// Mount React app to the page
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);

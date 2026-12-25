"use strict";
const $=id=>document.getElementById(id);
const choices={
  all:"Building footprints",from_2010:"2010 model imagery",no_model:"No matching 3D model",notes:"With source notes",
  profiles:"Assessor profiles",permits:"Permit records",events:"Dated site history",
  later_date:"Later construction year",partial_match:"Under 85% on the main lot",multiple_parcels:"Overlaps several lots",
  peak_gap_5ft:"Height gap of 5 ft or more",no_parcel:"No parcel match",no_wall:"Wall material unknown",
  spatial_only:"Shape-only model match",unnumbered:"No numbered address",demo:"In the amendment viewer",unreviewed:"Missing source notes"
};
const size=20;
let page=0, rows=[], selected=[], digest='';
function make(tag,text,cls){
  const n=document.createElement(tag);n.textContent=text;
  if(cls)n.className=cls;return n;
}
function matches(r,key){
  if(key==="all")return true;
  if(key==="notes")return !!r.sources.length;
  if(key==="unreviewed")return !r.sources.length;
  if(key==="profiles")return r.notes.some(e=>e.roll);
  if(key==="permits")return r.notes.some(e=>e.kind.startsWith("Permit"));
  if(key==="events")return r.notes.some(e=>e.event_date);
  if(key==="demo")return !!r.demo;
  return r.flags.includes(key);
}
function url(r){return "https://burhanazeem.github.io/open-cambridge/baseline.html#lot="+encodeURIComponent(r.parcel)+"&row="+r.row+"&dates=1";}
// Opening an issue draft is a separate, explicit action from local research.
function correction(r){
  const form = new URL("https://github.com/burhanazeem/open-cambridge/issues/new");
  form.searchParams.set("title", "[Evidence] Footprint " + r.row + " · " + r.building);
  form.searchParams.set("body", [
    "Footprint row " + r.row + " · City ID " + r.building + " · primary parcel " + (r.parcel || "unknown"),
    "Building dates CSV SHA-256 " + digest,
    "https://burhanazeem.github.io/open-cambridge/verify/?q=%23" + r.row,
    "",
    "**What should change?**",
    "",
    "**Dated public source and page or feature**",
    "",
    "**Uncertainty**",
    "",
    "<!-- This report will be public. Omit owner names, contact information and private records. -->"
  ].join("\n"));
  return form.href;
}
// Searching GitHub is a separate, explicit action. Opening a card never queries GitHub.
function related(r){
  const search=new URL("https://github.com/burhanazeem/open-cambridge/issues");
  // Handwritten reports may say "row 14586" or "Footprint 14508" and omit the digest.
  // Keep the snapshot on the card so readers can check which edition a result refers to.
  search.searchParams.set("q",'is:issue ("row '+r.row+'" OR "Footprint '+r.row+'")');
  return search.href;
}
function brief(r){
  $("title").textContent=(r.address||"Footprint")+" · row "+r.row;
  $("text").value=[
    "Prepare one private, public-source building review for Open Cambridge, Massachusetts. Do not post, contact anyone, pay, or modify the repository.",
    "Open https://github.com/burhanazeem/open-cambridge/blob/main/verify/README.md. Check the snapshot of data/building-dates.csv (SHA-256 "+digest+"). Confirm source row "+r.row+", building ID "+r.building+", address label "+(r.address||"unknown")+", primary lot "+(r.map_lot||"unknown")+", parcel "+(r.parcel||"unknown")+". Stop and flag any changed identity.",
    r.parcel?"Inspect "+url(r):"Check the mapped fringe and parcel coverage before assigning any address.",
    "Existing 3D source date: "+(r.model_date||"no match")+". Review flags: "+(r.flags.join(", ")||"none")+". Check all positive overlaps in data/building-parcel-overlaps.csv and inspect any prior observations.",
    "Research one important gap in this exact structure's location, massing, roof, exterior or date. Prioritize a dated City record, institutional project record or as-built drawing. Keep permits, proposals, construction and occupancy distinct. Do not infer actual dimensions from an illustration. Do not include personal details.",
    "Return a local JSON draft with row, building, parcel, address, event_date, kind, description, qualification, publisher, source and checked date. Include the exact page or section. If there is no reliable match, give the uncertainty and next check instead of a claim."
  ].join("\n\n");
  $("copy").textContent="Copy prompt";$("prompt").showModal();
}
function link(title,href){
  const a=make("a",title);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a;
}
function paint(){
  const filter=$("filter").value,q=$("q").value.trim().toLowerCase(),needle=q.replace(/\s+/g," ");
  selected=rows.filter(r=>matches(r,filter)&&(q.startsWith("#")?String(r.row)===q.slice(1):r.terms.includes(needle)));
  const offset=page*size;
  $("count").textContent=selected.length?(offset+1)+"–"+Math.min(offset+size,selected.length)+" of "+selected.length.toLocaleString("en-US")+" footprints":"No matching buildings. Try a street name or clear the filter.";
  $("prev").disabled=!page;$("next").disabled=offset+size>=selected.length;
  for(const b of $("totals").children)b.setAttribute("aria-pressed",b.dataset.key===filter);
  $("results").replaceChildren();
  for(const r of selected.slice(offset,offset+size)){
    const card=make("section",""),info=make("div",""),facts=make("div",""),go=make("div","","go");
    info.append(make("h2",r.address||"Unlabeled footprint"),make("small","#"+r.row+" · ID "+r.building+" · "+(r.map_lot?"Lot "+r.map_lot:"No primary lot")),make("small","Snapshot · Building dates CSV SHA-256 "+digest));
    const flags=r.flags.filter(k=>choices[k]&&k!=="from_2010"&&k!=="no_model"&&k!=="no_wall");
    facts.append(make("div",r.model_date?"Model date · "+r.model_date:"No matching 3D model"),make("small","Wall record · "+(r.wall||"unknown")));
    if(flags.length)facts.append(make("div",flags.map(k=>choices[k]).join(" · "),"flags"));
    for(const note of r.notes){
      const block=make("div","","evidence");
      const label=note.roll?"Assessor · "+note.roll+" roll":note.kind+" · "+note.event_date;
      block.append(make("b",label),make("div",note.description),make("small",note.qualification));
      facts.append(block);
    }
    if(r.parcel){
      go.append(link("Map ↗",url(r)));
      go.append(link("Street view ↗","../walk.html#"+encodeURIComponent(r.parcel)+"~row-"+r.row));
    }
    if(r.demo)go.append(link("Zoning amendments ↗",r.demo));
    for(const [name,source,checked] of r.sources){
      const a=link((name==="Assessment"?"Assessor card":"Source")+" ↗",source);a.title=name+" · checked "+checked;go.append(a);
    }
    const find=link("Find related issues ↗",related(r));find.title="Search open and closed issues for footprint row "+r.row+" in this snapshot";
    const task=make("button","Research help");task.onclick=()=>brief(r);go.append(find,task,link("Suggest a correction ↗",correction(r)));
    card.append(info,facts,go);$("results").append(card);
  }
  const params=new URLSearchParams();if(q)params.set("q",$("q").value.trim());if(filter!=="all")params.set("filter",filter);
  history.replaceState(null,"",location.pathname+(params.size?"?"+params:""));
}
function update(){page=0;paint()}
async function start(){
  const res=await fetch("buildings.json");
  if(!res.ok)throw Error("Review index missing");
  const data=await res.json();digest=data.inputs["data/building-dates.csv"];
  rows=data.rows.map(vals=>{
    const r=Object.fromEntries(data.columns.map((c,i)=>[c,vals[i]]));
    r.notes=data.notes?.[r.row]||[];
    r.terms=[r.address,r.street,r.parcel,r.building,r.map_lot,...r.notes.map(e=>e.description)].join(" ").toLowerCase();return r;
  });
  rows.sort((a,b)=>Number(b.flags.includes("later_date"))-Number(a.flags.includes("later_date"))||
    Number(!a.address)-Number(!b.address)||a.street.localeCompare(b.street)||parseInt(a.address)-parseInt(b.address)||a.row-b.row);
  for(const [k,name] of Object.entries(choices))$("filter").append(new Option(name,k));
  for(const k of ["all","from_2010","no_model","notes"]){
    const button=make("button","");button.dataset.key=k;
    button.append(make("strong",rows.filter(r=>matches(r,k)).length.toLocaleString("en-US")),choices[k]);
    button.onclick=()=>{$("filter").value=k;update()};$("totals").append(button);
  }
  const params=new URLSearchParams(location.search);$("q").value=params.get("q")||"";
  if(Object.hasOwn(choices,params.get("filter")))$("filter").value=params.get("filter");
  $("reset").onclick=()=>{$("q").value="";$("filter").value="all";update()};
  $("prev").onclick=()=>{if(page>0){page--;paint();$("q").scrollIntoView({block:"center"})}};
  $("next").onclick=()=>{if((page+1)*size<selected.length){page++;paint();$("q").scrollIntoView({block:"center"})}};
  $("q").oninput=$("filter").onchange=update;
  $("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("text").value);$("copy").textContent="✓ Copied"}catch{$("text").focus();$("text").select();$("copy").textContent="Selected for copying"}};
  $("close").onclick=()=>$("prompt").close();
  paint();
}
start().catch(e=>{$("count").textContent="Couldn’t open the building index. Try reloading the page.";console.error(e)});

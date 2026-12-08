export function annualRows(countries,year,cats,who){
 const scopes=[...cats.map(label=>({label,key:label,unit:'offences'})),{label:'Intentional homicide',key:'homicide',unit:'victims'},{label:'WHO homicide mortality',key:'who',unit:'deaths'}];
 return scopes.map(s=>{
  const items=countries.map(c=>({c,value:s.key==='who'?who[c.code]?.[year]?.count:s.key==='homicide'?c.years[year]?.count:c.years[year]?.offences?.[s.key]})).filter(r=>r.value!=null).sort((a,b)=>b.value-a.value);
  return {...s,reporters:items.length,total:items.length?items.reduce((a,b)=>a+b.value,0):null,leader:items[0]||null};
 });
}
const n=v=>v==null?'No record':v.toLocaleString('en-US',{maximumFractionDigits:6});
const ascii=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[–—]/g,'-').replace(/·/g,'|').replace(/[‘’]/g,"'").replace(/[^\x20-\x7e]/g,'?');
const esc=s=>ascii(s).replace(/([\\()])/g,'\\$1');
// Small dependency-free PDF writer. All contents are vector text/lines; every page
// uses the same byte-safe ASCII encoding, so xref offsets are exact.
export function makeReportPdf(title,subtitle,write){
 const pages=[];let lines=[],y=0;
 const put=(s,size=10,x=44,color='0.12 0.16 0.20')=>{lines.push(`BT /${size>=15?'F2':'F1'} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${esc(s)}) Tj ET`);y-=size+6};
 const rule=()=>{lines.push(`0.78 0.80 0.82 RG 44 ${y} m 551 ${y} l S`);y-=12};
 const newPage=()=>{if(lines.length){pages.push(lines.join('\n'));lines=[]}y=797;put('JURM  /  CRIME THROUGH TIME',17,44,'0.70 0.15 0.23');put(title,12);wrap(subtitle);rule()};
 const ensure=h=>{if(y<h+48)newPage()};
 const wrap=(s,width=78)=>{let line='';for(const word of ascii(s).split(/\s+/).flatMap(w=>w.length>width?w.match(new RegExp('.{1,'+width+'}','g')):[w])){if(line&&line.length+word.length+1>width){ensure(18);put(line);line=word}else line+=(line?' ':'')+word}if(line){ensure(18);put(line)}};
 newPage();write({put,wrap,rule,ensure,newPage});pages.push(lines.join('\n'));
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
 const ids=[];pages.forEach(p=>{const id=objects.length+1;ids.push(id);objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id+1} 0 R >>`);objects.push(`<< /Length ${p.length} >>\nstream\n${p}\nendstream`)});
 objects[1]=`<< /Type /Pages /Count ${ids.length} /Kids [${ids.map(x=>x+' 0 R').join(' ')}] >>`;
 let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`});const xref=pdf.length;pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;return pdf;
}

export function makeSummaryPdf({year,region,rows,totalCountries,any,full,updates}){
 return makeReportPdf('Annual intelligence report',year+' | '+region,({put,wrap,rule,ensure,newPage})=>{
 put('Annual coverage',16);put(`${any} of ${totalCountries} countries/territories with at least one international offence or mortality count.`);put(`${full} complete six-offence reporters; other observations are partial.`);rule();
 put('Activity summary',16);
 for(const r of rows){ensure(52);put(r.label,12);put(`${n(r.total)} ${r.unit}  |  ${r.reporters}/${totalCountries} reporting countries`);put(r.leader?`Highest reported count: ${r.leader.c.name} - ${n(r.leader.value)}`:'No reported count available',10,56);rule()}
 ensure(100);put('How to interpret',16);wrap('Totals sum available country records for each category, not worldwide crime prevalence. Reporting populations and national definitions vary. Homicide victims and WHO death-certificate mortality are separate from recorded offences and must not be added together. WHO crude rates are calculated from reported deaths and OWID population. Missing records are not zero.');
 if(updates.length){newPage();put('Supplementary national intelligence',16);wrap('National definitions and periods vary. These figures are not merged into the UNODC rankings. Partial-year figures are not annual totals.');for(const u of updates){ensure(90);put(u.country+' | '+u.period,12);for(const r of u.records){ensure(18);wrap(r.label+': '+n(r.value)+' '+r.unit)}wrap('Source: '+u.source);wrap(u.url,76);rule()}}
 ensure(100);put('Sources',16);wrap('UNODC / Our World in Data: homicide-rate-unodc, homicides-unodc. UNODC: economic crime and violent offence statistics (July 2026 snapshot). WHO Mortality Database (2026) via Our World in Data: homicides-whomd, population. National sources are listed alongside the updates.'); });
}
export function downloadFile(contents,name,type){
 const url=URL.createObjectURL(new Blob([contents],{type}));
 const link=document.createElement('a');
 link.href=url;link.download=name;document.body.append(link);
 try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
export function downloadPdf(contents,name){downloadFile(contents,name+'.pdf','application/pdf')}
export function downloadSummary(report){downloadPdf(makeSummaryPdf(report),'JURM-Annual-Summary-'+report.year+'-'+safeName(report.region))}
export const safeName=s=>String(s).replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'');
export function rankingCsv({countries,year,metric,scope,values}){
 const q=s=>'"'+String(s).replaceAll('"','""')+'"';
 return ['country,iso3,year,metric,scope,value,coverage',...countries.map(c=>[q(c.name),c.code,year,metric,q(scope),values[c.code]??'',values[c.code]==null?'missing':'reported'].join(','))].join('\r\n')+'\r\n';
}
export function countryCsv(releases){
 const q=s=>'"'+String(s).replaceAll('"','""')+'"';
 return ['country,year,period,indicator,value,unit,source,url',...releases.flatMap(u=>u.records.map(r=>[u.country,u.year,u.period,r.label,r.value,r.unit,u.source,u.url].map(q).join(',')))].join('\r\n')+'\r\n';
}
export function makeRankingPdf({countries,year,region,metricLabel,scopeLabel,values}){
 const reported=countries.filter(c=>values[c.code]!=null).sort((a,b)=>values[b.code]-values[a.code]);
 const missing=countries.filter(c=>values[c.code]==null).sort((a,b)=>a.name.localeCompare(b.name));
 return makeReportPdf('Country leaderboard',year+' | '+region,({put,wrap,rule,ensure})=>{
  wrap('Indicator: '+scopeLabel+' | '+metricLabel);
  put(reported.length+' of '+countries.length+' reporting countries/territories; '+missing.length+' missing.');
  wrap('Rankings include only available comparable records in the selected region. Recorded crime is not actual crime prevalence. Missing records are not zero.');rule();
  put('Reported countries',16);
  if(!reported.length)put('No comparable records available for this selection.');
  reported.forEach((c,i)=>{ensure(34);wrap((i+1)+'. '+c.name+' ('+c.code+') | '+n(values[c.code]));});
  ensure(55);rule();put('Missing / incomplete records',16);
  missing.forEach(c=>{ensure(20);wrap(c.name+' ('+c.code+') | No record');});
  ensure(70);rule();wrap('Sources: UNODC / Our World in Data; WHO Mortality Database / Our World in Data. See JURM source register for indicator definitions.');
 });
}
export function makeCountryPdf(country,releases){
 return makeReportPdf('National crime archive',country.name+' ('+country.code+') | 2000-2026',({put,wrap,rule,ensure})=>{
  wrap('National records are separate from global rankings. Calendar and fiscal periods and definitions differ; indicators may overlap. Missing years are not zero.');
  rule();
  const byYear=new Map();
  for(const u of releases){if(!byYear.has(u.year))byYear.set(u.year,[]);byYear.get(u.year).push(u)}
  for(let year=2000;year<=2026;year++){
   ensure(68);put(String(year),16);
   if(!byYear.has(year)){put('No verified national record in the archive.');rule();continue}
   for(const u of byYear.get(year)){
    ensure(75);wrap(u.period+' | '+u.source);wrap(u.url);
    for(const r of u.records){ensure(20);wrap(r.label+': '+n(r.value)+' '+r.unit)}
    rule();
   }
  }
 });
}
export function makeAuditPdf(audit){
 return makeReportPdf('Data validation report','International dataset | '+audit.startYear+'-'+audit.endYear,({put,wrap,rule,ensure})=>{
  put('Data quality checks',16);
  for(const [label,value] of [['Country / territory keys',audit.countries],['Indicators',audit.indicators],['Valid observations',audit.observed],['Possible combinations',audit.possible],['Missing combinations',audit.missing],['Duplicate keys',audit.duplicateKeys],['Invalid values',audit.invalidValues],['Latest observed year',audit.latestObservedYear]])put(label+': '+n(value));
  wrap('Python checks unique ISO3/year/indicator/metric keys and finite nonnegative values. True zeros are retained. Missing combinations are excluded from the clean CSV. This verifies structure, not crime-reporting completeness. National records are excluded.');rule();put('Annual reporting coverage',16);
  wrap('Reported country-indicator-measurement combinations (counts and rates counted separately).');
  for(let year=audit.startYear;year<=audit.endYear;year++){
   ensure(42);wrap(year+': '+n(audit.coverage.filter(c=>c.year===year).reduce((a,c)=>a+c.reported,0))+' of '+n(audit.countries*audit.indicators*2)+' possible combinations');
  }
  ensure(64);rule();wrap('The clean CSV contains individual observations for analysis in Python or Power BI. The JSON validation report contains the complete indicator-level coverage audit.');
 });
}

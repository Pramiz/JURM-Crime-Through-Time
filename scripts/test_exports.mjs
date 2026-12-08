import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {annualRows,makeSummaryPdf,makeRankingPdf,makeCountryPdf,makeAuditPdf,rankingCsv,countryCsv,downloadFile,downloadPdf} from '../src/annual.js';
const read=name=>JSON.parse(readFileSync(new URL('../public/data/'+name,import.meta.url)));
const countries=read('countries.json').filter(c=>c.numeric&&c.code!=='ATA'),who=read('who-mortality.json'),national=read('national-updates.json'),audit=read('analytics-audit.json');
const cats=['Theft','Burglary','Robbery','Serious assault','Kidnapping','Sexual violence'];
const temp=mkdtempSync(join(tmpdir(),'jurm-export-test-'));
function check(pdf,label,expected){
 assert.ok(pdf.startsWith('%PDF-1.4\n'));assert.ok(pdf.endsWith('%%EOF\n'));
 const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(xref,xref+4),'xref');
 const file=join(temp,label+'.pdf');writeFileSync(file,pdf,'ascii');
 const info=execFileSync('pdfinfo',[file],{encoding:'utf8'});
 assert.match(info,/Pages:\s+[1-9]/);
 const text=execFileSync('pdftotext',[file,'-'],{encoding:'utf8'});
 for(const value of expected)assert.ok(text.includes(value),label+' missing '+value);
}
try{
 for(let year=2000;year<=2026;year++){
  const rows=annualRows(countries,year,cats,who);
  const any=countries.filter(c=>c.years[year]?.count!=null||Object.values(c.years[year]?.offences||{}).some(v=>v!=null)||who[c.code]?.[year]?.count!=null).length;
  const full=countries.filter(c=>cats.every(k=>c.years[year]?.offences?.[k]!=null)).length;
  check(makeSummaryPdf({year,region:'All regions',rows,totalCountries:countries.length,any,full,updates:national.filter(u=>u.year===year)}),'annual-'+year,['Annual intelligence report',String(year),'Activity summary','Intentional homicide','Missing records are not zero']);
 }
 for(const year of [2018,2024,2026]){
  for(const metric of ['count','rate']){
   const values=Object.fromEntries(countries.map(c=>[c.code,c.years[year]?.[metric]??null]));
   const report={countries,year,region:'All regions',metric,scope:'homicide',values,scopeLabel:'Intentional homicide',metricLabel:metric};
   check(makeRankingPdf(report),'rank-'+year+'-'+metric,['Country leaderboard',String(year),'Missing / incomplete records']);
   const csv=rankingCsv(report);assert.equal(csv.trimEnd().split('\r\n').length,countries.length+1);
   assert.match(csv,/country,iso3,year,metric,scope,value,coverage/);
   if(year===2026)assert.match(csv,/,missing\r\n/);
  }
 }
 for(const code of ['IND','NPL']){
  const c=countries.find(c=>c.code===code),releases=national.filter(u=>u.code===code);
  check(makeCountryPdf(c,releases),code,['National crime archive',c.name,'2000','2026']);
  const csv=countryCsv(releases);assert.equal(csv.trimEnd().split('\r\n').length,releases.reduce((a,u)=>a+u.records.length,0)+1);
 }
 check(makeAuditPdf(audit),'audit',['Data validation report','33,817','Duplicate keys: 0','Invalid values: 0','2026']);
 const actualCsv=readFileSync(new URL('../public/data/analytics-clean.csv',import.meta.url),'utf8');
 assert.equal(actualCsv.trimEnd().split(/\r?\n/).length,audit.observed+1);assert.equal(audit.duplicateKeys,0);assert.equal(audit.invalidValues,0);
 // Exercise real download helper with DOM and timer doubles; verify the generated Blob type and name.
 let link,blob,clicked=false,removed=false,released=false;
 globalThis.document={body:{append(el){assert.equal(el,link)}},createElement(tag){assert.equal(tag,'a');return link={click(){clicked=true},remove(){removed=true}}}};
 const originalCreate=URL.createObjectURL,originalRevoke=URL.revokeObjectURL,originalTimer=globalThis.setTimeout;
 try{URL.createObjectURL=b=>{blob=b;return 'blob:test'};URL.revokeObjectURL=url=>{assert.equal(url,'blob:test');released=true};globalThis.setTimeout=(cb,delay)=>{assert.equal(delay,60000);cb()};
  downloadPdf(makeAuditPdf(audit),'test');assert.equal(link.download,'test.pdf');assert.equal(blob.type,'application/pdf');assert.ok((await blob.text()).startsWith('%PDF'));assert.ok(clicked&&removed&&released);
  downloadFile('a,b\r\n1,2','test.csv','text/csv;charset=utf-8');assert.equal(link.download,'test.csv');assert.equal(await blob.text(),'a,b\r\n1,2');
 }finally{URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke;globalThis.setTimeout=originalTimer;delete globalThis.document}
 console.log('PASS: 36 PDFs parsed and extracted, ranked CSVs, national CSVs, clean CSV/JSON audit, download Blob and filename checks.');
}finally{rmSync(temp,{recursive:true,force:true})}

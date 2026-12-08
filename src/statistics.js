export const validNumber = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export function quantile(sorted, p) {
  if (!sorted.length) return null;
  const ix = (sorted.length - 1) * p, lo = Math.floor(ix), hi = Math.ceil(ix);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (ix - lo);
}
export function describe(items) {
  const values = items.map(d => d.value).filter(validNumber).sort((a,b)=>a-b);
  const n = values.length;
  if (!n) return null;
  const min=values[0], max=values[n-1], q1=quantile(values,.25), median=quantile(values,.5), q3=quantile(values,.75);
  const iqr=q3-q1, lower=values.find(v=>v>=q1-1.5*iqr), upper=values.findLast(v=>v<=q3+1.5*iqr);
  return {n,min,max,q1,median,q3,iqr,lower,upper,outliers:values.filter(v=>v<lower||v>upper),mean:values.reduce((a,b)=>a+b,0)/n};
}
export function histogram(items, count=8) {
  const d=describe(items);
  if(!d) return [];
  const bins=d.min===d.max?1:count;
  const width=(d.max-d.min)/bins;
  const result=Array.from({length:bins},(_,i)=>({lo:d.min+i*width,hi:i===bins-1?d.max:d.min+(i+1)*width,items:[]}));
  for(const item of items) if(validNumber(item.value)) result[width?Math.min(bins-1,Math.floor((item.value-d.min)/width)):0].items.push(item);
  return result;
}
export function pearson(pairs) {
  const n=pairs.length;
  if(n<3) return null;
  const mx=pairs.reduce((s,p)=>s+p.x,0)/n,my=pairs.reduce((s,p)=>s+p.y,0)/n;
  let xx=0,yy=0,xy=0;
  for(const {x,y} of pairs){const dx=x-mx,dy=y-my;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy}
  if(!xx||!yy)return null;
  return Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy)));
}

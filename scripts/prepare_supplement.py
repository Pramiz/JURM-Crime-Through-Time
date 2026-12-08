"""Build separately labelled WHO homicide mortality series from public OWID CSVs.
Usage: python scripts/prepare_supplement.py WHO.csv population.csv
"""
import csv,json,sys
from pathlib import Path
p=Path('public/data')
countries=json.load(open(p/'countries.json'))
bycode={c['code']:c for c in countries if c.get('numeric') and c['code']!='ATA'}
pop={(r[1],r[2]):float(r[3]) for r in list(csv.reader(open(sys.argv[2])))[1:] if r[3] and r[2].isdigit() and 2000<=int(r[2])<=2026}
data={}
for name,code,year,value,*region in list(csv.reader(open(sys.argv[1])))[1:]:
 if code not in bycode or not year.isdigit() or not 2000<=int(year)<=2026 or not value:continue
 count=float(value); size=pop.get((code,year))
 d={'count':count}
 if size and size>0:d['rate']=round(count/size*100000,6)
 data.setdefault(code,{})[year]=d
 if region and region[0] and not bycode[code]['region']:bycode[code]['region']=region[0]
json.dump(data,open(p/'who-mortality.json','w'),separators=(',',':'))
json.dump(countries,open(p/'countries.json','w'),separators=(',',':'))
print('WHO records:',sum(len(x) for x in data.values()),'countries:',len(data),'latest:',max(y for x in data.values() for y in x))
print('WHO country-years with missing UNODC count:',sum('count' not in bycode[c]['years'].get(y,{}) for c,years in data.items() for y in years))

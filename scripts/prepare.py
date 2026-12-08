import csv,json,collections,sys,openpyxl
from pathlib import Path
p=Path('public/data')
countries={}
for file,key in [('rates.csv','rate'),('counts.csv','count')]:
 for row in csv.reader(open(p/file,encoding='utf-8')):
  name,code,year,value,*region=row
  if len(code)!=3 or not year.isdigit() or not value: continue
  c=countries.setdefault(code,{'name':name,'code':code,'region':region[0] if region else '', 'years':{}})
  c['years'].setdefault(year,{})[key]=float(value)
iso=json.load(open('/usr/share/iso-codes/json/iso_3166-1.json'))['3166-1']
for c in iso:
 obj=countries.setdefault(c['alpha_3'],{'name':c['name'],'code':c['alpha_3'],'region':'','years':{}})
 obj['numeric']=c['numeric']
cats=['Theft','Burglary','Robbery','Serious assault','Kidnapping','Sexual violence']
for path in sys.argv[1:]:
 w=openpyxl.load_workbook(path,read_only=True,data_only=True)
 for r in w.active.iter_rows(min_row=4,values_only=True):
  code,name,region,sub,ind,dim,cat,sex,age,year,unit,value,source=r
  if dim!='by type of offence' or cat not in cats or sex!='Total' or age!='Total' or value is None or not isinstance(value,(int,float)) or not isinstance(year,int):continue
  if ind not in ['Offences','Violent offences']:continue
  if unit not in ['Counts','Rate per 100,000 population']: continue
  c=countries.setdefault(code,{'code':code,'name':name,'region':region,'years':{}})
  if not c['region']:c['region']=region
  y=c['years'].setdefault(str(year),{})
  k='offences' if unit=='Counts' else 'offenceRates'
  y.setdefault(k,{})[cat]=value
json.dump(list(countries.values()),open(p/'countries.json','w'),separators=(',',':'))
print(len(countries),'entities',sum(len(c['years']) for c in countries.values()),'country years')
print(collections.Counter(y for c in countries.values() for y,v in c['years'].items() if len(v.get('offences',{}))==len(cats)))

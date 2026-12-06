const OCTProduction=(()=>{
  const FEES=Object.freeze({1:50,2:45,3:35,4:25,5:20});
  const DAY=86400000;
  const iso=d=>d.toISOString().slice(0,10);
  const asDate=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const d=new Date(s+"T12:00:00Z");return Number.isFinite(d.getTime())&&iso(d)===s?d:null;};
  const today=(now=new Date())=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).filter(p=>["year","month","day"].includes(p.type)).reduce((o,p)=>(o[p.type]=p.value,o),{});
  const localDate=(now=new Date())=>{const p=today(now);return p.year+"-"+p.month+"-"+p.day};
  const date=(y,m,d)=>new Date(Date.UTC(y,m-1,d,12));
  const nth=(y,m,weekday,n)=>{const first=date(y,m,1);return date(y,m,1+(weekday-first.getUTCDay()+7)%7+(n-1)*7)};
  const last=(y,m,weekday)=>{const end=date(y,m+1,0);return new Date(end.getTime()-((end.getUTCDay()-weekday+7)%7)*DAY)};
  const holidayCache=new Map();
  function holidays(y){
    if(holidayCache.has(y))return holidayCache.get(y);
    const set=new Set();
    // Holiday dates and observed federal days; include adjacent year's observed New Year.
    for(const yr of [y-1,y,y+1]){
      for(const [m,d] of [[1,1],[6,19],[7,4],[11,11],[12,25]]){
        const x=date(yr,m,d);set.add(iso(x));
        if(x.getUTCDay()===0)set.add(iso(new Date(x.getTime()+DAY)));
        if(x.getUTCDay()===6)set.add(iso(new Date(x.getTime()-DAY)));
      }
      for(const d of [nth(yr,1,1,3),nth(yr,2,1,3),last(yr,5,1),nth(yr,9,1,1),nth(yr,10,1,2),nth(yr,11,4,4)])set.add(iso(d));
    }
    holidayCache.set(y,set);return set;
  }
  function isWork(s){const d=asDate(s);return !!d&&d.getUTCDay()!==0&&!holidays(d.getUTCFullYear()).has(s)}
  function addWork(start,n){const d=asDate(start);if(!d||!Number.isInteger(n)||n<0||n>60)return null;let left=n,at=d;while(left){at=new Date(at.getTime()+DAY);if(isWork(iso(at)))left--;}return iso(at)}
  function rushDays(start,end){for(let i=1;i<=5;i++)if(addWork(start,i)===end)return i;return null}
  function plan(qty,mode,wanted,start=localDate()){
    if(!Number.isInteger(qty)||qty<12)return {error:"QUANTITY"};
    if(qty>100)return {mode:"manual",date:null,days:null,fee:0};
    if(mode==="rush"){const days=rushDays(start,wanted);return days?{mode:"rush",date:wanted,days,fee:FEES[days]}:{error:"INVALID_RUSH_DATE"}}
    if(mode!=="standard")return {error:"INVALID_MODE"};
    return {mode:"standard",date:addWork(start,10),days:10,fee:0};
  }
  return {FEES,localDate,isWork,addWork,rushDays,plan};
})();
export {OCTProduction};


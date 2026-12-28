const names=require('./regions.json');
const COUNTRIES=Object.values(names).sort((a,b)=>a.localeCompare(b));
const aliases={usa:'US',uk:'GB','united states of america':'US',uae:'AE',turkey:'TR','south korea':'KR',russia:'RU',vietnam:'VN','czech republic':'CZ','ivory coast':'CI'};
const codes=new Map(Object.entries(names).map(([code,name])=>[name.toLowerCase(),code]));
function countryCode(name){
 const key=String(name||'').trim().toLowerCase();
 return codes.get(key)||(Object.hasOwn(aliases,key)?aliases[key]:undefined)||(names[key.toUpperCase()]?key.toUpperCase():undefined);
}
function countryName(value){return names[countryCode(value)]||''}
function matchesCountry(value,term){
 const q=term.trim().toLowerCase();
 return !q||value.toLowerCase().includes(q)||countryCode(value)===countryCode(q);
}
module.exports={countryCode,countryName,matchesCountry,COUNTRIES};

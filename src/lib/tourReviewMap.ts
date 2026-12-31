// Independent 2027 review routes. Never join legacy map rows by tour code/day.
import { tourReviewProducts } from './tourProgram2027';
type Product=typeof tourReviewProducts[number];
const HUB:Record<string,string>={Kabul:'KBLC',Kandahar:'KDRC',Jalalabad:'JBDC',Herat:'HERC',Bamyan:'BMYC','Mazar-e-Sharif':'MAZC',Ghazni:'GHZC'};
const AIR:Record<string,string>={KBLC:'KBLA',KDRC:'KDRA',HERC:'HERA',MAZC:'MAZA'};
const FLIGHT:Record<string,number[]>={'winter-circuit':[3,6],'afghanistan-discovery-tour-spring':[3,6],'afghanistan-discovery-tour-fall':[3,7],'buzkashi-expedition':[3,8]};
const ROAD:Record<string,number[]>={'winter-circuit':[7,9],'afghanistan-discovery-tour-spring':[7,11],'summer-circuit':[4,8,9,11],'afghanistan-discovery-tour-fall':[8,11],'bamyan-skiing-tour':[2,5],'central-afghanistan-discovery':[2,5]};
const STOPS:Record<string,Record<number,string[]>>={
 'weekend-in-kabul-spring':{1:['KBL-015','KBL-004'],2:['KBL-012','KBL-008']},'weekend-in-kabul-summer':{1:['KBL-003']},'weekend-in-kabul-autumn':{1:['KBL-014','KBL-019'],2:['KBL-015','KBL-004']},'weekend-in-kabul-winter':{1:['KBL-007'],2:['KBL-002','KBL-001']},
 'winter-circuit':{2:['KBL-002','KBL-001'],4:['KDR-001','KDR-006'],5:['KDR-003'],8:['NGH-001'],10:['KBL-015','KBL-004'],11:['KBL-007']},
 'afghanistan-discovery-tour-spring':{2:['KBL-002','KBL-001'],4:['HER-002','HER-001'],5:['HER-003','HER-004'],8:['BMY-001','BMY-002'],9:['BMY-003'],10:['BMY-004']},
 'summer-circuit':{2:['KBL-015','KBL-004'],3:['PJR-001'],5:['BMY-001','BMY-002'],6:['BMY-004'],7:['BMY-003'],10:['GHZ-001','GHZ-002','GHZ-003']},
 'afghanistan-discovery-tour-fall':{2:['KBL-002','KBL-001'],4:['BAL-001'],5:['BAL-PARSA','BAL-004'],6:['BAL-005','BAL-003'],9:['BMY-001','BMY-002'],10:['BMY-004']},
 'bamyan-skiing-tour':{3:['BMY-005'],4:['BMY-001','BMY-002','BMY-003']},
 'buzkashi-expedition':{2:['KBL-002','KBL-001'],4:['BAL-001'],6:['BAL-PARSA','BAL-004'],7:['BAL-005','BAL-003'],9:['KBL-007']},
 'central-afghanistan-discovery':{3:['BMY-001','BMY-002'],4:['BMY-004'],6:['KBL-015','KBL-004']}};
export function reviewMapDays(p:Product){
 if(!(p.review_id in STOPS))throw Error('No review map mapping: '+p.review_id);
 return p.days_detail.map((d,i,a)=>{
  const h=d.overnight_hub?HUB[d.overnight_hub]:'KBLC';
  const prev=i?HUB[a[i-1].overnight_hub||'Kabul']:'KBLC';
  if(!h||!prev)throw Error('Unknown hub on '+p.review_id+' day '+d.day);
  const air=(FLIGHT[p.review_id]||[]).includes(d.day),road=(ROAD[p.review_id]||[]).includes(d.day);
  if(i&&prev!==h&&!air&&!road)throw Error('Missing transfer mode '+p.review_id+' day '+d.day);
  if(air&&(!AIR[prev]||!AIR[h]))throw Error('Invalid domestic flight '+p.review_id+' day '+d.day);
  const from=air?AIR[prev]:road?prev:undefined,to=air?AIR[h]:road?h:undefined;
  const ids=[...new Set([...(i===0?['KBLA']:[]),prev,...(from?[from]:[]),...(to?[to]:[]),...(STOPS[p.review_id][d.day]||[]),h,...(!d.overnight_hub?['KBLA']:[])])];
  const notes=p.review_id==='weekend-in-kabul-summer'&&d.day===2?' Exact locations of Topdara, Istalif and Chashma-e-Dogh are pending map verification.':p.review_id==='buzkashi-expedition'&&d.day===5?' Match venue not yet confirmed; no venue pin.':'';
  return {day:d.day,title:d.title,summary:d.client_plan+notes,overnight:d.overnight_hub||'No Overnight',ids,from,to,mode:air?'flight_expected':road?'road':'local',schematicOnly:true};
 });
}

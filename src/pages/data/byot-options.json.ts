import { byotCatalog } from '../../lib/byot-catalog';
export async function GET(){
 const {provinces,pickRows}=await byotCatalog();
 const catalog={provinces:Object.fromEntries(provinces.map(p=>[p.location_code,{label:p.name}]))};
 for(const [group,items]of Object.entries(pickRows))catalog[group]=Object.fromEntries(items.map(p=>[p.id,{label:p.label,image:p.image,provinces:p.provinces,category:p.category}]));
 return new Response(JSON.stringify(catalog),{headers:{'Content-Type':'application/json'}});
}

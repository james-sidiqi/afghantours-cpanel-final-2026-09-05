export {};
const root=document.querySelector<HTMLElement>('[data-byot]');
const form=root?.querySelector<HTMLFormElement>('form');
if(root&&form)setup(root,form);
function setup(root:HTMLElement,form:HTMLFormElement){
 const groups=['provinces','attractions','activities','experiences'];
 const highlights=['attractions','activities','experiences'];
 const status=root.querySelector<HTMLElement>('[data-submit-status]')!;
 const choiceStatus=root.querySelector<HTMLElement>('[data-choice-status]')!;
 const submit=form.querySelector<HTMLButtonElement>('button[type=submit]')!;
 const choices=(name:string)=>[...form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)];
 let sending=false;let attempt:{signature:string;key:string}|undefined;
 function plan(){const fd=new FormData(form);return {schema:'byot-plan-v2',days:Number(fd.get('days')),month:String(fd.get('month')||''),preferred_start:String(fd.get('preferred_start')||''),adults:Number(fd.get('adults')),children:Number(fd.get('children')),rooms:fd.get('rooms')?Number(fd.get('rooms')):null,transport:String(fd.get('transport')||''),accommodation:String(fd.get('accommodation')||''),flights:String(fd.get('flights')||'no'),meals:String(fd.get('meals')||'breakfast'),...Object.fromEntries(groups.map(g=>[g,choices(g).map(x=>x.value).sort()]))};}
 function render(){
  const provinces=new Set(choices('provinces').map(x=>x.value));
  for(const name of groups){
   const count=choices(name).length;root.querySelector<HTMLElement>(`[data-count="${name}"]`)!.textContent=count?` · ${count} selected`:'';
   if(name==='provinces')continue;
   for(const row of form.querySelectorAll<HTMLElement>(`[data-pick-group="${name}"] [data-choice-row]`)){
    const input=row.querySelector<HTMLInputElement>('input')!;const codes=(row.dataset.provinces||'').split(' ').filter(Boolean);
    row.hidden=!input.checked&&!!provinces.size&&!!codes.length&&!codes.some(c=>provinces.has(c));
    const button=row.querySelector<HTMLButtonElement>('[data-pick]')!;button.setAttribute('aria-pressed',String(input.checked));button.setAttribute('aria-label',`${input.checked?'Remove':'Add'} ${input.dataset.label}`);button.textContent=input.checked?'Selected ✓':'Add';
   }
   root.querySelector<HTMLElement>(`[data-empty="${name}"]`)!.hidden=!!root.querySelector(`[data-pick-group="${name}"] [data-choice-row]:not([hidden])`);
  }
  const list=root.querySelector<HTMLUListElement>('[data-picked-list]')!;list.replaceChildren();
  for(const name of groups)for(const input of choices(name)){
   const li=document.createElement('li');const button=document.createElement('button');button.type='button';button.textContent=`${input.dataset.label} ×`;button.setAttribute('aria-label',`Remove ${input.dataset.label} from your picks`);button.addEventListener('click',()=>{input.checked=false;render();});li.append(button);list.append(li);
  }
  root.querySelector<HTMLElement>('[data-picks-empty]')!.hidden=!!list.children.length;
 }
 root.hidden=false;render();
 root.addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLButtonElement>('[data-pick]');if(!b)return;const input=b.closest('article')!.querySelector<HTMLInputElement>('input')!;if(!input.checked&&highlights.reduce((n,g)=>n+choices(g).length,0)>=18){choiceStatus.textContent='Choose up to 18 highlights. You can add more in your notes.';return;}input.checked=!input.checked;choiceStatus.textContent='';render();});
 form.addEventListener('input',()=>render());
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(sending)return;
  const p=plan();if(p.adults+p.children>30||(p.rooms!==null&&p.rooms>p.adults+p.children)){status.textContent='Check your group and room counts. For groups above 30, please use Contact Us.';status.focus();return;}
  const raw=new FormData(form);const name=String(raw.get('name')||'');const email=String(raw.get('email')||'');const message=String(raw.get('message')||'');
  const signature=JSON.stringify([p,name,email,message]);if(attempt?.signature!==signature)attempt={signature,key:crypto.randomUUID()};
  const body=new FormData();const fields={flow:'custom',entity_type:'custom',entity_name:'Build My Tour',entity_slug:'build-my-tour',source_url:location.origin+'/custom-requests/',format:'json',website:String(raw.get('website')||''),name,email,message,byot_plan:JSON.stringify(p),submission_key:attempt.key};
  for(const [k,v]of Object.entries(fields))body.set(k,v);
  sending=true;submit.disabled=true;status.textContent='Sending your request…';
  try{const response=await fetch('/tour-inquiry.php',{method:'POST',body,headers:{Accept:'application/json'},signal:AbortSignal.timeout(18000)});const payload=await response.json();if(!response.ok||payload.ok!==true||typeof payload.reference!=='string'||!/^AT-[0-9]{4}-[0-9]+$/.test(payload.reference))throw Error('Receipt unconfirmed');status.textContent=`Request received. Your reference is ${payload.reference}. We’ll follow up with an itinerary and quote.`;form.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement|HTMLTextAreaElement>('input,button,select,textarea').forEach(x=>x.disabled=true);}
  catch{status.textContent='We couldn’t confirm receipt. Your picks are still here. Retry this request or use Contact Us.';sending=false;submit.disabled=false;}
  status.focus();
 });
}

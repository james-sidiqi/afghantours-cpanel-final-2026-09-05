export {};
const root = document.querySelector<HTMLElement>('[data-byot]');
const form = root?.querySelector<HTMLFormElement>('form');
if (root && form) setup(root, form);

function setup(root: HTMLElement, form: HTMLFormElement) {
  const total = root.querySelector<HTMLElement>('[data-estimate]')!;
  const unit = root.querySelector<HTMLElement>('[data-per-person]')!;
  const status = root.querySelector<HTMLElement>('[data-submit-status]')!;
  const choiceStatus = root.querySelector<HTMLElement>('[data-choice-status]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const groups = ['provinces', 'attractions', 'activities'] as const;
  const choices = (name: string) => [...form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)];
  const usd = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',maximumFractionDigits:0});
  const rangeText = (a: number,b: number) => a===b ? usd.format(a) : `${usd.format(a)} to ${usd.format(b)}`;
  let timer: ReturnType<typeof setTimeout>;
  let last = '';
  let current: AbortController | undefined;
  let price: {key:string;group:string;per:string;basis:string} | undefined;
  let sending = false;
  let attempt: {key:string; shown:string} | undefined;
  function plan() {
    const fd = new FormData(form);
    return {
      days: Number(fd.get('days')), month: String(fd.get('month') ?? ''),
      adults: Number(fd.get('adults')), children: Number(fd.get('children')), rooms: Number(fd.get('rooms')),
      transport: String(fd.get('transport') ?? ''), accommodation: String(fd.get('accommodation') ?? ''),
      flights: String(fd.get('flights') ?? ''), meals: String(fd.get('meals') ?? ''),
      provinces: choices('provinces').map(x=>x.value).sort(),
      attractions: choices('attractions').map(x=>x.value).sort(),
      activities: choices('activities').map(x=>x.value).sort(),
    };
  }
  function estimate() {
    const p = plan();
    const key = JSON.stringify(p);
    if (last === key) return;
    last = key;
    current?.abort();
    clearTimeout(timer);
    price = undefined;
    total.textContent = 'We’ll confirm your estimate.';
    unit.hidden = true;
    if (!p.month || !p.rooms || !p.transport || !p.accommodation || !p.provinces.length ||
        p.days<1 || p.days>60 || p.adults<1 || p.adults+p.children>30 || p.rooms>p.adults+p.children) return;
    timer = setTimeout(async () => {
      if (last !== key) return;
      current = new AbortController();
      const request = current;
      const expiry = setTimeout(() => request.abort(), 5000);
      try {
        const result = await fetch('/byot-estimate/', {method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},body:key,signal:request.signal,cache:'no-store'});
        if (!result.ok || last !== key || request.signal.aborted) return;
        const data = await result.json();
        if (last !== key || request.signal.aborted || data.status !== 'estimated' || data.currency !== 'USD' ||
            !Number.isInteger(data.low) || !Number.isInteger(data.high) || data.low<1 || data.high<data.low) return;
        const guests = p.adults+p.children;
        const group = rangeText(data.low,data.high);
        const per = rangeText(Math.floor(data.low/guests), Math.ceil(data.high/guests));
        price = {key,group,per,basis:typeof data.basis === 'string' ? data.basis.slice(0,160) : ''};
        total.textContent = `${group} for the group`;
        unit.textContent = `About ${per} per traveler on average.${price.basis ? ' ' + price.basis : ''}`;
        unit.hidden = false;
      } catch { /* The inquiry remains available without an indicative range. */ }
      finally { clearTimeout(expiry); }
    },250);
  }
  function filters() {
    const selected = new Set(choices('provinces').map(x=>x.value));
    for (const name of groups) {
      const count = choices(name).length;
      root.querySelector<HTMLElement>(`[data-count="${name}"]`)!.textContent = count ? ` · ${count} selected` : '';
      if (name === 'provinces') continue;
      const rows = [...form.querySelectorAll<HTMLLabelElement>(`input[name="${name}"]`)].map(x=>x.parentElement!);
      for (const row of rows) {
        const checked = row.querySelector('input')!.checked;
        row.hidden = !checked && !!selected.size && !(row.dataset.provinces ?? '').split(' ').some(s=>selected.has(s));
      }
      root.querySelector<HTMLElement>(`[data-empty="${name}"]`)!.hidden = rows.some(x=>!x.hidden);
    }
  }
  root.hidden = false;
  filters(); estimate();
  form.addEventListener('input', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === 'checkbox') {
      if (groups.reduce((sum,x)=>sum+choices(x).length,0)>18) {
        target.checked = false;
        choiceStatus.textContent = 'Choose up to 18 highlights. You can add more in your notes.';
      } else choiceStatus.textContent = '';
    }
    filters(); estimate();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    const p = plan(); const raw = new FormData(form);
    if (p.adults+p.children>30 || p.rooms>p.adults+p.children) {
      status.textContent = 'Check your group and room counts. For groups above 30, please use Contact Us.';
      status.focus();return;
    }
    sending = true;
    submit.disabled = true;
    status.textContent = 'Sending your request…';
    const out = new FormData();
    const picked = (name:string) => choices(name).map(x=>`${x.dataset.label} (${x.value})`).join(', ') || 'Open to suggestions';
    const planKey = JSON.stringify(p);
    const attemptKey = JSON.stringify([planKey, raw.get('name'), raw.get('email'), raw.get('message')]);
    if (attempt?.key!==attemptKey) attempt = {key:attemptKey, shown:price?.key===planKey ? price.group+' USD' : 'Not shown; staff review needed'};
    const shown = attempt.shown;
    const fields: Record<string,string> = {
      flow:'custom',entity_type:'custom',entity_name:'Build My Tour',entity_slug:'build-my-tour',
      source_url: location.origin+'/custom-requests/',format:'json',website:String(raw.get('website')??''),
      name:String(raw.get('name')??''),email:String(raw.get('email')??''),
      travelers:`${p.adults} adult(s), ${p.children} child(ren)`, preferred_dates:p.month,
      available_time:`${p.days} day(s)`, transport:p.transport, accommodation:p.accommodation,
      notes:[`Build My Tour · ${p.days} day(s)`,`Room count: ${p.rooms || 'Help me decide'}`,
        `Travelers: ${p.adults} adult(s), ${p.children} child(ren)`,
        `Transport: ${p.transport}; accommodation: ${p.accommodation}`,
        `Domestic flights: ${p.flights==='yes' ? 'Open to flights' : 'Road only'}`,
        `Meals: ${p.meals==='all-inclusive' ? 'All meals, snacks and refreshments' : 'Breakfast only'}`,
        `Provinces: ${picked('provinces')}`,`Attractions: ${picked('attractions')}`,`Activities: ${picked('activities')}`,
        `Indicative estimate shown (unverified, not a quote): ${shown}`,
        String(raw.get('message')??'').trim()].filter(Boolean).join('\n'),
    };
    if (fields.notes.length > 3900) {
      status.textContent='Please shorten your notes or select fewer highlights.';status.focus();
      sending=false;submit.disabled=false;return;
    }
    for (const [k,v] of Object.entries(fields)) out.set(k,v);
    try {
      const response = await fetch('/tour-inquiry.php', {method:'POST',body:out,headers:{Accept:'application/json'},signal:AbortSignal.timeout(18000)});
      const payload = await response.json();
      if (!response.ok || payload.ok!==true) throw new Error('send unconfirmed');
      status.textContent = typeof payload.reference==='string' && /^AT-[0-9]{4}-[0-9]+$/.test(payload.reference)
        ? `Request received. Your reference is ${payload.reference}. We’ll follow up with an itinerary and quote.`
        : 'Your request was accepted, but no reference was returned. Please use Contact Us to check on it rather than submitting again.';
      form.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,select,textarea').forEach(x=>x.disabled=true);
    } catch {
      status.textContent='We couldn’t confirm receipt. Your selections are still here. You can retry or use Contact Us.';
      sending=false;submit.disabled=false;
    }
    status.focus();
  });
}

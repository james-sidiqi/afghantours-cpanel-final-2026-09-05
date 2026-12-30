import policy from '../../data/tour-planning-policy.json';
export const planningPolicy = policy;
export function accessNote(slug: string) {
  return policy.request_only.find(r => r.slug === slug)?.note || '';
}
export function accessPolicyFor(slug: string) {
  const item = policy.request_only.find(r => r.slug === slug);
  return item ? {request_only:true,auto_include:false,auto_group:false,auto_fallback:false,access_note:item.note} : {request_only:false,access_note:''};
}

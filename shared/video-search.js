// Course-agnostic query helpers shared by live search and recommendation jobs.
export const channelNameKey = value => String(value || '').normalize('NFKC').toLocaleLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu,'');
export function courseSearchTopic(title='') {
  return title.replace(/\b(?:complete|full|beginner(?:s)?|advanced)\s+(?:course|tutorial)\b/giu,'')
    .replace(/\b(?:course|tutorial)\s*$/iu,'').replace(/\s+/g,' ').trim().slice(0,100);
}
const clean = value => String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}+#.\s-]/gu,' ')
  .replace(/\s+/g,' ').trim();
export function hasSearchRelevance(video,query) {
  const ignored=new Set(['the','and','with','for','your','course','lesson','tutorial','complete','beginners','beginner','introduction','learn','learning','guide','first','working']);
  const terms=value=>clean(value).toLowerCase().replaceAll('.','').split(/\s+/).filter(word=>word.length>2&&!ignored.has(word));
  const haystack=new Set(terms([video.title,video.description].join(' ')));
  const queryTerms=terms(query);
  return !queryTerms.length || queryTerms.some(term=>haystack.has(term));
}
export function videoSearchQueries({topic='',courseTitle='',section='',description=''}={}) {
  const context=clean(courseSearchTopic(courseTitle));
  const original=clean(topic);
  const combine = part => [context && !part.toLowerCase().includes(context.toLowerCase()) ? context : '',part].filter(Boolean).join(' ').slice(0,200);
  const simple=original.replace(/\b(?:the|your|first|introduction\s+to|getting\s+started\s+with|working\s+with|build\s+an?|create\s+an?|complete|course|lesson|layouts?|basics?|and)\b/giu,' ')
    .replace(/\s+/g,' ').trim();
  const parts=String(topic).split(/\s+(?:and|with)\s+|[,;:]/iu).map(clean).filter(part=>part.length>2);
  // Keep fallback topic-specific; never broaden an empty topic into unrelated results.
  const candidates=[combine(original),combine(simple),...parts.map(part=>combine(part+' tutorial'))];
  if(!original && context)candidates.push(context+' tutorial');
  if(!original && !context)candidates.push(clean([section,description].filter(Boolean).join(' ')).split(' ').slice(0,8).join(' '));
  return [...new Map(candidates.filter(Boolean).map(query=>[query.toLowerCase(),query])).values()].slice(0,4);
}

/* MBM Reading Intelligence — UI logic. Data access goes through js/store.js (window.mbmStore). */
'use strict';
let articles=[], selectedId=null, activeTab='all', saving=false;
const $=id=>document.getElementById(id);
const escapeHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeArticleUrl=x=>{try{const url=new URL(String(x));return url.protocol==='https:'?url.href:''}catch{return ''}};
const safeHbrUrl=x=>{try{const url=new URL(String(x));return url.protocol==='https:'&&url.hostname==='hbr.org'?url.href:''}catch{return ''}};
const safeMailUrl=x=>{try{const url=new URL(String(x));return url.protocol==='https:'&&url.hostname==='mail.google.com'?url.href:''}catch{return ''}};
let newsletterCopies={};

function newsletterKey(a){return typeof a.newsletterKey==='string'?a.newsletterKey:''}
function showNewsletter(a){const copy=newsletterCopies[newsletterKey(a)];if(!copy)return;$('newsletterTitle').textContent=copy.subject;$('newsletterDate').textContent=copy.date;$('newsletterText').textContent=copy.text;$('newsletterDialog').showModal()}
const fmtDate=x=>{if(!x)return '';const d=new Date(String(x)+'T12:00:00');return Number.isNaN(d.getTime())?String(x):new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric'}).format(d)};
let db=null,loadTimer=null,libraryLoaded=false,allArticles=[],collections=[],activeCollection=null,mediaBy={};
const storeGet=k=>{try{return localStorage.getItem(k)}catch{return null}},storeSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
function collectionIds(){const ids=collections.map(c=>c.id);allArticles.forEach(a=>{if(!ids.includes(a.collection))ids.push(a.collection)});return ids}
function collectionName(id){const c=collections.find(x=>x.id===id);return c&&c.name?c.name:id}
function applyCollection(){const ids=collectionIds();if(!ids.length)return;if(!ids.includes(activeCollection)){const saved=storeGet('mbm.collection');const act=collections.find(c=>c.active===true);activeCollection=ids.includes(saved)?saved:(act?act.id:ids[0])}
 $('collectionSelect').innerHTML=ids.map(id=>`<option value="${escapeHtml(id)}" ${id===activeCollection?'selected':''}>${escapeHtml(collectionName(id))}</option>`).join('');
 const c=collections.find(x=>x.id===activeCollection);$('collectionNote').textContent=c&&c.description?c.description:'';
 articles=allArticles.filter(a=>a.collection===activeCollection);if(!articles.some(a=>a.id===selectedId))selectedId=articles.length?[...articles].sort((a,b)=>b.score-a.score)[0].id:null}
function normalize(id,d){const st=['To Read','Reading','Finished'];return {id,title:String(d.title||''),year:Number(d.year)||0,category:String(d.category||'Other'),score:Number(d.score)||0,status:st.includes(d.status)?d.status:'To Read',favorite:d.favorite===true,source:String(d.source||'HBR'),url:safeArticleUrl(d.url),sourceName:String(d.sourceName||'source').slice(0,40),collection:String(d.collection||'default'),watchIdeas:Array.isArray(d.watchIdeas)?d.watchIdeas.filter(x=>typeof x==='string'&&x.trim()).slice(0,12):null,summary:String(d.summary||''),application:String(d.application||''),notes:typeof d.notes==='string'?d.notes:'',added:String(d.added||''),linkStatus:String(d.linkStatus||''),published:String(d.published||''),newsletterKey:/^[0-9a-f]{16}$/.test(d.newsletterKey||'')?d.newsletterKey:'',rating:Number.isInteger(d.rating)&&d.rating>=0&&d.rating<=5?d.rating:0,updated:String(d.updated||'')}}
async function load(){
 loadTimer=setTimeout(()=>{if(!libraryLoaded)showError('Your library cannot be reached yet. Check your connection; it will appear automatically when available.')},10000);
 try{db=await (window.mbmStore?mbmStore.ready():null)}catch{db=null}
 if(!db){clearTimeout(loadTimer);showError('The library could not be loaded in this browser.');return}
 db.collection('newsletters').onSnapshot(snap=>{const c={};snap.docs.forEach(d=>{const x=d.data()||{};c[d.id]={subject:String(x.subject||''),date:String(x.date||''),text:String(x.text||'')}});newsletterCopies=c;if(libraryLoaded)renderDetail()},e=>console.warn('newsletters',e&&e.code));
 db.collection('collections').onSnapshot(snap=>{collections=snap.docs.map(d=>{const x=d.data()||{};return {id:d.id,name:String(x.name||d.id),description:String(x.description||''),active:x.active===true,order:Number(x.order)||0}}).sort((a,b)=>a.order-b.order);if(libraryLoaded&&!saving){applyCollection();fillCategories();render()}},e=>console.warn('collections',e&&e.code));
 db.collection('media').onSnapshot(snap=>{const m={};snap.docs.forEach(d=>{m[d.id]=d.data()||{}});mediaBy=m;if(libraryLoaded&&!saving)renderMedia()},e=>console.warn('media',e&&e.code));
 db.collection('library').onSnapshot(snap=>{
   if(!snap.metadata.fromCache){clearTimeout(loadTimer)}
   const list=snap.docs.filter(d=>/^[A-Z]{2,8}-\d{1,5}$/.test(d.id)).map(d=>normalize(d.id,d.data()||{}));
   if(!list.length&&!snap.metadata.fromCache){libraryLoaded=true;showError('Your library is empty.');return}
   if(!list.length)return;
   const first=!libraryLoaded;libraryLoaded=true;
   const active=document.activeElement&&document.activeElement.id;
   allArticles=list;applyCollection();
   fillCategories();
   if(saving)return;
   render();
   if(active&&$(active)&&['notes','search','watchQuery','listenQuery'].includes(active))$(active).focus();
 },e=>{clearTimeout(loadTimer);showError(e&&e.code==='revoked'?'Access to this library is no longer available in this view.':'Could not load your library. Please reload the page.')});
}
function showError(message){$('articles').innerHTML='<div class="empty">'+escapeHtml(message)+'</div>';$('recommendations').innerHTML='';}
function fillCategories(){const cur=$('category').value;const cats=[...new Set(articles.map(a=>a.category).filter(Boolean))].sort();$('category').innerHTML='<option value="">All topics</option>'+cats.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');if(cats.includes(cur))$('category').value=cur}
function render(){const finished=articles.filter(a=>a.status==='Finished').length,reading=articles.filter(a=>a.status==='Reading').length,favorites=articles.filter(a=>a.favorite).length,percentage=articles.length?Math.round(finished/articles.length*100):0;
$('metrics').innerHTML=[[articles.length,'Articles in library'],[finished,'Finished'],[reading,'Currently reading'],[favorites,'Favorites'],[percentage+'%','Reading completion']].map(([v,t])=>`<div class="metric"><div class="value">${v}</div><div class="label">${t}</div></div>`).join('');
const recs=articles.filter(a=>a.status!=='Finished').sort((a,b)=>b.score-a.score||b.year-a.year).slice(0,3);
$('recommendations').innerHTML=recs.length?recs.map((a,i)=>{const u=safeArticleUrl(a.url);return `<article class="rec"><button type="button" class="rec-open" data-id="${escapeHtml(a.id)}" aria-label="Open details: ${escapeHtml(a.title)}"><span class="rank">Pick #${i+1} · ${escapeHtml(a.category)}</span><h3>${escapeHtml(a.title)}</h3><span class="muted" style="font-size:13px">${escapeHtml(fmtDate(a.published))} · ${a.score}/100 relevant</span></button><div class="foot"><span class="muted"></span>${u?`<a class="rec-link" href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Read on ${escapeHtml(a.sourceName)} ↗</a>`:''}</div></article>`}).join(''):'<div class="empty">You are all caught up. Explore your library below.</div>';
$('recommendations').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>choose(b.dataset.id,true));
const q=$('search').value.trim().toLowerCase(),cat=$('category').value,status=$('status').value,sort=$('sort').value;
let list=articles.filter(a=>(!cat||a.category===cat)&&(!status||a.status===status)&&(activeTab!=='unread'||a.status==='To Read')&&(activeTab!=='favorites'||a.favorite)&&[a.title,a.summary,a.category,a.application].join(' ').toLowerCase().includes(q));
list.sort((a,b)=>sort==='recent'?String(b.published).localeCompare(String(a.published)):sort==='title'?a.title.localeCompare(b.title):sort==='rating'?b.rating-a.rating||b.score-a.score:b.score-a.score);
$('count').textContent=`Showing ${list.length} of ${articles.length} articles`;
$('articles').innerHTML=list.length?list.map(a=>{const u=safeArticleUrl(a.url);return `<div class="article ${selectedId===a.id?'active':''}"><button type="button" class="article-open" data-id="${escapeHtml(a.id)}" aria-label="Open details: ${escapeHtml(a.title)}"><div class="top"><span>${escapeHtml(a.category)} · ${escapeHtml(a.year)}</span><span class="score">${a.score}/100</span></div><h3>${escapeHtml(a.title)}</h3></button><div class="bottom"><span><span class="badge">${escapeHtml(a.status)}</span>${a.favorite?' ★':''}${a.rating?' ★ '+a.rating+'/5':''}</span>${u?`<a class="art-link" href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Read on ${escapeHtml(a.sourceName)} ↗</a>`:'<span class="muted">Link pending</span>'}</div></div>`}).join(''):'<div class="empty">No articles match your current filters.</div>';
$('articles').querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>choose(el.dataset.id));renderDetail();renderMedia();}
function choose(id,reveal){if(saving||!keepDraft())return;selectedId=id;$('detail').innerHTML='';if(reveal)setView('read');render();if(reveal||window.innerWidth<690){requestAnimationFrame(()=>$('detail').scrollIntoView({behavior:'smooth',block:'start'}))}}
function renderDetail(){const a=articles.find(x=>x.id===selectedId);if(!a){$('detail').innerHTML='<h2>Article details</h2><p>Choose an article from your library.</p>';return}
const url=safeArticleUrl(a.url),mail=Boolean(newsletterCopies[newsletterKey(a)]);
$('detail').innerHTML=`<span class="badge">${escapeHtml(a.category)}</span><h2>${escapeHtml(a.title)}</h2><div class="meta"><span class="badge green">${a.score}/100 relevance</span><span class="badge">${escapeHtml(fmtDate(a.published)||String(a.year))}</span>${url?'<span class="badge green">Official source link</span>':'<span class="badge">Link needs review</span>'}</div><section><h3>Executive summary</h3><p>${escapeHtml(a.summary||'Summary is not available yet.')}</p></section><section><h3>Why this matters for your work</h3><p>${escapeHtml(a.application||'No professional application has been recorded yet.')}</p></section><section><div class="controls2"><div><label for="readingStatus">Reading status</label><select id="readingStatus">${['To Read','Reading','Finished'].map(s=>`<option value="${s}" ${a.status===s?'selected':''}>${s}</option>`).join('')}</select></div><div><label for="rating">Your article rating</label><select id="rating">${[['0','Not rated'],['1','★ 1 / 5'],['2','★ 2 / 5'],['3','★ 3 / 5'],['4','★ 4 / 5'],['5','★ 5 / 5']].map(([value,label])=>`<option value="${value}" ${a.rating===Number(value)?'selected':''}>${label}</option>`).join('')}</select></div></div><label class="checkbox"><input type="checkbox" id="favorite" ${a.favorite?'checked':''}> Add to favorites</label></section><section><label for="notes">Private notes and next actions</label><textarea id="notes" maxlength="10000" placeholder="Key ideas, practical applications, or decisions to explore…">${escapeHtml(a.notes||'')}</textarea></section><div class="buttonrow"><button type="button" class="primary" id="save">Save my progress</button>${url?`<a class="primary" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Read on ${escapeHtml(a.sourceName)} ↗</a>`:'<span class="badge">Link unavailable</span>'}${mail?`<button type="button" class="outline secondary" id="openNewsletter">Original newsletter</button>`:''}</div><div id="saveMessage" class="message" aria-live="polite"></div><p class="notice">${a.sourceName==='HBR'?'Your subscription grants access through HBR. Signing in may be required in a new browser tab.':'The full text opens at its original source in a new tab.'}${mail?'<br>Original newsletter opens a saved reading copy of the source email.':''}</p>`;
$('save').onclick=()=>save(a);if($('openNewsletter'))$('openNewsletter').onclick=()=>showNewsletter(a);restoreDraft(a.id);['readingStatus','rating','favorite','notes'].forEach(id=>$(id).addEventListener('input',()=>captureDraft(a.id)));}
async function save(a){if(saving||!db)return;const rating=Number($('rating').value),notes=$('notes').value,status=$('readingStatus').value;
if(!['To Read','Reading','Finished'].includes(status)||!Number.isInteger(rating)||rating<0||rating>5){$('saveMessage').textContent='Unable to save: invalid value.';$('saveMessage').className='message error';return}
if(notes.length>10000){$('saveMessage').textContent='Unable to save: your note exceeds the 10,000-character limit.';$('saveMessage').className='message error';return}
const patch={status,favorite:$('favorite').checked,rating,notes};saving=true;$('save').disabled=true;$('saveMessage').textContent='Saving your progress…';$('saveMessage').className='message';
const write=()=>db.doc('library/'+a.id).update(Object.assign({},patch,{updated:new Date().toISOString()}));
try{try{await write()}catch(e){if(e&&e.code==='unavailable'){await new Promise(r=>setTimeout(r,800+Math.random()*700));await write()}else throw e}
 Object.assign(a,patch);delete drafts[a.id];saving=false;render();$('saveMessage').textContent='Saved ✓';$('saveMessage').className='message ok'}
catch(e){saving=false;$('save').disabled=false;$('saveMessage').textContent='Unable to save: '+(e&&e.code==='invalid_argument'?'this view cannot change your library.':(e&&e.message)||'Unknown error');$('saveMessage').className='message error'}}
['search','category','status','sort'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',render));
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('active',x===b));render()});
document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav button').forEach(x=>x.classList.toggle('active',x===b));setView('read');$(b.dataset.target).scrollIntoView({behavior:'smooth',block:'start'})});

const drafts={};
function captureDraft(id){if(!$('notes')||saving)return;const a=articles.find(x=>x.id===id);if(!a)return;const d={status:$('readingStatus').value,rating:Number($('rating').value),favorite:$('favorite').checked,notes:$('notes').value};if(Object.keys(d).some(k=>d[k]!==a[k]))drafts[id]=d;else delete drafts[id]}
function restoreDraft(id){const d=drafts[id];if(!d)return;$('readingStatus').value=d.status;$('rating').value=d.rating;$('favorite').checked=d.favorite;$('notes').value=d.notes;$('saveMessage').textContent='Unsaved changes'}
function keepDraft(){return true}
window.addEventListener('beforeunload',e=>{if(Object.keys(drafts).length||saving){e.preventDefault();e.returnValue=''}});
const defaultListenIdeas=['ambient','solo piano','jazz instrumental','neoclassical','nature sounds','Brian Eno','Max Richter','Nils Frahm'];
function safeMediaUrl(value,kind){try{const u=new URL(value);return u.protocol==='https:'&&(kind==='video'?u.hostname==='www.youtube.com'&&u.pathname==='/watch'&&/^[\w-]{11}$/.test(u.searchParams.get('v')||''):['tidal.com','listen.tidal.com'].includes(u.hostname))?u.href:''}catch{return ''}}
const strList=(x,n)=>Array.isArray(x)?x.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.slice(0,200)).slice(0,n):[];
function mediaFor(a){const m=mediaBy[a.collection]||{},t=(m.topics&&typeof m.topics==='object'&&m.topics[a.category])||{};
 const vids=(Array.isArray(t.videos)?t.videos:[]).filter(v=>v&&safeMediaUrl(v.url,'video')).slice(0,6);
 const mus=(Array.isArray(m.music)?m.music:[]).filter(x=>x&&safeMediaUrl(x.url,'music')).slice(0,6);
 const wi=(a.watchIdeas&&a.watchIdeas.length?a.watchIdeas:strList(t.watchIdeas,12));
 const li=strList(m.listenIdeas,12);
 return {videos:vids,music:mus,watchIdeas:wi.length?wi:[a.title],listenIdeas:li.length?li:defaultListenIdeas}}
const discoveryState={watch:{},listen:{}};
function searchUrl(kind,q){return (kind==='watch'?'https://www.youtube.com/results?search_query=':'https://tidal.com/search?q=')+encodeURIComponent(q.trim()).replace(/%20/g,'+')}
function discoveryPanel(kind,a){
 const watch=kind==='watch',provider=watch?'YouTube':'Tidal';
 const md=mediaFor(a),state=watch?(discoveryState.watch[a.id]||(discoveryState.watch[a.id]={query:md.watchIdeas[0],index:0})):(discoveryState.listen[a.collection]||(discoveryState.listen[a.collection]={query:md.listenIdeas[0],index:0}));
 return '<section class="discovery" aria-label="'+provider+' discovery"><h3>'+(watch?'Find more videos':'Find more music')+'</h3><p>'+(watch?'Search YouTube for another perspective on this topic. Edit the search or try another suggested angle.':'Search Tidal by artist, album, genre, or mood. Edit the search or try another idea.')+'</p><form id="'+kind+'SearchForm" novalidate><label for="'+kind+'Query">'+(watch?'Topic':'Artist, genre, or mood')+'</label><input type="search" id="'+kind+'Query" value="'+escapeHtml(state.query)+'" maxlength="200" autocomplete="off"><div class="buttonrow"><a class="primary" id="'+kind+'Go" target="_blank" rel="noopener noreferrer" href="'+escapeHtml(searchUrl(kind,state.query))+'">'+(watch?'Find more on YouTube ↗':'Search Tidal ↗')+'</a><button class="outline" type="button" id="'+kind+'Next">Try another idea</button></div></form><p class="notice" id="'+kind+'SearchStatus" aria-live="polite">Opens '+provider+' in a new tab.</p></section>';
}
function bindDiscovery(kind,a){
 const watch=kind==='watch',md=mediaFor(a),ideas=watch?md.watchIdeas:md.listenIdeas;
 const state=watch?discoveryState.watch[a.id]:discoveryState.listen[a.collection];
 const input=$(kind+'Query'),go=$(kind+'Go'),status=$(kind+'SearchStatus');
 const sync=()=>{go.href=searchUrl(kind,input.value);go.setAttribute('aria-disabled',String(!input.value.trim()))};
 input.oninput=()=>{state.query=input.value;sync()};
 go.onclick=e=>{if(!input.value.trim()){e.preventDefault();status.textContent='Enter a search topic first.';input.focus()}};
 $(kind+'SearchForm').onsubmit=e=>{e.preventDefault();if(input.value.trim())go.click();else{status.textContent='Enter a search topic first.'}};
 $(kind+'Next').onclick=()=>{state.index=(state.index+1)%ideas.length;state.query=ideas[state.index];input.value=state.query;sync();status.textContent='New idea ready.'};
 sync();
}

function renderMedia(){const a=articles.find(x=>x.id===selectedId);if(!a){$('watchPane').innerHTML='<p class="empty">Choose an article in Read to explore related videos.</p>';return}const md=mediaFor(a),related=md.videos,music=md.music;
$('watchPane').innerHTML='<h2>Explore this topic</h2><div class="context-box"><span class="media-kicker">Selected article</span><p>'+escapeHtml(a.title)+'</p><small>Choose another article in Read to change the recommendations.</small></div>'+discoveryPanel('watch',a)+'<p class="session-intro">A small editorial selection to extend your reading. These videos offer related perspectives; they are not summaries of the article.</p><div class="media-grid">'+related.map(v=>'<article class="media-card"><span class="media-kicker">YouTube</span><h3>'+escapeHtml(v.title)+'</h3><p class="muted">'+escapeHtml(v.creator)+'</p><p>'+escapeHtml(v.why)+'</p><a class="primary" target="_blank" rel="noopener noreferrer" href="'+safeMediaUrl(v.url,'video')+'">Watch on YouTube ↗</a></article>').join('')+'</div><p class="notice">Selected by topic. Your YouTube account and viewing history are not connected. Availability and captions depend on the video.</p>';
if(!related.length)$('watchPane').innerHTML+='<p class="empty">No curated videos for this topic yet.</p>';
$('listenPane').innerHTML='<h2>A soundtrack for your session</h2><p class="session-intro">Choose a little music, or enjoy the quiet. These listening suggestions accompany your reading; they do not explain the article.</p>'+discoveryPanel('listen',a)+'<div class="media-grid">'+music.map(m=>'<article class="media-card"><span class="media-kicker">'+escapeHtml(m.mood)+'</span><h3>'+escapeHtml(m.title)+'</h3><p class="muted">'+escapeHtml(m.artist)+'</p><p>'+escapeHtml(m.why)+'</p><a class="primary" target="_blank" rel="noopener noreferrer" href="'+safeMediaUrl(m.url,'music')+'">Listen on Tidal ↗</a></article>').join('')+'</div><p class="notice">Nothing plays automatically. Playback opens on Tidal and may require your subscription. Your Tidal account and listening history are not connected.</p>';
bindDiscovery('watch',a);bindDiscovery('listen',a);
}
function setView(view){['read','watch','listen'].forEach(v=>{$(v+'Pane').hidden=v!==view;$(v+'Tab').setAttribute('aria-selected',String(v===view))});if(view!=='read'&&document.body.classList.contains('focus'))toggleFocus();}
function toggleFocus(){const on=!document.body.classList.contains('focus');if(on)setView('read');document.body.classList.toggle('focus',on);$('focusToggle').textContent=on?'Exit Focus':'Enter Focus';$('focusToggle').setAttribute('aria-pressed',String(on));window.scrollTo({top:0,behavior:'auto'})}
$('focusToggle').onclick=toggleFocus;
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('newsletterDialog').open&&document.body.classList.contains('focus'))toggleFocus()});

$('collectionSelect').onchange=e=>{if(saving)return;activeCollection=e.target.value;storeSet('mbm.collection',activeCollection);$('category').value='';applyCollection();fillCategories();$('detail').innerHTML='';render()};
$('exportBackup').onclick=()=>{const blob=new Blob([mbmBackup.export()],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mbm-reading-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);$('backupStatus').textContent='Backup downloaded ✓'};
$('importBackup').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;f.text().then(x=>{const n=mbmBackup.import(x);$('backupStatus').textContent='Restored ✓ ('+n+')'}).catch(err=>{$('backupStatus').textContent='Could not restore: '+(err&&err.message||'invalid file')}).finally(()=>{e.target.value=''})};
setTimeout(()=>{if(!mbmBackup.storageOk())$('backupStatus').textContent='This viewer cannot save progress. Open the file in Safari or Chrome.'},500);

// External links: open in a new tab; if the viewer blocks it, offer the link to copy.
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="https://"]');if(!a||e.defaultPrevented||a.id==='linkTop'||a.getAttribute('aria-disabled')==='true')return;
 e.preventDefault();const href=a.href;let w=null;try{w=window.open(href,'_blank')}catch{w=null}
 if(w){try{w.opener=null}catch{}return}
 $('linkUrl').textContent=href;$('linkTop').href=href;$('copyStatus').textContent='';try{$('linkDialog').showModal()}catch{location.href=href}});
$('copyLink').onclick=async()=>{const href=$('linkUrl').textContent;try{await navigator.clipboard.writeText(href);$('copyStatus').textContent='Copied ✓'}catch{const r=document.createRange();r.selectNodeContents($('linkUrl'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);$('copyStatus').textContent='Selected — copy it from the menu.'}};
$('closeLink').onclick=()=>$('linkDialog').close();
$('closeNewsletter').onclick=()=>$('newsletterDialog').close();
load();

// Installable app: offline copy via service worker (only on https or localhost; the single-file build skips it).
if('serviceWorker' in navigator&&window.isSecureContext&&/^https?:$/.test(location.protocol)){window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(e=>console.warn('offline mode unavailable',e&&e.message))})}

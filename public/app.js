import {countdownParts,storyThemes,storyCopy} from './share-story.js';
import {categories, items, byId, classic, emblem} from './catalogGenerator1000.js';
import {branches, pointAt, distanceSquared, clearance, opensAt} from './tree-model.js';
import {createTree} from './scene.js';

const $ = id => document.getElementById(id);
const modal = id => {
  document.querySelectorAll('dialog[open]').forEach(dialog => {if (dialog.id !== id) dialog.close();});
  if (!$(id).open) $(id).showModal();
};
let wishes = [], choice = classic;
let current, near, draft, anchor, recording = null, localVoice = null;
let category = -3, visible = 30, catalogReturn = 'writer';
let serverOffset = 0, serverSynced=false, officialOpen=false, checkingOpen=false, testUntil = 0, celebrateAtOpen = false, noticeTimer, detailRequest = 0;
let tree;
function notice(message) {
  $('toast').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {$('toast').textContent = '';},3800);
}
try {
  tree = createTree($('stage'), {
    anchor(point) { anchor = point; $('hang').disabled = !point; },
    inspect: showWish,
    notice
  });
} catch (error) {
  console.warn(error);
  const fallback = document.createElement('p');
  fallback.className = 'fallback';
  fallback.textContent = 'Энэ хөтөч дээр 3D дүрслэл нээгдэхгүй байна. Хүсэл хайж, сул мөчирт хүслээ өлгөх боломжтой.';
  $('stage').append(fallback);
  $('placement-hint').textContent = 'Сул мөчир автоматаар сонгоно.';
}
async function api(path, data) {
  const options = data === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)};
  const response = await fetch(path,options);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error);
  return payload;
}
function renderCount() {
  $('wish-count').textContent = wishes.length.toLocaleString('mn-MN');
  tree?.updateWishes(wishes);
}
let treeLoaded = false;
async function refreshTree() {
  const response = await api('/api/tree');
  serverOffset = response.now - Date.now();
  serverSynced=true;
  officialOpen=response.now>=opensAt;
  if (!treeLoaded || response.wishes.length > wishes.length) {
    wishes = response.wishes;
    renderCount();
  }
  treeLoaded = true;
}
async function initialize() {
  try {
    await refreshTree();
    const requested = new URLSearchParams(location.search).get('wish');
    const wish = wishes.find(item => item.id === requested);
    if (wish) {tree?.focus(wish); showWish(wish);}
  } catch (error) {notice(error.message);}
}
initialize();
setInterval(() => {if (!document.hidden && !draft) refreshTree().catch(()=>{});},30_000);

const label = ['хоног','цаг','мин','сек'];
const clock = $('countdown');
const ticks = label.map(unit => {
  const node = document.createElement('div');
  node.append(document.createElement('strong'),document.createElement('small'));
  node.lastChild.textContent = unit;
  clock.append(node);
  return node.firstChild;
});
function tick() {
  const time = Date.now() + serverOffset;
  if (!serverSynced) $('countdown-status').textContent='Серверийн цагтай холбогдож байна…';
  else if (!officialOpen && !checkingOpen) $('countdown-status').textContent='Хүслүүд одоогоор нууц';
  const {seconds:remaining,values}=countdownParts(opensAt,time);
  ticks.forEach((node,i)=>{
    const value=String(values[i]).padStart(2,'0');
    if (node.textContent===value) return;
    node.textContent=value;
    if (i !== 3) node.animate?.([{opacity:.58,transform:'translateY(2px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260});
  });
  const elapsed=time%1000;
  clock.style.setProperty('--second-progress',String(1-elapsed/1000));
  if (!remaining && !officialOpen && !checkingOpen) {
    checkingOpen=true;
    $('countdown-status').textContent='Нээлтийн цагийг баталгаажуулж байна…';
    refreshTree().catch(()=>{}).finally(()=>{checkingOpen=false;});
  }
  if (officialOpen && !celebrateAtOpen) {
    celebrateAtOpen = true;
    document.querySelector('.vault .eyebrow').textContent = '✧ ХҮСЭЛ НЭЭГДЛЭЭ';
    $('countdown-status').textContent='Бүх хүслийг уншиж, сонсох боломжтой';
    showOpening(false);
    if ($('detail').open && current) showWish(current);
  }
  if (testUntil && time >= testUntil) {
    testUntil = 0;
    $('rehearse').setAttribute('aria-pressed','false');
    if (!officialOpen) $('opening-banner').hidden=true;
    if ($('detail').open && current) showWish(current);
  }
}
tick();
setInterval(tick,500);
function showOpening(demo) {
  $('opening-kicker').textContent=demo?'ТУРШИЛТЫН ҮЗҮҮЛБЭР · НУУЦ ХҮСЭЛ НЭЭГДЭХГҮЙ':'ШИВНЭСЭН ХҮСЭЛ · 2027';
  $('opening-title').textContent=demo?'Хүсэл задрах гайхамшиг':'Хүсэл бүхэн гэрэл боллоо';
  $('opening-copy').textContent=demo?'Нээлтийн үеийн гэрэл, салютыг туршиж байна. Зөвхөн жишээ хүслийг уншиж болно.':'Энэ мөчөөс гацуурын хүслүүд нээгдлээ. Гэрэл бүрийн цаана нэгэн мөрөөдөл бий.';
  $('opening-close').textContent=demo?'Үзүүлбэрийг үргэлжлүүлэх':'Хүслүүдийг харах';
  $('opening-banner').hidden=false;
  tree?.celebrate();
}
$('opening-close').onclick=()=>{$('opening-banner').hidden=true;};
$('rehearse').onclick = () => {
  testUntil = Date.now() + serverOffset + 35_000;
  $('rehearse').setAttribute('aria-pressed','true');
  showOpening(true);
};
$('how-to').onclick=()=>modal('how-dialog');
$('how-start').onclick=()=>{near=null;modal('writer');};
function button(text, handler, className) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = text;
  if (className) element.className = className;
  element.onclick = handler;
  return element;
}
function attachModel(img,item) {
  if (!tree) {img.src=emblem(item);return;}
  img.dataset.modelItem=item.id;
  tree.modelThumbnail(item).then(src=>{
    if(img.dataset.modelItem===item.id) img.src=src || emblem(item);
  }).catch(()=>{if(img.dataset.modelItem===item.id) img.src=emblem(item);});
}
const select = item => {
  choice = item;
  $('chosen-name').textContent = item.name;
  const image=$('chosen-model');
  image.hidden=false;
  image.removeAttribute('src');
  attachModel(image,item);
  modal(catalogReturn);
};
function renderCatalog() {
  const query = $('catalog-query').value.trim().toLocaleLowerCase('mn');
  const records = items.filter(item => (category === -3 ? item.asset?.startsWith('ready-') : category === -2 ? Boolean(item.asset) : category === -1 || item.category === category) && item.name.toLocaleLowerCase('mn').includes(query));
  const list = $('items');
  list.replaceChildren();
  for (const item of records.slice(0,visible)) {
    const element = button('',()=>select(item),'item');
    const pic = document.createElement('img');
    pic.alt = '';
    pic.loading = 'lazy';
    attachModel(pic,item);
    const name = document.createElement('span');
    name.textContent = item.name;
    const price = document.createElement('small');
    price.textContent = 'Үнэгүй';
    element.append(pic,name,price);
    list.append(element);
  }
  if (!records.length) list.textContent = 'Тоглоом олдсонгүй.';
  $('more').hidden = visible >= records.length;
  $('categories').querySelectorAll('button').forEach((node,i)=>node.setAttribute('aria-pressed',String(i - 3 === category)));
}
['🎄 Бэлэн үнэгүй · 29','✨ Шинэ · 137','Бүгд · ' + items.length.toLocaleString('mn-MN'),...categories].forEach((name,index)=>{
  $('categories').append(button(name,()=>{ category=index-3; visible=30; renderCatalog(); }));
});
$('catalog-query').oninput = ()=>{visible=30; renderCatalog();};
$('more').onclick = ()=>{visible+=30; renderCatalog();};
function openCatalog(returnTo) {catalogReturn=returnTo; renderCatalog(); modal('catalog');}
$('open-catalog').onclick = ()=>{near=null; openCatalog('writer');};
$('choose-item').onclick = ()=>openCatalog('writer');
$('compose').onclick = ()=>{near=null; modal('writer');};

const wave = $('wave').getContext('2d');
function drawWave(samples) {
  wave.clearRect(0,0,210,34);
  wave.strokeStyle = '#f5d698';
  wave.lineWidth = 1.5;
  wave.beginPath();
  for (let i=0;i<128;i++) {
    const sample = samples ? samples[i] / 255 : .5;
    const x = i * 210 / 127;
    const y = sample * 34;
    if (i) wave.lineTo(x,y); else wave.moveTo(x,y);
  }
  wave.stroke();
}
drawWave();
function stopVoice(discard=false) {
  if (!recording) return;
  const current = recording;
  recording = null;
  clearTimeout(current.timeout);
  current.discard = discard;
  current.recorder.stop();
  current.stream.getTracks().forEach(track=>track.stop());
  current.context.close();
  $('mic').textContent = '🎙 Дахин шивнэх';
  drawWave();
}
let startingVoice = false;
$('mic').onclick = async () => {
  if (recording) {stopVoice(); return;}
  if (startingVoice) return;
  let stream, context;
  startingVoice = true;
  try {
    const audioContext = window.AudioContext || window.webkitAudioContext;
    const supported = ['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(type=>window.MediaRecorder?.isTypeSupported(type));
    if (!supported || !audioContext || !navigator.mediaDevices?.getUserMedia) throw new Error('Энэ хөтөч дээр шивнээ бичих боломжгүй. Хүслээ бичээрэй.');
    stream = await navigator.mediaDevices.getUserMedia({audio:true});
    if (!$('writer').open) {stream.getTracks().forEach(track=>track.stop()); return;}
    context = new audioContext();
    await context.resume();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    context.createMediaStreamSource(stream).connect(analyser);
    const recorder = new MediaRecorder(stream,{mimeType:supported,audioBitsPerSecond:32000});
    const chunks = [];
    const current = {stream,context,recorder};
    recorder.ondataavailable = event=>{if(event.data.size) chunks.push(event.data);};
    recorder.onstop = () => {
      if (current.discard || !chunks.length) return;
      const audio = new Blob(chunks,{type:supported.split(';')[0]});
      if (audio.size > 600_000) {notice('Бичлэгийн хэмжээ хэтэрсэн байна.'); return;}
      localVoice = audio;
      $('voice-note').textContent = 'Шивнээ бэлэн боллоо. 12/31-нд нийтэд нээгдэнэ.';
    };
    recorder.start();
    recording = current;
    current.timeout = setTimeout(()=>stopVoice(),15_000);
    $('mic').textContent = '■ Дуусгах';
    $('voice-note').textContent = 'Шивнээг бичиж байна…';
    const buffer = new Uint8Array(256);
    function animate() {
      if (recording !== current) return;
      analyser.getByteTimeDomainData(buffer);
      drawWave(buffer);
      requestAnimationFrame(animate);
    }
    animate();
  } catch (error) {
    stream?.getTracks().forEach(track=>track.stop());
    context?.close();
    notice(error.name === 'NotAllowedError' ? 'Микрофоны зөвшөөрөл хэрэгтэй. Эсвэл хүслээ бичээрэй.' : error.message);
  } finally {startingVoice = false;}
};
$('writer').addEventListener('close',()=>stopVoice(true));
function encode(blob) {
  if (!blob) return Promise.resolve(null);
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = ()=>resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
function automaticSpot(friend) {
  const locations = branches.flatMap(branch=>[.96,.84,.76,.61,.40].map(t=>pointAt(branch,t)));
  if (!friend) locations.sort((a,b)=>b[2]-a[2]);
  if (friend) locations.sort((a,b)=>distanceSquared(friend.point,a)-distanceSquared(friend.point,b));
  return locations.find(point=>!wishes.some(wish=>distanceSquared(point,wish.point)<clearance**2));
}
$('suggest').onclick = () => {
  const point = automaticSpot(near);
  if (!point) {notice('Сул мөчир олдсонгүй.'); return;}
  if (tree) {
    tree.setAnchor(point);
    tree.focus({point, item: choice.id, id: 'preview'});
  } else {
    anchor = point;
    $('hang').disabled = false;
  }
};
$('wish-form').onsubmit = async event => {
  event.preventDefault();
  if (recording) {notice('Бичлэгээ эхлээд дуусгаарай.');return;}
  const name = $('name').value.trim();
  const message = $('wish').value.trim();
  if (!name || (!message && !localVoice)) {notice('Нэр болон хүслээ оруулаарай.'); return;}
  try {
    const audio = await encode(localVoice);
    const request = window.crypto.randomUUID?.() || [...window.crypto.getRandomValues(new Uint8Array(18))].map(n=>n.toString(16).padStart(2,'0')).join('');
    draft = {name,message,item:choice.id,request,audio,mime:localVoice?.type};
    $('writer').close();
    $('placement').hidden = false;
    document.querySelector('main').classList.add('placing');
    if (tree) tree.begin(choice,near);
    else { anchor = automaticSpot(near); $('hang').disabled = !anchor; }
  } catch (error) {notice(error.message);}
};
function endPlacement() {
  tree?.finish();
  draft = anchor = null;
  $('placement').hidden = true;
  document.querySelector('main').classList.remove('placing');
}
let submitting = false;
$('cancel-placement').onclick = ()=>{if (!submitting) {endPlacement(); modal('writer');}};
$('hang').onclick = async () => {
  if (!anchor || !draft || submitting) return;
  submitting = true;
  $('hang').disabled = true;
  $('cancel-placement').disabled = true;
  try {
    const result = await api('/api/wishes',{...draft,point:anchor});
    if (!wishes.some(wish=>wish.id===result.wish.id)) wishes.push(result.wish);
    renderCount();
    endPlacement();
    tree?.launch(result.wish.point);
    tree?.focus(result.wish);
    $('wish').value = '';
    localVoice = null;
    $('mic').textContent = '🎙 Шивнэх';
    $('voice-note').textContent = '15 секунд хүртэл бичнэ. Бичлэг 12/31-нд нийтэд нээгдэнэ.';
    notice('Таны хүсэл гацуурт аслаа ✨');
    setTimeout(()=>{if (!document.querySelector('dialog[open]') && !draft) showWish(result.wish);},700);
  } catch (error) {notice(error.message);}
  finally {
    submitting = false;
    $('hang').disabled = !anchor;
    $('cancel-placement').disabled = false;
  }
};
function showMessage(container,text,tag='p',className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  container.append(element);
  return element;
}
async function showWish(wish) {
  current = wish;
  const request = ++detailRequest;
  const item = byId.get(wish.item);
  const container = $('detail-body');
  container.replaceChildren();
  showMessage(container,item.motif + '  ' + item.name,'p','eyebrow');
  showMessage(container,wish.name,'h2','detail-wish');
  const content = showMessage(container,'Хүсэл ачаалж байна…','p','detail-wish');
  modal('detail');
  try {
    const detail = await api('/api/wishes/' + wish.id);
    if (request !== detailRequest) return;
    if (detail.locked && wish.seeded && Date.now()+serverOffset < testUntil) {
      content.textContent = 'Туршилтын хүсэл · 2027 онд хайртай хүмүүстэйгээ олон сайхан дурсамж бүтээхийг хүсэж байна.';
    } else if (detail.locked) {
      content.textContent = '🔒 Энэ хүсэл 12-р сарын 31-ний 00:00 цагт нээгдэнэ.';
    } else {
      content.textContent = detail.message || 'Шивнээг сонсоорой.';
      if (detail.audio) {
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.preload = 'none';
        audio.src = detail.audio;
        container.append(audio);
      }
    }
  } catch (error) {if (request === detailRequest) content.textContent = error.message;}
}
$('reset').onclick = ()=>tree?.reset();
$('random').onclick = () => {
  if (!wishes.length) return;
  const wish = wishes[Math.floor(Math.random()*wishes.length)];
  if (draft) {tree?.begin(choice,wish); return;}
  tree?.focus(wish);
  showWish(wish);
};
function renderSearch() {
  const term = $('name-query').value.trim().toLocaleLowerCase('mn');
  const results = $('results');
  results.replaceChildren();
  if (!term) {results.textContent = 'Хүсэл үлдээсэн хүний нэрийг бичээрэй.'; return;}
  const matches = wishes.filter(wish=>wish.name.toLocaleLowerCase('mn').includes(term)).slice(0,40);
  for (const wish of matches) {
    results.append(button(wish.name + ' · ' + byId.get(wish.item).name,()=>{
      if (draft) { $('search').close(); tree?.begin(choice,wish); return; }
      tree?.focus(wish);
      showWish(wish);
    }));
  }
  if (!matches.length) results.textContent = 'Хүсэл олдсонгүй.';
}
$('find').onclick = ()=>{renderSearch(); modal('search');};
$('name-query').oninput = renderSearch;
$('near').onclick = ()=>{near=current; modal('writer');};
function shareLink(wish=current) {
  const url = new URL('/',location.origin);
  if (wish) url.searchParams.set('wish',wish.id);
  return url.href;
}
$('share').onclick = async () => {
  const message = 'Миний 2027 оны хүсэл гацуур модонд аслаа ✨\nМиний хажууд хүслээ өлгөөрэй!\n' + shareLink();
  try {
    await navigator.clipboard.writeText(message);
    notice('Урилгыг хууллаа.');
  } catch (error) {
    if (error.name !== 'AbortError') window.prompt('Урилгаа хуулж аваарай',message);
  }
};
$('native-share').hidden = !navigator.share;
$('native-share').onclick = async () => {
  try {
    await navigator.share({title:'Шивнэсэн Хүсэл — 2027',text:'Миний хажууд хүслээ өлгөөрэй ✨',url:shareLink()});
  } catch (error) {
    if (error.name !== 'AbortError') notice('Урилгаа хуулж хуваалцаарай.');
  }
};
let storyURL, storyFile, storyWish=null, storyTheme='midnight', storyRequest=0;
const storyDialog=$('story-preview');
storyDialog.addEventListener('close',()=>{
  storyRequest++;
  if (storyURL) URL.revokeObjectURL(storyURL);
  storyURL=storyFile=null;
  $('story-image').removeAttribute('src');
  $('story-download').removeAttribute('href');
});
$('story-share').onclick = async () => {
  if (!storyFile) return;
  try { await navigator.share({files:[storyFile],title:'Шивнэсэн Хүсэл — 2027'}); }
  catch(error) { if (error.name !== 'AbortError') notice('PNG зургаа татаад Story-д оруулаарай.'); }
};
$('story-copy').onclick=async()=>{
  const link=shareLink(storyWish);
  try {await navigator.clipboard.writeText(link);notice('Урилгын линк хууллаа.');}
  catch {window.prompt('Урилгын линк',link);}
};
for(const [key,theme] of Object.entries(storyThemes)) {
 const node=button(theme.label,()=>{storyTheme=key;renderStory();});
 node.dataset.theme=key;$('story-themes').append(node);
}
$('story-home').onclick=()=>{storyWish=null;renderStory();};
$('story').onclick=()=>{storyWish=current;renderStory();};
function renderStory() {
  const request=++storyRequest;
  const wish=storyWish;
  const theme=storyThemes[storyTheme],copy=storyCopy(wish,officialOpen);
  const {values}=countdownParts(opensAt,Date.now()+serverOffset);
  for(const node of $('story-themes').children)node.setAttribute('aria-pressed',String(node.dataset.theme===storyTheme));
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1920;
  const ctx=canvas.getContext('2d');
  const base=ctx.createLinearGradient(0,0,1080,1920);
  base.addColorStop(0,theme.background[0]);
  base.addColorStop(.53,theme.background[1]);
  base.addColorStop(1,theme.background[2]);
  ctx.fillStyle=base;
  ctx.fillRect(0,0,1080,1920);

  if (tree) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(74,378,932,1044);
    ctx.clip();
    try {tree.paintStory(ctx,74,378,932,1044,wish);}
    catch {ctx.fillStyle=theme.gold;ctx.font='180px Georgia';ctx.textAlign='center';ctx.fillText('✦',540,950);}
    const shade=ctx.createLinearGradient(0,378,0,1422);
    shade.addColorStop(0,theme.shade+'70');
    shade.addColorStop(.23,'#08212300');
    shade.addColorStop(.77,'#08212300');
    shade.addColorStop(1,theme.shade+'c9');
    ctx.fillStyle=shade;
    ctx.fillRect(74,378,932,1044);
    ctx.restore();
  } else {
    ctx.fillStyle='#e9c889';
    ctx.font='250px Georgia';
    ctx.textAlign='center';
    ctx.fillText('✦',540,950);
  }

  ctx.strokeStyle=theme.gold;
  ctx.lineWidth=2;
  ctx.strokeRect(48,86,984,1748);
  ctx.strokeRect(74,378,932,1044);
  for (const [x,y] of [[74,378],[1006,378],[74,1422],[1006,1422]]) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.PI/4);
    ctx.fillStyle=theme.gold;
    ctx.fillRect(-6,-6,12,12);
    ctx.restore();
  }

  ctx.textAlign='center';
  const line=(text,y,size,color=theme.text,family='Georgia, serif')=>{
    ctx.fillStyle=color;
    ctx.font=size+'px '+family;
    ctx.fillText(text,540,y,870);
  };
  line('Ш И В Н Э С Э Н   Х Ү С Э Л',227,30,theme.gold,'system-ui');
  line('2027',350,133,theme.gold);
  line(copy.headline,1493,55);
  line(copy.caption,1555,35,theme.gold,'system-ui');
  line(copy.status,1615,24,theme.gold,'system-ui');
  line(officialOpen?'Хүслээ уншиж, сонсоорой':values.map((v,i)=>String(v).padStart(2,'0')+' '+label[i]).join('  ·  '),1662,29,theme.text,'system-ui');
  line('2026.12.31   ·   00:00   ·   УЛААНБААТАР',1710,23,theme.text,'system-ui');
  line(copy.callout,1760,25,theme.text,'system-ui');
  if (location.hostname && !['localhost','127.0.0.1'].includes(location.hostname)) line(location.hostname,1805,22,theme.gold,'system-ui');
  canvas.toBlob(blob=>{
    if(request!==storyRequest)return;
    if (!blob) {notice('Story зураг үүсгэж чадсангүй.'); return;}
    if (storyURL) URL.revokeObjectURL(storyURL);
    storyFile=new File([blob],'shivnesen-khusel-2027-story.png',{type:'image/png'});
    storyURL=URL.createObjectURL(storyFile);
    $('story-image').src=storyURL;
    $('story-download').href=storyURL;
    $('story-share').hidden=!navigator.canShare?.({files:[storyFile]});
    modal('story-preview');
  },'image/png');
}

'use strict';
const $ = id => document.getElementById(id);
const editor = $('editor'), feed = $('feed'), poster = $('poster');
const api = 'https://api.github.com/repos/zyb0618/zuopinji/';
let entries = [], photos = [], processing = false, publishing = false;
const localDay = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
document.querySelectorAll('.close').forEach(btn => btn.onclick = () => btn.closest('dialog').close());

function element(type, text, parent, cls) {
  const node = document.createElement(type);
  node.textContent = text;
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}
const reading = !editor;
const notePath = id => 'note.html?id=' + encodeURIComponent(id);
function titleOf(entry) {
  return entry.title || (entry.text.trim() ? '随笔 · ' + entry.day : '影像手记');
}
function render() {
  const q = $('search').value.trim().toLowerCase();
  const matches = entries.filter(e => [e.day,e.place,e.title,e.text].join(' ').toLowerCase().includes(q));
  $('total').textContent = '手记 · ' + matches.length;
  feed.replaceChildren();
  if (!matches.length) feed.textContent = q ? '没有找到相关手记。' : '第一篇手记，待显影。';
  for (const entry of matches) {
    const link = element('a','',feed,'summary');
    link.href = notePath(entry.id);
    if (entry.photos.length) {
      const img = element('img','',link);
      img.alt = entry.captions?.[0] || '';
      img.loading = 'lazy';
      img.src = entry.photos[0];
    }
    const info = element('div','',link);
    element('time',[entry.day,entry.place].filter(Boolean).join('  /  '),info);
    element('h2',titleOf(entry),info);
    const copy = entry.excerpt || entry.text;
    if (copy.trim()) element('p',copy.trim().slice(0,72),info);
    element('span','阅读全文 →',info);
  }
}
function readNote() {
  const id = new URLSearchParams(location.search).get('id');
  const entry = entries.find(e => e.id === id);
  feed.replaceChildren();
  if (!entry) {
    feed.textContent = '找不到这篇手记，请返回列表。';
    return;
  }
  document.title = titleOf(entry) + ' · 赵艺博的手记';
    const article = element('article','',feed);
    article.id = entry.id;
    const stamp = element('aside','',article);
    element('time',entry.day,stamp);
    element('div',entry.place,stamp);
    const body = element('div','',article);
    element('h1',titleOf(entry),body);
    const paragraphs = entry.text.split('\n\n');
    let first = 0;
    function gallery(start,end) {
      const group = element('div','',body,'photos');
      if (entry.photoBreaks) group.classList.add('pair');
      entry.photos.slice(start,end).forEach((src,offset) => {
        const i = start + offset;
        const btn = element('button','',group);
        const img = element('img','',btn);
        img.alt = entry.captions?.[i] || entry.day + ' 照片 ' + (i+1);
        img.loading = 'lazy';
        img.src = src;
        btn.onclick = () => {
          const full = $('light').querySelector('img');
          full.src = src;
          full.alt = img.alt;
          $('light').showModal();
        };
      });
    }
    paragraphs.forEach((paragraph,index) => {
      if (paragraph) element('p',paragraph,body);
      if (entry.photoBreaks?.includes(index+1)) {
        gallery(first,first+2);
        first += 2;
      }
    });
    if (first < entry.photos.length) gallery(first,entry.photos.length);
    const actions = element('div','',body,'actions');
    element('button','制作分享卡片 ↗',actions).onclick = () => showCard(entry);
    const link = element('button','复制链接',actions);
    link.onclick = async () => {
      const url = new URL(notePath(entry.id),location.href).href;
      try { await navigator.clipboard.writeText(url); link.textContent = '已复制'; }
      catch { prompt('复制手记链接',url); }
    };
}
function openLegacyLink() {
  const old = entries.find(e => '#' + e.id === location.hash);
  if (old) location.replace(notePath(old.id));
  return Boolean(old);
}
if (!reading) {
  $('search').oninput = render;
  window.addEventListener('hashchange',openLegacyLink);
  initEditor();
}
fetch('journal.json',{cache:'no-cache'}).then(r => r.json()).then(data => {
  entries = data;
  if (reading) readNote();
  else if (!openLegacyLink()) render();
}).catch(() => feed.textContent = '手记暂时无法读取，请刷新重试。');

function initEditor() {
  $('day').value = localDay;
  $('write').onclick = () => editor.showModal();
  editor.onclose = () => $('token').value = '';
  function thumbnails() {
    $('thumbs').replaceChildren();
    photos.forEach((src,i) => {
      const btn = element('button','',$('thumbs'));
      btn.type = 'button';
      element('img','',btn).src = src;
      element('span','移除 ×',btn);
      btn.onclick = () => {
        if (!publishing) { photos.splice(i,1); thumbnails(); }
      };
    });
  }
  $('files').onchange = async event => {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length + photos.length > 9) {
      $('status').textContent = '最多添加 9 张照片。';
      return;
    }
    processing = true;
    $('files').disabled = $('publish').disabled = true;
    $('status').textContent = '正在处理照片…';
    try {
      for (const file of files) {
        const img = await createImageBitmap(file);
        const scale = Math.min(1,1800/Math.max(img.width,img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1,Math.round(img.width*scale));
        c.height = Math.max(1,Math.round(img.height*scale));
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'white';
        ctx.fillRect(0,0,c.width,c.height);
        ctx.drawImage(img,0,0,c.width,c.height);
        img.close();
        photos.push(c.toDataURL('image/jpeg',.86));
        thumbnails();
      }
      $('status').textContent = '';
    } catch { $('status').textContent = '照片读取失败，请换用 JPG 或 PNG。'; }
    finally { processing = false; $('files').disabled = $('publish').disabled = false; }
  };
  function draft() {
    const text = $('words').value.trim();
    if (!text && !photos.length) {
      $('status').textContent = '先写几句话，或选一张照片。';
      return;
    }
    return {day:$('day').value || localDay, place:$('place').value.trim(), text, photos:[...photos]};
  }
  $('preview').onclick = () => { const e = draft(); if (e) showCard(e); };

  // Make photos and the updated timeline visible together, without overwriting concurrent edits.
  async function commitEntry(entry, token) {
    async function github(path, data, method = data ? 'POST' : 'GET') {
      const response = await fetch(api + path, {
        method, cache:'no-store', redirect:'error',
        headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
        body:data ? JSON.stringify(data) : undefined
      });
      if (!response.ok) {
        if ([409,422].includes(response.status)) throw Error('仓库有更新或提交被拒，请检查后重试。');
        throw Error('GitHub 请求失败（'+response.status+'），请检查令牌和仓库写入权限。');
      }
      return response.json();
    }
    const base = await github('commits/main');
    const source = await github('contents/journal.json?ref='+base.sha);
    if (source.encoding !== 'base64') throw Error('手记索引过大，需先拆分归档。');
    const list = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(source.content),c=>c.charCodeAt(0))));
    const id = 'note-'+crypto.randomUUID();
    const tree = [], paths = [];
    for (const [i,url] of entry.photos.entries()) {
      const path = 'journal/'+id+'-'+i+'.jpg';
      const blob = await github('git/blobs',{content:url.split(',')[1],encoding:'base64'});
      paths.push(path);
      tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
    }
    list.unshift({...entry,id,photos:paths});
    list.sort((a,b)=>b.day.localeCompare(a.day));
    tree.push({path:'journal.json',mode:'100644',type:'blob',content:JSON.stringify(list,null,2)+'\n'});
    const next = await github('git/trees',{base_tree:base.commit.tree.sha,tree});
    const commit = await github('git/commits',{message:'新增手记 · '+entry.day,tree:next.sha,parents:[base.sha]});
    await github('git/refs/heads/main',{sha:commit.sha,force:false},'PATCH');
  }
  $('draft').onsubmit = async event => {
    event.preventDefault();
    const entry = draft();
    if (!entry || processing || publishing) return;
    const token = $('token').value.trim();
    $('token').value = '';
    publishing = true;
    const inputs = [...$('draft').querySelectorAll('input,textarea,button')];
    inputs.forEach(node => node.disabled = true);
    $('status').textContent = '正在发布，请稍候…';
    try {
      await commitEntry(entry,token);
      photos = [];
      thumbnails();
      $('words').value = $('place').value = '';
      $('day').value = localDay;
      $('status').textContent = '已提交到 GitHub，网站部署后刷新即可看到。';
    } catch (e) {
      $('status').textContent = e instanceof TypeError ? '网络异常，请先检查仓库是否已收到提交，再重试。' : e.message;
    } finally {
      publishing = false;
      inputs.forEach(node => node.disabled = false);
    }
  };

}

const canvas = poster.querySelector('canvas'), ctx = canvas.getContext('2d');
let current, dark = false, cardFile, version = 0;
async function showCard(entry) {
  const request = ++version;
  current = entry;
  if (!poster.open) poster.showModal();
  $('save').removeAttribute('href');
  $('share').disabled = true;
  $('hint').textContent = '';
  const ink = dark ? '#fff9ee' : '#191914';
  ctx.fillStyle = dark ? '#191914' : '#faf7ee';
  ctx.fillRect(0,0,1080,1440);
  ctx.fillStyle = '#ffc800';
  ctx.fillRect(76,85,48,48);
  ctx.fillStyle = ink;
  ctx.font = 'bold 32px monospace';
  ctx.fillText('YIBO   /   JOURNAL',146,120);
  ctx.textAlign = 'right';
  ctx.fillText(entry.day.replaceAll('-','.'),1004,120);
  ctx.textAlign = 'left';
  let y = 262;
  if (entry.photos.length) {
    const img = new Image();
    img.src = entry.photos[0];
    try {
      await img.decode();
      if (request !== version) return;
      const h = entry.text ? 596 : 1000;
      const scale = Math.max(928/img.width,h/img.height);
      const w0 = 928/scale, h0 = h/scale;
      if (entry.title) {
        const width = h * img.width / img.height;
        ctx.drawImage(img,76,190,width,h);
        ctx.font = 'bold 64px serif';
        ctx.fillText(entry.title,108+width,495,884-width);
        ctx.fillStyle = '#ffc800';
        ctx.fillRect(108+width,542,90,9);
        ctx.fillStyle = ink;
      } else {
        ctx.drawImage(img,(img.width-w0)/2,(img.height-h0)/2,w0,h0,76,190,928,h);
      }
      y = 878;
    } catch {
      if (request !== version) return;
      $('hint').textContent = '照片未能载入，请重试。';
      return;
    }
  }
  const copy = entry.excerpt || entry.text;
  ctx.font = (copy.length < 50 ? '54' : '43')+'px serif';
  const lines = [];
  for (const paragraph of copy.split('\n')) {
    let line = '';
    for (const char of paragraph) {
      if (ctx.measureText(line+char).width > 920) { lines.push(line); line = ''; }
      line += char;
    }
    lines.push(line);
  }
  const count = Math.floor((1210-y)/78)+1;
  if (lines.length > count) {
    lines[count-1] = Array.from(lines[count-1]).slice(0,-1).join('')+'…';
    $('hint').textContent = '卡片展示摘录，全文可通过手记链接分享。';
  }
  lines.slice(0,count).forEach((line,i)=>ctx.fillText(line,76,y+i*78,928));
  ctx.fillRect(76,1280,928,2);
  ctx.font = '32px serif';
  ctx.fillText('赵艺博　/　个人手记',76,1352);
  ctx.textAlign = 'right';
  ctx.fillText(entry.place || 'FILM ARCHIVE',1004,1352,535);
  ctx.textAlign = 'left';
  canvas.toBlob(blob => {
    if (request !== version) return;
    if (!blob) { $('hint').textContent = '图片生成失败。'; return; }
    if (cardFile) URL.revokeObjectURL(cardFile.url);
    cardFile = {file:new File([blob],'Journal-'+entry.day+'.png',{type:'image/png'}),url:URL.createObjectURL(blob)};
    $('save').href = cardFile.url;
    $('share').disabled = false;
  });
}
$('style').onclick = () => { dark = !dark; showCard(current); };
$('share').onclick = async () => {
  const data = {files:[cardFile.file]};
  try {
    if (navigator.canShare?.(data)) await navigator.share(data);
    else $('save').click();
  } catch (e) { if (e.name !== 'AbortError') $('save').click(); }
};

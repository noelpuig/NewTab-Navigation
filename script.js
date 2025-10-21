/*
  script.js
  - Parses the simple indentation-based text file embedded in index.html
  - Builds an in-memory tree of shortcuts with (title, url, key, children)
  - Renders the current level as clickable cards showing title + a small hostname
  - Handles keyboard navigation: press keys to traverse nodes (e.g., S -> O -> E)
  - Backspace/Escape go up one level
*/

// Parse the raw text into a tree structure.
// The text lines use optional leading "|--->" tokens to indicate depth.
// Each meaningful line has: <url> <Title words...> <key>
// We return an array of top-level nodes.
function parseLines(text){
  const lines = text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  const root = [];
  // stack stores nodes representing each depth; the top's `node` will be the parent
  const stack = [{indent:-1, node:{children:root}}];

  for(const line of lines){
    // skip header line if present
    if(/^Link Name Key/i.test(line)) continue;

    // count indentation tokens ("|--->") to decide depth
    const match = line.match(/^(\|--->\s*)*/);
    const prefix = match ? match[0] : '';
    const depth = prefix ? (prefix.match(/\|--->/g)||[]).length : 0;

    // remove the visual prefix and split the rest
    const trimmed = line.replace(/^(\|--->\s*)*/, '').trim();
    const parts = trimmed.split(/\s+/);
    if(parts.length<2) continue;

    const key = parts[parts.length-1];
    const url = parts[0];
    const title = parts.slice(1, parts.length-1).join(' ');

    const node = {title, url, key: key.toLowerCase(), children:[]};

    // attach node to the correct parent based on depth
    while(stack.length && stack[stack.length-1].indent>=depth) stack.pop();
    const parent = stack[stack.length-1].node;
    // set parent reference so children can fallback to parent's icon
    node.parent = parent === undefined ? null : parent;
    parent.children.push(node);
    stack.push({indent:depth, node:node});
  }
  return root;
}


// Create a clickable card DOM element for a node.
// IMPORTANT: we do NOT show the full URL text on the card. For a small hint
// we display only the hostname (e.g., "instagram.com") so the URL is not exposed.
function createCard(node){
  const el = document.createElement('div');
  el.className = 'card';
  el.tabIndex = 0; // make focusable

  // icon box
  const iconWrap = document.createElement('div');
  iconWrap.className = 'icon';
  const img = document.createElement('img');
  img.alt = node.title;
  // Prepare candidate icon names starting from node, then walk ancestors
  const candidates = [];
  let p = node;
  // only add candidates for ancestors that have a title (skip sentinel/root objects)
  while(p){
    if(p.title) candidates.push(`./icons/${sanitizeIconName(p.title)}.png`);
    p = p.parent;
  }

  // Try loading candidates in order; if none load, hide the image
  function tryLoadIcon(imgEl, list, idx){
    if(idx>=list.length){ imgEl.style.display='none'; return; }
    imgEl.onerror = ()=> tryLoadIcon(imgEl, list, idx+1);
    imgEl.src = list[idx];
  }
  tryLoadIcon(img, candidates, 0);
  iconWrap.appendChild(img);

  // meta: only the title (we intentionally do not show the URL)
  const meta = document.createElement('div');
  meta.className='meta';
  const title = document.createElement('div');
  title.className='title'; title.textContent = node.title;
  meta.appendChild(title);

  // the visual key hint on the right
  const controls = document.createElement('div'); controls.className='controls';
  const hint = document.createElement('div'); hint.className='keyhint'; hint.textContent = (node.key||'').toUpperCase();
  controls.appendChild(hint);

  el.appendChild(iconWrap); el.appendChild(meta); el.appendChild(controls);
  // cards are informational only; no click/open behavior
  el.dataset.key = node.key || '';
  el.dataset.url = node.url || '';
  el._node = node;
  return el;
}

// sanitize a title to a filename-like icon name
function sanitizeIconName(name){
  return name.replace(/[^a-z0-9]/gi,'').replace(/\s+/g,'');
}

// Extract hostname from a full URL string. If parsing fails, return empty string.
function extractHostname(url){
  try{
    // ensure the url has a protocol; if missing, add http:// before parsing
    const u = url.match(/^https?:\/\//i) ? new URL(url) : new URL('http://'+url);
    return u.hostname.replace(/^www\./,'');
  }catch(e){ return ''; }
}

// Render the provided nodes into the grid container.
function renderLevel(nodes, container){
  container.innerHTML='';
  if(!nodes || nodes.length===0){
    const e = document.createElement('div'); e.className='empty'; e.textContent='No shortcuts here.'; container.appendChild(e); return;
  }
  for(const n of nodes){
    const card = createCard(n);
    container.appendChild(card);
  }
}


// Show redirect message with breadcrumb path before navigating
function showRedirectMessage(finalNode, keySequence, treeRoot){
  // Build the path string
  let pathParts = [];
  let nodePointer = {children: treeRoot};
  for(const k of keySequence){
    const found = (nodePointer.children||[]).find(n=>n.key===k);
    if(!found) break;
    pathParts.push(found.title);
    nodePointer = found;
  }
  pathParts.push(finalNode.title);
  const pathString = pathParts.join(' > ');
  
  // Replace page content with redirect message
  document.body.innerHTML = `
    <div class="redirect-screen">
      <h1 class="redirect-message">You are getting redirected to ${pathString}...</h1>
    </div>
  `;
  
  // Redirect after 1.5 seconds
  setTimeout(() => {
    window.open(finalNode.url, '_self');
  }, 1500);
}

// Navigator manages the current level and keyboard-driven traversal.
function makeNavigator(tree, gridEl, crumbsEl){
  let currentNodes = tree; // nodes visible at current level
  let sequence = [];       // pressed keys sequence to reach current level
  let selectedIndex = -1;  // reserved for future focus management

  // update grid and crumbs
  function update(){
    renderLevel(currentNodes, gridEl);
    updateCrumbs();
    selectedIndex = -1;
  }

  // show simple breadcrumbs for the pressed sequence
  function updateCrumbs(){
    crumbsEl.innerHTML='';
    let nodePointer = {children: tree};
    for(const k of sequence){
      const found = (nodePointer.children||[]).find(n=>n.key===k);
      if(!found) break;
      const c = document.createElement('div'); c.className='crumb'; c.textContent=`${found.title} (${found.key})`; crumbsEl.appendChild(c);
      nodePointer = found;
    }
  }

  // handle a single character key: traverse to matching child if any
  function handleKey(ch){
    ch = ch.toLowerCase();
    const match = (currentNodes||[]).find(n=>n.key===ch);
    if(match){
      sequence.push(ch);
      if(match.children && match.children.length>0){
        currentNodes = match.children;
        update();
      } else if(match.url){
        // final node: show redirect message then open link
        showRedirectMessage(match, sequence, tree);
      }
      return true;
    }
    return false;
  }

  // global keyboard listener: letters traverse, Backspace/Escape go up
  document.addEventListener('keydown', (ev)=>{
    // ignore when modifier keys are pressed to avoid conflicts
    if(ev.key.length===1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey){
      handleKey(ev.key);
    } else if(ev.key==='Backspace' || ev.key==='Escape'){
      // pop one level up
      sequence.pop();
      let nodePointer = {children: tree};
      for(const k of sequence){
        const f = (nodePointer.children||[]).find(n=>n.key===k);
        if(!f) break; nodePointer = f;
      }
      currentNodes = nodePointer.children || [];
      update();
    }
  });

  return {update};
}

// Start a lightweight clock that updates minutes and date.
function startClock(timeEl,dateEl){
  function tick(){
    const d = new Date();
    const hh = d.getHours().toString().padStart(2,'0');
    const mm = d.getMinutes().toString().padStart(2,'0');
    timeEl.textContent = `${hh}:${mm}`;
    dateEl.textContent = d.toDateString();
  }
  tick(); setInterval(tick, 1000*30);
}

// Bootstrap: read embedded text, build tree, start UI
document.addEventListener('DOMContentLoaded', ()=>{
  const raw = document.getElementById('rawtxt').textContent;
  const tree = parseLines(raw);
  // debug: show parsed structure in console to help diagnose rendering issues
  console.log('Parsed shortcuts tree:', tree);
  const grid = document.getElementById('grid');
  const crumbs = document.getElementById('crumbs');
  if(!tree || tree.length===0){
    grid.innerHTML = '<div class="empty">No shortcuts parsed — check `Y3S1.txt` format or the embedded block.</div>';
    console.warn('No nodes parsed from rawtxt. Make sure the embedded text follows: URL Title key per line.');
    startClock(document.getElementById('time'), document.getElementById('date'));
    return;
  }
  const nav = makeNavigator(tree, grid, crumbs);
  nav.update();
  startClock(document.getElementById('time'), document.getElementById('date'));

  // Try to find a wallpaper using Image() (same approach as icons) to avoid CORS issues with fetch()
  const wallpaperCandidates = ['./icons/Wallpaper.jpg', './icons/wallpaper.jpg', './icons/background.png', './icons/Background.png'];
  function setWallpaper(list, idx){
    if(idx>=list.length) {
      console.log('No wallpaper found in candidates:', list);
      return; // nothing found, keep background-color only
    }
    console.log('Trying wallpaper:', list[idx]);
    const img = new Image();
    img.onload = ()=>{
      console.log('Wallpaper loaded successfully:', list[idx]);
      document.body.style.backgroundImage = `url('${list[idx]}')`;
    };
    img.onerror = ()=>{
      console.log('Wallpaper failed to load:', list[idx]);
      setWallpaper(list, idx+1);
    };
    img.src = list[idx];
  }
  setWallpaper(wallpaperCandidates, 0);
});

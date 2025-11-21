// Wrap all initialization in DOMContentLoaded to avoid timing issues
window.addEventListener('DOMContentLoaded', function(){
  console.log('app.js loaded — initializing app');
  // ----- Utilidades e armazenamento local (localStorage) -----
  const DB_KEY = 'fp_demo_db_v1';

  function uid(prefix='id'){ return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8); }

  function loadDB(){
    const raw = localStorage.getItem(DB_KEY);
    if(!raw) {
      const demo = {users:[], reviews:[], currentUserId:null};
      // criar conta demo
      const demoUser = {id:uid('u'), username:'demo', password:'demo', name:'Usuário Demo', bio:'Gosta de comidas locais', publicInfo:{location:'Recife', favorite:'Carne de sol'}, isPublic:true, avatarText:'UD'};
      demo.users.push(demoUser);
      // sample review
      demo.reviews.push({id:uid('r'), authorId:demoUser.id, title:'Feijoada maravilhosa', content:'Feijoada bem temperada em restaurante X. Preço justo.', category:'restaurante', image:null, likes:0, likedBy:[], savedBy:[], createdAt:Date.now() - 1000*60*60*24});
      localStorage.setItem(DB_KEY, JSON.stringify(demo));
      return demo;
    }
    try{ return JSON.parse(raw); }catch(e){ console.error('DB parse error',e); localStorage.removeItem(DB_KEY); return loadDB(); }
  }
  function saveDB(db){ localStorage.setItem(DB_KEY, JSON.stringify(db)); }

  let DB = loadDB();

  // ----- Auth UI -----
  const authArea = document.getElementById('auth-area');
  const headerControls = document.getElementById('header-controls');

  function renderAuth(){
    authArea.innerHTML = '';
    headerControls.innerHTML = '';
    const cur = DB.users.find(u=>u.id===DB.currentUserId);
    if(!cur){
      // show login/register
      const html = `
        <div>
          <h3>Entrar / Registrar</h3>
          <div class="small muted">Use um usuário local (salvo no seu navegador)</div>
          <input id="login-user" placeholder="Usuário" />
          <input id="login-pass" placeholder="Senha" type="password" />
          <div class="row">
            <button id="btn-login">Entrar</button>
            <button id="btn-register" class="btn-yellow">Registrar</button>
          </div>
          <hr />
          <div class="small muted">Conta demo: <strong>demo</strong> / <strong>demo</strong></div>
        </div>
      `;
      authArea.innerHTML = html;
      document.getElementById('btn-login').onclick = doLogin;
      document.getElementById('btn-register').onclick = doRegister;
      return;
    }

    // logged in
    const html = `
      <div class="profile-header">
        <div class="avatar">${cur.avatarText||cur.name[0]||'U'}</div>
        <div>
          <div style="font-weight:700">${cur.name} <span class="muted">(@${cur.username})</span></div>
          <div class="small muted">${cur.bio||'—'}</div>
          <div style="margin-top:8px;display:flex;gap:8px">
            <button id="btn-logout">Sair</button>
            <button id="btn-edit-profile" class="btn-yellow">Editar perfil</button>
          </div>
        </div>
      </div>
    `;
    authArea.innerHTML = html;
    document.getElementById('btn-logout').onclick = ()=>{ DB.currentUserId = null; saveDB(DB); renderAll(); };
    document.getElementById('btn-edit-profile').onclick = showEditProfile;

    // small header control: quick profile button
    const quick = document.createElement('div'); quick.style.display='flex'; quick.style.alignItems='center'; quick.style.gap='8px';
    quick.innerHTML = `<a class="link" href="#" id="quick-profile">Perfil</a>`;
    headerControls.appendChild(quick);
    document.getElementById('quick-profile').onclick = (e)=>{ e.preventDefault(); document.querySelector('main').scrollIntoView({behavior:'smooth'}); }
  }

  function doLogin(){
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value;
    const found = DB.users.find(u=>u.username===user && u.password===pass);
    if(!found){ alert('Usuário ou senha inválidos.'); return; }
    DB.currentUserId = found.id; saveDB(DB); renderAll();
  }
  function doRegister(){
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value;
    if(!user || !pass){ alert('Digite usuário e senha.'); return; }
    if(DB.users.some(u=>u.username===user)){ alert('Usuário já existe. Escolha outro.'); return; }
    const u = {id:uid('u'), username:user, password:pass, name:user, bio:'', publicInfo:{}, isPublic:false, avatarText:user.slice(0,2).toUpperCase() };
    DB.users.push(u); DB.currentUserId = u.id; saveDB(DB); renderAll();
  }

  // ----- Profile edit -----
  function showEditProfile(){
    const cur = DB.users.find(u=>u.id===DB.currentUserId);
    if(!cur) return;
    const modal = document.createElement('div');
    modal.style.position='fixed'; modal.style.left=0; modal.style.top=0; modal.style.right=0; modal.style.bottom=0; modal.style.background='rgba(0,0,0,0.3)'; modal.style.display='flex'; modal.style.alignItems='center'; modal.style.justifyContent='center';
    modal.innerHTML = `
      <div class="card" style="min-width:320px;max-width:560px">
        <h3>Editar perfil</h3>
        <label>Nome</label>
        <input id="ep-name" value="${escapeHtml(cur.name)}" />
        <label>Bio</label>
        <input id="ep-bio" value="${escapeHtml(cur.bio||'')}" />
        <label>Mostrar perfil publicamente?</label>
        <select id="ep-public"><option value="true">Sim</option><option value="false">Não</option></select>
        <label>Local (visível publicamente)</label>
        <input id="ep-loc" value="${escapeHtml(cur.publicInfo.location||'')}" />
        <div style="display:flex;gap:8px;margin-top:10px;justify-content:flex-end">
          <button id="ep-cancel">Cancelar</button>
          <button id="ep-save" class="btn-yellow">Salvar</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('ep-public').value = cur.isPublic ? 'true' : 'false';
    document.getElementById('ep-cancel').onclick = ()=>modal.remove();
    document.getElementById('ep-save').onclick = ()=>{
      cur.name = document.getElementById('ep-name').value.trim() || cur.name;
      cur.bio = document.getElementById('ep-bio').value.trim();
      cur.isPublic = document.getElementById('ep-public').value==='true';
      cur.publicInfo.location = document.getElementById('ep-loc').value.trim();
      saveDB(DB); modal.remove(); renderAll();
    };
  }

  // ----- Create review -----
  const createArea = document.getElementById('create-area');
  function renderCreateBox(){
    const cur = DB.users.find(u=>u.id===DB.currentUserId);
    if(!cur){ createArea.innerHTML = '<div class="muted">Faça login para publicar reviews.</div>'; return; }
    createArea.innerHTML = `
      <label>Título</label>
      <input id="rev-title" placeholder="Nome do local/prato" />
      <label>Categoria</label>
      <select id="rev-cat"><option value="restaurante">Restaurante</option><option value="cafe">Café</option><option value="bar">Bar</option><option value="outro">Outro</option></select>
      <label>Review</label>
      <textarea id="rev-content" placeholder="Conte sua experiência..."></textarea>
      <label>Imagem (opcional)</label>
      <input id="rev-img" type="file" accept="image/*" />
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
        <button id="rev-clear">Limpar</button>
        <button id="rev-post" class="btn-yellow">Publicar</button>
      </div>
    `;
    document.getElementById('rev-post').onclick = handlePostReview;
    document.getElementById('rev-clear').onclick = ()=>{ document.getElementById('rev-title').value=''; document.getElementById('rev-content').value=''; document.getElementById('rev-img').value=null; };
  }

  function handlePostReview(){
    const cur = DB.users.find(u=>u.id===DB.currentUserId);
    if(!cur) { alert('Faça login para publicar'); return; }
    const title = document.getElementById('rev-title').value.trim();
    const content = document.getElementById('rev-content').value.trim();
    const cat = document.getElementById('rev-cat').value;
    const file = document.getElementById('rev-img').files[0];
    if(!title || !content){ alert('Título e conteúdo são obrigatórios.'); return; }
    if(file){
      const fr = new FileReader();
      fr.onload = ()=>{
        const imgData = fr.result;
        const rev = {id:uid('r'), authorId:cur.id, title, content, category:cat, image:imgData, likes:0, likedBy:[], savedBy:[], createdAt:Date.now() };
        DB.reviews.unshift(rev); saveDB(DB); renderAll();
      };
      fr.readAsDataURL(file);
    } else {
      const rev = {id:uid('r'), authorId:cur.id, title, content, category:cat, image:null, likes:0, likedBy:[], savedBy:[], createdAt:Date.now() };
      DB.reviews.unshift(rev); saveDB(DB); renderAll();
    }
  }

  // ----- Reviews list -----
  const reviewsList = document.getElementById('reviews-list');
  function renderReviews(filterText=''){
    const list = DB.reviews.slice().sort((a,b)=>b.createdAt - a.createdAt);
    reviewsList.innerHTML = '';
    if(list.length===0) { reviewsList.innerHTML = '<div class="muted">Sem reviews ainda.</div>'; return; }
    const curUser = DB.currentUserId;
    list.forEach(r=>{
      const author = DB.users.find(u=>u.id===r.authorId) || {name:'Anônimo', username:'anon'};
      // filter
      const match = [r.title, r.content, author.name, author.username, r.category].join(' ').toLowerCase().includes(filterText.toLowerCase());
      if(!match) return;
      const div = document.createElement('div'); div.className='review';
      const imgHtml = r.image ? `<img class="thumb" src="${r.image}" alt="thumb"/>` : `<div style="width:120px;height:90px;border-radius:8px;background:linear-gradient(90deg,var(--yellow),#fff);display:flex;align-items:center;justify-content:center;color:var(--purple);font-weight:700">${escapeHtml(r.title.slice(0,12))}</div>`;
      div.innerHTML = `
        <div>${imgHtml}</div>
        <div style="flex:1">
          <div style="display:flex;justify-content:space-between;align-items:flex-start">
            <div>
              <div style="font-weight:700">${escapeHtml(r.title)}</div>
              <div class="meta">por ${escapeHtml(author.name)} <span class="muted">(@${escapeHtml(author.username)}) • ${timeAgo(r.createdAt)}</span></div>
            </div>
            <div class="muted small">${escapeHtml(r.category)}</div>
          </div>
          <div style="margin-top:8px">${escapeHtml(r.content)}</div>
          <div class="actions">
            <button class="like-btn" data-id="${r.id}">❤ ${r.likes}</button>
            <button class="save-btn" data-id="${r.id}">🔖 Salvar</button>
            <a class="link" href="#" data-details="${r.id}">Ver detalhes</a>
          </div>
        </div>
      `;
      // attach handlers
      div.querySelector('.like-btn').onclick = ()=>toggleLike(r.id);
      div.querySelector('.save-btn').onclick = ()=>toggleSave(r.id);
      div.querySelector('[data-details]').onclick = (e)=>{ e.preventDefault(); showDetails(r.id); };
      reviewsList.appendChild(div);
    });
  }

  function toggleLike(reviewId){
    const rev = DB.reviews.find(r=>r.id===reviewId); if(!rev) return;
    const cur = DB.currentUserId; if(!cur){ alert('Faça login para curtir.'); return; }
    if(rev.likedBy && rev.likedBy.includes(cur)){ rev.likedBy = rev.likedBy.filter(x=>x!==cur); rev.likes = Math.max(0, rev.likes-1); }
    else { rev.likedBy = rev.likedBy||[]; rev.likedBy.push(cur); rev.likes = (rev.likes||0) + 1; }
    saveDB(DB); renderAll();
  }
  function toggleSave(reviewId){
    const rev = DB.reviews.find(r=>r.id===reviewId); if(!rev) return;
    const cur = DB.currentUserId; if(!cur){ alert('Faça login para salvar.'); return; }
    rev.savedBy = rev.savedBy||[];
    if(rev.savedBy.includes(cur)){ rev.savedBy = rev.savedBy.filter(x=>x!==cur); }
    else { rev.savedBy.push(cur); }
    saveDB(DB); renderAll();
  }

  function showDetails(id){
    const r = DB.reviews.find(x=>x.id===id); if(!r) return;
    const author = DB.users.find(u=>u.id===r.authorId) || {name:'Anônimo', username:'anon'};
    const modal = document.createElement('div');
    modal.style.position='fixed'; modal.style.left=0; modal.style.top=0; modal.style.right=0; modal.style.bottom=0; modal.style.background='rgba(0,0,0,0.35)'; modal.style.display='flex'; modal.style.alignItems='center'; modal.style.justifyContent='center';
    modal.innerHTML = `
      <div class="card" style="max-width:820px;width:92%;display:flex;gap:12px">
        <div style="flex:1">
          ${r.image ? `<img style="width:100%;height:320px;object-fit:cover;border-radius:8px" src="${r.image}"/>` : ''}
        </div>
        <div style="flex:1">
          <h3>${escapeHtml(r.title)}</h3>
          <div class="meta">por ${escapeHtml(author.name)} (@${escapeHtml(author.username)}) • ${timeAgo(r.createdAt)}</div>
          <div style="margin-top:12px">${escapeHtml(r.content)}</div>
          <div style="margin-top:14px;display:flex;gap:8px">
            <button id="d-like">❤ ${r.likes}</button>
            <button id="d-save">🔖 Salvar</button>
            <button id="d-close">Fechar</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#d-close').onclick = ()=>modal.remove();
    modal.querySelector('#d-like').onclick = ()=>{ toggleLike(r.id); modal.remove(); };
    modal.querySelector('#d-save').onclick = ()=>{ toggleSave(r.id); modal.remove(); };
  }

  // ----- Profile card and saved list -----
  const profileArea = document.getElementById('profile-area');
  const savedList = document.getElementById('saved-list');
  function renderProfile(){
    const cur = DB.users.find(u=>u.id===DB.currentUserId);
    if(!cur){ profileArea.innerHTML = '<div class="muted">Faça login para ver seu perfil</div>'; savedList.innerHTML = '<div class="muted small">Nenhum salvo ainda</div>'; return; }
    profileArea.innerHTML = `
      <div class="profile-header">
        <div class="avatar">${cur.avatarText||cur.name[0]}</div>
        <div>
          <div style="font-weight:700">${escapeHtml(cur.name)} <span class="muted">(@${escapeHtml(cur.username)})</span></div>
          <div class="small muted">${escapeHtml(cur.bio||'—')}</div>
          <div style="margin-top:6px">${cur.isPublic ? '<span class="public-badge">Público</span>' : '<span class="muted small">Privado</span>'}</div>
        </div>
      </div>
      <div style="margin-top:10px">
        <strong>Informações públicas</strong>
        <div class="small muted">Local: ${escapeHtml(cur.publicInfo.location||'—')}</div>
      </div>
    `;
    // saved
    const saved = DB.reviews.filter(r=>r.savedBy && r.savedBy.includes(cur.id));
    if(saved.length===0) savedList.innerHTML = '<div class="muted small">Nenhum salvo ainda</div>';
    else{
      savedList.innerHTML = '';
      saved.forEach(r=>{
        const el = document.createElement('div'); el.style.padding='6px 0'; el.innerHTML = `${escapeHtml(r.title)} <div class="muted small">por ${escapeHtml((DB.users.find(u=>u.id===r.authorId)||{}).name||'—')}</div>`;
        savedList.appendChild(el);
      });
    }
  }

  // ----- Search & filter -----
  document.getElementById('search-btn').onclick = ()=>{ const q = document.getElementById('search-input').value.trim(); renderReviews(q); };
  document.querySelectorAll('.pill').forEach(b=>b.onclick = (e)=>{ const cat = e.target.dataset.cat; if(!cat) { renderReviews(''); } else { renderReviews(cat); } });

  // ----- Helpers -----
  function timeAgo(ts){ const diff = Math.floor((Date.now()-ts)/1000); if(diff<60) return `${diff}s`; if(diff<3600) return `${Math.floor(diff/60)}m`; if(diff<86400) return `${Math.floor(diff/3600)}h`; return `${Math.floor(diff/86400)}d`; }
  function escapeHtml(s){ if(!s && s!=='') return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  // ----- Initial render -----
  function renderAll(){ try{ renderAuth(); renderCreateBox(); renderReviews(document.getElementById('search-input').value.trim()); renderProfile(); }catch(err){ console.error('renderAll error',err); } }
  renderAll();

  // add example: allow clicking a review link to open external google maps or website (demo)
  // The app is purposely client-only; for real production you'd replace storage with a backend.
});

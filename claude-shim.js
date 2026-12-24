/* Solicitações de ponto · camada de conexão com o Supabase
   Faz o app funcionar fora do Claude: login por e-mail com aprovação da proprietária,
   banco de dados, anexos e downloads. Não é preciso alterar este arquivo. */
(function(){
  const cfg=window.APP_CONFIG||{};
  const DONO=String(cfg.EMAIL_PROPRIETARIA||'ingridecs.120@gmail.com').toLowerCase();
  const BUCKET='anexos',T='docs';
  const css=`
  #gate{color-scheme:light;position:fixed;inset:0;z-index:99999;background:#eef1f6;display:flex;align-items:center;justify-content:center;padding:20px;font-family:'Instrument Sans',system-ui,sans-serif;color:#1d2433}
  #gate .bx{background:#fff;border-radius:14px;box-shadow:0 10px 40px rgba(31,58,104,.15);width:100%;max-width:400px;padding:28px 26px}
  #gate h1{font-family:'Sofia Sans Condensed',system-ui,sans-serif;font-weight:800;font-size:26px;margin:0 0 4px;color:#1f3a68}
  #gate p{margin:0 0 14px;font-size:14px;line-height:1.45;color:#4a5468}
  #gate label{display:block;font-size:13px;font-weight:600;margin:12px 0 4px}
  #gate input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #c9d1df;border-radius:9px;font:inherit;font-size:15px}
  #gate input:focus{outline:2px solid #1f3a68;border-color:#1f3a68}
  #gate .btn{width:100%;margin-top:18px;padding:12px;border:0;border-radius:9px;background:#1f3a68;color:#fff;font:inherit;font-weight:600;font-size:15px;cursor:pointer}
  #gate .btn:disabled{opacity:.6}
  #gate .lnk{background:none;border:0;color:#1f3a68;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer;padding:0;margin-top:14px}
  #gate .err{color:#b3261e;font-size:13px;min-height:18px;margin-top:10px}
  #gate .tabs{display:flex;gap:6px;margin:14px 0 4px;background:#eef1f6;border-radius:10px;padding:4px}
  #gate .tabs button{flex:1;border:0;background:none;padding:8px;border-radius:8px;font:inherit;font-weight:600;color:#4a5468;cursor:pointer}
  #gate .tabs button.on{background:#fff;color:#1f3a68;box-shadow:0 1px 3px rgba(0,0,0,.08)}
  #gAdmBtn{position:fixed;right:16px;bottom:16px;z-index:9000;background:#1f3a68;color:#fff;border:0;border-radius:999px;padding:11px 16px;font:600 14px 'Instrument Sans',system-ui,sans-serif;box-shadow:0 6px 20px rgba(31,58,104,.3);cursor:pointer}
  #gAdmBtn b{background:#f3c969;color:#1d2433;border-radius:999px;padding:1px 7px;margin-left:6px}
  @media(max-width:700px){#gAdmBtn{bottom:calc(72px + env(safe-area-inset-bottom));right:10px;padding:8px 12px;font-size:13px}#gAdm{padding:10px 6px}#gAdm .pn{padding:16px}#gAdm .it select{max-width:100%;width:100%}}
  #gAdm{color-scheme:light;position:fixed;inset:0;z-index:9500;background:rgba(20,30,50,.45);display:flex;justify-content:center;align-items:flex-start;padding:30px 12px;overflow:auto;font-family:'Instrument Sans',system-ui,sans-serif;color:#1d2433}
  #gAdm .pn{background:#fff;border-radius:14px;width:100%;max-width:760px;padding:22px}
  #gAdm h2{font-family:'Sofia Sans Condensed',system-ui,sans-serif;font-size:24px;margin:0 0 4px;color:#1f3a68}
  #gAdm h3{font-size:15px;margin:20px 0 8px}
  #gAdm .it{border:1px solid #dde3ec;border-radius:10px;padding:10px 12px;margin-bottom:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;font-size:14px}
  #gAdm .it small{color:#5b667a}
  #gAdm select{padding:7px;border-radius:8px;border:1px solid #c9d1df;font:inherit;font-size:13px;max-width:260px}
  #gAdm button{border:1px solid #c9d1df;background:#fff;border-radius:8px;padding:7px 11px;font:inherit;font-size:13px;cursor:pointer}
  #gAdm button.ok{background:#1f3a68;color:#fff;border-color:#1f3a68}
  #gAdm button.no{color:#b3261e;border-color:#e6b4b0}
  #gAdm .x{float:right;font-size:20px;border:0;padding:2px 8px}
  `;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let gate=null;
  function tela(html){if(!gate){gate=document.createElement('div');gate.id='gate';(document.body||document.documentElement).appendChild(gate)}gate.hidden=false;gate.innerHTML='<div class="bx">'+html+'</div>';return gate}
  const quandoPronto=f=>document.body?f():document.addEventListener('DOMContentLoaded',f);

  if(!window.supabase||!cfg.SUPABASE_URL||/SEU-PROJETO/.test(cfg.SUPABASE_URL)||/COLE_AQUI/.test(cfg.SUPABASE_KEY||'')){
    quandoPronto(()=>tela('<h1>Falta configurar</h1><p>Abra o arquivo <b>config.js</b>, cole a URL e a chave do seu projeto Supabase e envie a pasta de novo.</p>'));
    window.claude={use:()=>new Promise(()=>{})};return}

  const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
  let USER=null,ACESSO=null,liberar;
  const pronto=new Promise(r=>liberar=r);

  /* ---------- telas de acesso ---------- */
  function telaEntrar(modo='entrar',msg=''){
    tela(`<h1>Solicitações de ponto</h1><p>SEMEP · AMG</p>
      <div class="tabs"><button type="button" data-m="entrar" class="${modo==='entrar'?'on':''}">Entrar</button><button type="button" data-m="criar" class="${modo==='criar'?'on':''}">Primeiro acesso</button></div>
      <form id="gF">${modo==='criar'?'<label for="gUsu">Nome de usuário</label><input id="gUsu" autocomplete="username" required placeholder="Ex.: LUCAS HEITOR" style="text-transform:uppercase"><p style="margin:-6px 0 10px;font-size:12.5px;color:#5b667a">O seu usuário do app: primeiro e segundo nome, sem DE/DA/DOS. Cada usuário só pode ter uma conta.</p>':''}
      <label for="gEmail">E-mail</label><input id="gEmail" type="email" autocomplete="email" required>
      <label for="gSenha">${modo==='criar'?'Crie uma senha (mínimo 6 caracteres)':'Senha'}</label><input id="gSenha" type="password" autocomplete="${modo==='criar'?'new-password':'current-password'}" minlength="6" required>
      ${modo==='criar'?'<label for="gSenha2">Repita a senha</label><input id="gSenha2" type="password" autocomplete="new-password" minlength="6" required>':''}
      <button class="btn" id="gBtn">${modo==='criar'?'Pedir acesso':'Entrar'}</button><div class="err" id="gErr">${esc(msg)}</div></form>
      ${modo==='entrar'?'<p style="margin-top:14px;font-size:13px">Esqueceu a senha? Peça ao RH para resetar. A senha volta a ser <b>semep@2027</b> e o app pede uma nova no próximo acesso.</p>':'<p style="margin-top:14px;font-size:13px">Depois de pedir, o RH confere e aprova o seu acesso.</p>'}`);
    gate.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>telaEntrar(b.dataset.m));
    const f=gate.querySelector('#gF'),err=gate.querySelector('#gErr');
    gate.querySelector('#gEmail').focus();
    f.onsubmit=async e=>{e.preventDefault();err.textContent='';const b=gate.querySelector('#gBtn');
      const email=gate.querySelector('#gEmail').value.trim().toLowerCase(),senha=gate.querySelector('#gSenha').value;
      b.disabled=true;
      try{
        if(modo==='criar'){
          const usu=gate.querySelector('#gUsu').value.trim().replace(/\s+/g,' ').toUpperCase();
          if(senha!==gate.querySelector('#gSenha2').value){err.textContent='As duas senhas não são iguais.';return}
          const dona=email===String(cfg.EMAIL_PROPRIETARIA||'').toLowerCase();
          const ck=dona?{data:'ok'}:await sb.rpc('checar_usuario',{u:usu});
          if(ck.error){err.textContent=/checar_usuario|schema cache/i.test(ck.error.message)?'O banco de dados ainda não foi criado no Supabase. Rode os arquivos .sql no SQL Editor (veja o passo a passo).':'Não foi possível conferir o usuário: '+ck.error.message;return}
          if(ck.data==='nao_existe'){err.textContent='Usuário não encontrado. Use o primeiro e o segundo nome (ex.: LUCAS HEITOR). Se não souber, pergunte ao RH.';return}
          if(ck.data==='em_uso'){err.textContent='Este usuário já tem uma conta. Se for você, use a aba Entrar; se não for, fale com o RH.';return}
          const{data,error}=await sb.auth.signUp({email,password:senha,options:{data:{usuario:usu}}});
          if(error){err.textContent=/registered|exists/i.test(error.message)?'Este e-mail já tem acesso. Use a aba Entrar.':/password/i.test(error.message)?'Senha fraca. Use pelo menos 6 caracteres.':'Não foi possível criar: '+error.message;return}
          if(!data.session){err.textContent='O Supabase está pedindo confirmação de e-mail. No painel do Supabase, desligue "Confirm email" (veja o passo a passo).';return}
          const pr=dona?{data:'ok'}:await sb.rpc('pedir_acesso',{u:usu});
          if(pr.data==='em_uso'){err.textContent='Este usuário acabou de ser pedido por outra conta. Fale com o RH.';return}
          await verificar();
        }else{
          const{error}=await sb.auth.signInWithPassword({email,password:senha});
          if(error){err.textContent=/invalid/i.test(error.message)?'E-mail ou senha incorretos.':'Não foi possível entrar: '+error.message;return}
          await verificar();
        }
      }catch(x){err.textContent='Sem conexão. Tente de novo.'}finally{b.disabled=false}};
  }
  function telaEspera(texto){
    tela(`<h1>Aguardando aprovação</h1><p>${texto}</p><p>Conectado como <b>${esc(USER?.email)}</b>.</p>
      <button class="btn" id="gAtual">Verificar de novo</button><button class="lnk" id="gSair">Sair</button>`);
    gate.querySelector('#gAtual').onclick=verificar;gate.querySelector('#gSair').onclick=sair;
  }
  /* conta criada sem usuário (ou pedido antigo): pede o nome de usuário do app */
  function telaUsuario(msg=''){
    tela(`<h1>Qual é o seu usuário?</h1><p>Informe o seu nome de usuário do app (primeiro e segundo nome, ex.: LUCAS HEITOR). O pedido vai para o RH aprovar.</p>
      <form id="gF"><label for="gUsu">Nome de usuário</label><input id="gUsu" autocomplete="username" required style="text-transform:uppercase">
      <button class="btn" id="gBtn">Enviar pedido</button><div class="err" id="gErr">${esc(msg)}</div></form><p>Conectado como <b>${esc(USER?.email)}</b>.</p><button class="lnk" id="gSair">Sair</button>`);
    gate.querySelector('#gSair').onclick=sair;gate.querySelector('#gUsu').focus();
    gate.querySelector('#gF').onsubmit=async e=>{e.preventDefault();const u=gate.querySelector('#gUsu').value.trim().replace(/\s+/g,' ').toUpperCase(),err=gate.querySelector('#gErr'),b=gate.querySelector('#gBtn');b.disabled=true;
      const r=await sb.rpc('pedir_acesso',{u});b.disabled=false;
      if(r.error){err.textContent='Não foi possível: '+r.error.message;return}
      if(r.data==='nao_existe'){err.textContent='Usuário não encontrado. Confira com o RH.';return}
      if(r.data==='em_uso'){err.textContent='Este usuário já tem uma conta. Fale com o RH.';return}
      verificar()};
  }
  function telaNovaSenha(obrig){
    tela(`<h1>${obrig?'Crie uma nova senha':'Trocar senha'}</h1><p>${obrig?'Sua senha foi resetada. Escolha uma senha definitiva para os próximos acessos.':'Escolha a nova senha.'}</p>
      <form id="gF"><label for="gN1">Nova senha</label><input id="gN1" type="password" autocomplete="new-password" minlength="6" required>
      <label for="gN2">Repita a nova senha</label><input id="gN2" type="password" autocomplete="new-password" minlength="6" required>
      <button class="btn" id="gBtn">Salvar senha</button><div class="err" id="gErr"></div></form>${obrig?'':'<button class="lnk" id="gCanc">Cancelar</button>'}`);
    const err=gate.querySelector('#gErr');gate.querySelector('#gN1').focus();
    if(!obrig)gate.querySelector('#gCanc').onclick=()=>{gate.hidden=true};
    gate.querySelector('#gF').onsubmit=async e=>{e.preventDefault();const a=gate.querySelector('#gN1').value,b=gate.querySelector('#gN2').value;
      if(a.length<6){err.textContent='Use pelo menos 6 caracteres.';return}if(a==='semep@2027'){err.textContent='A nova senha não pode ser a provisória.';return}if(a!==b){err.textContent='As duas senhas não são iguais.';return}
      const bt=gate.querySelector('#gBtn');bt.disabled=true;
      const{error}=await sb.auth.updateUser({password:a});bt.disabled=false;
      if(error&&!/different from the old/i.test(error.message)){err.textContent='Não foi possível salvar: '+error.message;return}
      if(obrig){await sb.rpc('senha_trocada');verificar()}else{gate.hidden=true;toastG('Senha alterada')}};
  }
  function toastG(t){const d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1d2433;color:#fff;padding:10px 16px;border-radius:9px;z-index:99999;font:14px system-ui';document.body.appendChild(d);setTimeout(()=>d.remove(),2800)}
  async function sair(){try{await sb.auth.signOut()}catch(e){}location.reload()}

  async function verificar(){
    const{data:{session}}=await sb.auth.getSession();
    if(!session){telaEntrar();return}
    USER=session.user;const email=(USER.email||'').toLowerCase();
    let{data:a,error}=await sb.from('acessos').select('*').eq('email',email).maybeSingle();
    if(error){tela(`<h1>Erro de configuração</h1><p>O banco ainda não foi preparado. Rode o arquivo <b>banco-supabase.sql</b> no SQL Editor do Supabase.</p><p style="font-size:12px">${esc(error.message)}</p><button class="lnk" id="gSair">Sair</button>`);gate.querySelector('#gSair').onclick=sair;return}
    if(!a||(a.status==='pendente'&&!a.login&&!a.login_pedido)){const u0=USER.user_metadata?.usuario;
      if(u0){const pr=await sb.rpc('pedir_acesso',{u:u0});if(pr.data==='ok'){const r2=await sb.from('acessos').select('*').eq('email',email).maybeSingle();a=r2.data}}
      if(!a||(!a.login&&!a.login_pedido)){telaUsuario();return}}
    if(a.status==='recusado'){tela(`<h1>Acesso não liberado</h1><p>O RH recusou este acesso. Se for um engano, fale com o RH.</p><button class="lnk" id="gSair">Sair</button>`);gate.querySelector('#gSair').onclick=sair;return}
    if(a.status!=='aprovado'||!a.login){telaEspera(a.status==='aprovado'?'Seu acesso foi aprovado, mas ainda falta vincular o seu perfil no app. Avise o RH.':`Seu pedido foi enviado com o usuário <b>${esc(a.usuario||'')}</b>. Assim que o RH aprovar, você poderá entrar.`);clearTimeout(verificar.t);verificar.t=setTimeout(verificar,20000);return}
    if(a.trocar){telaNovaSenha(true);return}
    clearTimeout(verificar.t);
    ACESSO={email,login:a.login,nome:a.nome};window.ACESSO=ACESSO;
    if(gate)gate.hidden=true;
    liberar();
    painelAdmin(email===DONO);
  }

  /* ---------- painel de acessos (proprietária aprova; RH reseta senha) ---------- */
  async function painelAdmin(dono){
    const{data:L}=await sb.from('docs').select('id,data').eq('col','logins');
    const meu=(L||[]).find(x=>x.id===ACESSO.login),rh=dono||meu?.data?.papel==='RH';
    if(!rh)return;
    const btn=document.createElement('button');btn.id='gAdmBtn';btn.type='button';btn.innerHTML='Acessos';document.body.appendChild(btn);
    let lista=[];
    async function carregar(){const{data}=await sb.from('acessos').select('*').order('criado_em',{ascending:true});lista=data||[];const p=lista.filter(x=>x.status==='pendente').length;btn.innerHTML='Acessos'+(p?`<b>${p}</b>`:'')}
    carregar();setInterval(carregar,60000);
    sb.channel('acessos').on('postgres_changes',{event:'*',schema:'public',table:'acessos'},()=>{carregar().then(()=>{if(document.getElementById('gAdm'))abrir()})}).subscribe();
    const nomeL=id=>{const x=(L||[]).find(l=>l.id===id);return x?`${x.data.nome} · ${x.data.papel}${x.id.endsWith('-rh')?' (uso diário)':''}`:id};
    const opts=sel=>'<option value="">Escolha o perfil no app…</option>'+(L||[]).filter(l=>dono||!l.data.proprietario||l.id===sel).slice().sort((a,b)=>a.data.nome.localeCompare(b.data.nome)).map(l=>`<option value="${esc(l.id)}"${l.id===sel?' selected':''}>${esc(nomeL(l.id))}</option>`).join('');
    function abrir(){
      document.getElementById('gAdm')?.remove();
      const pend=lista.filter(x=>x.status==='pendente'),apr=lista.filter(x=>x.status==='aprovado'),rec=lista.filter(x=>x.status==='recusado');
      const d=document.createElement('div');d.id='gAdm';
      d.innerHTML=`<div class="pn" role="dialog" aria-label="Acessos ao app"><button class="x" data-a="fechar" aria-label="Fechar">×</button><h2>Acessos ao app</h2>
        <p style="margin:0;color:#5b667a;font-size:14px">Confira se o e-mail é mesmo da pessoa do usuário pedido e aprove. Cada usuário do app só pode ter uma conta. A conta da proprietária só ela altera.</p>
        ${`<h3>Pedidos aguardando (${pend.length})</h3>${pend.length?pend.map(x=>`<div class="it"><div><b>${esc(x.nome||'(sem nome)')}</b><br><small>${esc(x.email)} · usuário pedido: <b>${esc(x.usuario||'—')}</b> · pediu em ${new Date(x.criado_em).toLocaleString('pt-BR')}</small></div><div style="display:flex;gap:6px;flex-wrap:wrap"><select data-sel="${esc(x.email)}">${opts(x.login_pedido||'')}</select><button class="ok" data-a="aprovar" data-e="${esc(x.email)}">Aprovar</button><button class="no" data-a="recusar" data-e="${esc(x.email)}">Recusar</button></div></div>`).join(''):'<p style="font-size:14px;color:#5b667a">Nenhum pedido aguardando.</p>'}`}
        <h3>Com acesso (${apr.length})</h3>${apr.map(x=>`<div class="it"><div><b>${esc(x.nome||x.email)}</b><br><small>${esc(x.email)} · perfil: ${esc(x.login?nomeL(x.login):'sem vínculo')}${x.trocar?' · senha resetada':''}</small></div><div style="display:flex;gap:6px;flex-wrap:wrap"><select data-sel="${esc(x.email)}">${opts(x.login)}</select>${x.email===DONO&&!dono?'<small>conta da proprietária</small>':`<button data-a="vincular" data-e="${esc(x.email)}">Salvar perfil</button><button data-a="reset" data-e="${esc(x.email)}">Resetar senha</button>`}${x.email!==DONO?`<button class="no" data-a="remover" data-e="${esc(x.email)}">Remover</button>`:''}</div></div>`).join('')}
        ${rec.length?`<h3>Recusados (${rec.length})</h3>${rec.map(x=>`<div class="it"><div><b>${esc(x.nome||x.email)}</b><br><small>${esc(x.email)}${x.usuario?' · usuário pedido: '+esc(x.usuario):''}</small></div><div style="display:flex;gap:6px"><button data-a="reabrir" data-e="${esc(x.email)}">Voltar para aguardando</button>${x.email!==DONO?`<button class="no" data-a="remover" data-e="${esc(x.email)}">Remover</button>`:''}</div></div>`).join('')}`:''}
      </div>`;
      document.body.appendChild(d);
      d.onclick=async e=>{if(e.target===d){d.remove();return}const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,em=b.dataset.e;
        if(a==='fechar'){d.remove();return}
        const selv=em?d.querySelector(`[data-sel="${CSS.escape(em)}"]`)?.value:'';
        if((a==='aprovar'||a==='vincular')&&!selv){toastG('Escolha o perfil do app antes.');return}
        if((a==='remover'||a==='reset')&&b.dataset.conf!=='1'){b.dataset.conf='1';b.textContent=a==='reset'?'Confirmar reset':'Confirmar remoção';return}
        b.disabled=true;let r;
        if(a==='aprovar'||a==='vincular')r=await sb.from('acessos').update({status:'aprovado',login:selv,decidido_em:new Date().toISOString()}).eq('email',em);
        else if(a==='recusar')r=await sb.from('acessos').update({status:'recusado',decidido_em:new Date().toISOString()}).eq('email',em);
        else if(a==='reabrir')r=await sb.from('acessos').update({status:'pendente'}).eq('email',em);
        else if(a==='reset')r=await sb.rpc('resetar_senha',{alvo:em});
        else if(a==='remover')r=await sb.rpc('remover_acesso',{alvo:em});
        if(r?.error){toastG(/outra conta/.test(r.error.message)?'Este usuário do app já está ligado a outra conta.':/proprietária/.test(r.error.message)?'A conta da proprietária só ela altera.':'Não foi possível: '+r.error.message);b.disabled=false;return}
        toastG(a==='reset'?'Senha resetada para semep@2027':'Feito');await carregar();abrir()};
    }
    btn.onclick=()=>carregar().then(abrir);
  }
  window.APPGATE={sair,trocarSenha:()=>telaNovaSenha(false)};
  sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')location.reload()});
  quandoPronto(()=>{tela('<h1>Solicitações de ponto</h1><p>Carregando…</p>');verificar().catch(()=>tela('<h1>Sem conexão</h1><p>Não foi possível falar com o servidor. Verifique a internet e recarregue a página.</p>'))});

  /* ---------- banco de dados (mesma interface usada pelo app) ---------- */
  const rid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)).replace(/-/g,'');
  const colOf=p=>p.split('/').slice(0,-1).join('/');
  const meta={fromCache:false,hasPendingWrites:false};
  const mkDoc=(id,data)=>({id,exists:data!==undefined&&data!==null,data:()=>data??undefined,metadata:meta});
  const E=(code,message)=>Object.assign(new Error(message),{code});
  const errCode=e=>/row-level security|permission|not allowed/i.test(e?.message||'')?'invalid_argument':'unavailable';
  function merge(a,b){const o={...(a||{})};for(const[k,v]of Object.entries(b||{})){if(v&&typeof v==='object'&&!Array.isArray(v)&&o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))o[k]=merge(o[k],v);else o[k]=v}return o}
  async function getDoc(path){const{data,error}=await sb.from(T).select('data').eq('path',path).maybeSingle();if(error)throw E(errCode(error),error.message);return data?data.data:null}
  async function setDoc(path,data){const id=path.split('/').pop();const{error}=await sb.from(T).upsert({path,col:colOf(path),id,data,updated_at:new Date().toISOString()});if(error)throw E(errCode(error),error.message)}
  let n=0;
  function watch(filter,cb){let t=null;const ch=sb.channel('c'+(++n)).on('postgres_changes',{event:'*',schema:'public',table:T,filter},()=>{clearTimeout(t);t=setTimeout(cb,200)}).subscribe();return()=>{try{sb.removeChannel(ch)}catch(e){}}}
  const CMP={'==':(a,b)=>a===b,'!=':(a,b)=>a!==b,'<':(a,b)=>a<b,'<=':(a,b)=>a<=b,'>':(a,b)=>a>b,'>=':(a,b)=>a>=b,'in':(a,b)=>b.includes(a),'not-in':(a,b)=>!b.includes(a),'array-contains':(a,b)=>Array.isArray(a)&&a.includes(b)};
  function docRef(path){const id=path.split('/').pop();return{id,path,
    async get(){return mkDoc(id,await getDoc(path))},
    set:d=>setDoc(path,d),
    async update(d){const cur=await getDoc(path);if(!cur)throw E('invalid_argument','documento não existe');await setDoc(path,merge(cur,d))},
    async delete(){const{error}=await sb.from(T).delete().eq('path',path);if(error)throw E(errCode(error),error.message)},
    onSnapshot(next,onErr){let on=true;const run=()=>getDoc(path).then(d=>on&&next(mkDoc(id,d))).catch(e=>onErr&&onErr(e));run();const off=watch('path=eq.'+path,run);return()=>{on=false;off()}},
    collection:sub=>colRef(path+'/'+sub),
    async acquire(){return{acquired:true}}}}
  function query(col,st){const q={
    where:(f,op,v)=>query(col,{...st,w:[...st.w,[f,op,v]]}),
    orderBy:(f,dir='asc')=>query(col,{...st,o:[f,dir]}),
    limit:l=>query(col,{...st,l}),
    async get(){const{data,error}=await sb.from(T).select('id,data').eq('col',col).limit(10000);if(error)throw E(errCode(error),error.message);
      let rows=(data||[]).map(r=>({id:r.id,d:r.data}));
      st.w.forEach(([f,op,v])=>{rows=rows.filter(r=>(CMP[op]||CMP['=='])(r.d?.[f],v))});
      if(st.o){const[f,dir]=st.o;rows.sort((a,b)=>{const x=a.d?.[f],y=b.d?.[f];if(x===y)return 0;if(x===undefined)return 1;if(y===undefined)return -1;return(x<y?-1:1)*(dir==='desc'?-1:1)})}else rows.sort((a,b)=>a.id<b.id?-1:1);
      if(st.l)rows=rows.slice(0,st.l);
      const docs=rows.map(r=>mkDoc(r.id,r.d));
      return{docs,size:docs.length,empty:!docs.length,docChanges:()=>docs.map((doc,i)=>({type:'added',doc,oldIndex:-1,newIndex:i})),metadata:meta}},
    onSnapshot(next,onErr){let on=true;const run=()=>q.get().then(s=>on&&next(s)).catch(e=>onErr&&onErr(e));run();const off=watch('col=eq.'+col,run);return()=>{on=false;off()}}};return q}
  function colRef(path){const q=query(path,{w:[],o:null,l:0});return{...q,path,doc:id=>docRef(path+'/'+(id||rid().slice(0,20))),async add(d){const r=docRef(path+'/'+rid().slice(0,20));await r.set(d);return r}}}

  /* anexos ficam numa pasta privada; o link é assinado e vale 1 hora */
  const SIG={},PEND=new Set(),PH=id=>'about:blank#anexo='+id;
  window.blobUrl=id=>{const c=SIG[id];if(c&&c.exp>Date.now())return c.url;
    if(!PEND.has(id)){PEND.add(id);sb.storage.from(BUCKET).createSignedUrl(id,3600).then(({data})=>{PEND.delete(id);if(!data?.signedUrl)return;SIG[id]={url:data.signedUrl,exp:Date.now()+3300e3};
      const ph=PH(id);document.querySelectorAll('img,a').forEach(el=>{if(el.getAttribute('src')===ph)el.setAttribute('src',data.signedUrl);if(el.getAttribute('href')===ph)el.setAttribute('href',data.signedUrl)})}).catch(()=>PEND.delete(id))}
    return PH(id)};

  const caps={
    db:{doc:docRef,collection:colRef},
    user:{id:async()=>USER?.id||'',me:async()=>({id:USER?.id||'',name:ACESSO?.nome||USER?.email||''}),canEdit:async()=>false,isOwner:async()=>false,can:async()=>true,profiles:async()=>({}),search:async()=>[]},
    assets:{async upload(blob,o={}){const type=o.type||blob.type||'application/octet-stream';const ext=(type.split('/')[1]||'bin').replace('jpeg','jpg').replace(/[^a-z0-9]/gi,'').slice(0,5);const p=rid()+'.'+ext;
        const{error}=await sb.storage.from(BUCKET).upload(p,blob,{contentType:type});if(error)throw E('upstream_error',error.message);return{id:p,url:window.blobUrl(p),sizeBytes:blob.size,contentType:type}},
      async delete(id){await sb.storage.from(BUCKET).remove([id]);return{deleted:true}},async list(){return{assets:[],usage:{}}}},
    downloads:{async save({filename,data}){const b=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return{status:'saved'}}}
  };
  window.claude={use:async name=>{await pronto;return caps[name]||null}};
})();

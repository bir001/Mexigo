/* LEGAL: Terms & Privacy text (placeholder until launch copy is published) + full-screen sheet */
const LEGAL_TERMS='Terms will be published before launch.';
const LEGAL_PRIVACY='Privacy Policy will be published before launch.';
function openLegal(kind){
  const priv=kind==='privacy',title=priv?'Privacy Policy':'Terms',body=priv?LEGAL_PRIVACY:LEGAL_TERMS;
  let el=document.getElementById('mxlegal');
  if(!el){el=document.createElement('div');el.id='mxlegal';el.className='mxlegal';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el)}
  el.innerHTML=`<div class="mxlegal-bar"><button class="ib" onclick="closeLegal()" aria-label="Back">${I('back',20)}</button><h3>${title}</h3></div><div class="mxlegal-body"><p>${esc(body)}</p></div>`;
  el.classList.add('open');
}
function closeLegal(){const el=document.getElementById('mxlegal');if(el)el.classList.remove('open')}

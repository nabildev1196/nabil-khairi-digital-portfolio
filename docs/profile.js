document.getElementById('year').textContent=new Date().getFullYear();
document.getElementById('copy-email').addEventListener('click',async()=>{const status=document.getElementById('copy-status');try{await navigator.clipboard.writeText('nabilhasan100@gmail.com');status.textContent='Copied!';}catch{status.textContent='Please select and copy the email above.';}});

// Pick the section under the reading line, including when two sections
// are visible or the highlights panel changes height.
const sections = Array.from(document.querySelectorAll('main section[id]'));
const links = document.querySelectorAll('nav a, .rail a');
let currentSection;
let pendingFrame = false;

function syncNavigation() {
  pendingFrame = false;
  const marker = Math.max(140, Math.min(280, window.innerHeight * 0.3));
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  const section = atEnd
    ? sections[sections.length - 1]
    : sections.find(item => item.getBoundingClientRect().bottom > marker);
  if (!section || currentSection === section) return;

  currentSection = section;
  links.forEach(link => {
    const active = link.hash === '#' + section.id;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function scheduleNavigation() {
  if (pendingFrame) return;
  pendingFrame = true;
  window.requestAnimationFrame(syncNavigation);
}

window.addEventListener('scroll', scheduleNavigation, {passive:true});
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('pageshow', scheduleNavigation);
document.querySelector('.figures-details')?.addEventListener('toggle', scheduleNavigation);
syncNavigation();

const motionButton=document.getElementById('motion-toggle');
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(paused){document.body.classList.toggle('motion-paused',paused);motionButton.setAttribute('aria-pressed',String(paused));motionButton.textContent=motionPreference.matches?'Reduced motion enabled':paused?'Resume animation':'Pause animation';motionButton.disabled=motionPreference.matches;}
setMotion(motionPreference.matches);
motionButton.addEventListener('click',()=>setMotion(!document.body.classList.contains('motion-paused')));
motionPreference.addEventListener('change',()=>setMotion(motionPreference.matches));

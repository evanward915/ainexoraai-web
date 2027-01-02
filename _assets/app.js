const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const models = [
  ['AMD Ryzen 9 9950X',42120,2270,649,170],
  ['Intel Core i9-14900K',39920,2310,549,210],
  ['AMD Ryzen 9 9900X',32560,2210,449,120],
  ['Intel Core i7-14700K',34670,2170,389,185],
  ['AMD Ryzen 7 9800X3D',24110,2190,479,115],
  ['Intel Core i5-14600K',23980,2030,279,135],
  ['AMD Ryzen 7 9700X',22840,2240,329,75],
  ['Intel Core i5-14400F',16120,1740,169,90],
  ['AMD Ryzen 5 9600X',17350,2180,239,70],
  ['Intel Core i3-14100',9250,1790,129,60],
  ['AMD Ryzen 5 7600',14580,1880,179,73],
  ['Intel Core i7-13700K',29840,2060,329,170]
].map(([name,multi,single,price,watts]) => ({
  name,multi,single,price,watts,id:name.split(' ').pop(),value:multi/price,power:multi/watts
}));
const units = {multi:'Multi-core points',single:'Single-core points',value:'Multi-core points per dollar',power:'Multi-core points per watt'};
const format = n => n.toLocaleString('en-US',{maximumFractionDigits:1});
const match = (model,q) => q.trim().toLowerCase().split(/\s+/).every(word => model.name.toLowerCase().includes(word));
const toggle = $('#toggle');
function menu(open){
  toggle.setAttribute('aria-expanded',open);
  $('#menu').classList.toggle('open',open);
}
toggle.onclick = () => menu(!$('#menu').classList.contains('open'));
document.addEventListener('click',e => {
  if(!toggle.contains(e.target)) menu(false);
  if($('#matches') && !e.target.closest('.finder')) $('#matches').hidden=true;
});
document.addEventListener('keydown',e => {
  if(e.key==='Escape'){
    menu(false);
    if($('#matches')) $('#matches').hidden=true;
  }
});
const finder = $('.finder input');
if(finder){
  const box = $('#matches');
  finder.oninput = finder.onfocus = () => {
    const found = models.filter(m=>match(m,finder.value));
    box.innerHTML = found.slice(0,5).map(m=>`<a href="explore.html?q=${encodeURIComponent(m.id)}">${m.name}</a>`).join('') || '<p>No matching models</p>';
    box.hidden = !finder.value.trim();
  };
  const form = $('#energy');
  form.onsubmit = e => e.preventDefault();
  form.oninput = () => {
    const [watts,hours,rate] = [...form.querySelectorAll('input')].map(i=>i.valueAsNumber);
    const annual = watts*hours*365/1000;
    $('output').textContent = form.checkValidity() ? `$${(annual*rate).toFixed(2)} per year · ${format(annual)} kWh` : 'Enter valid amounts, with 0–24 hours per day.';
  };
  form.oninput();
}
$$('details').forEach(item => item.addEventListener('toggle', () => {
  if(item.open) $$('details[open]').forEach(other => {
    if(other!==item) other.open=false;
  });
}));
let selected = [];
try {
  const ids = JSON.parse(sessionStorage.getItem('ainexora-list') || '[]');
  selected = models.filter(m=>ids.includes(m.id)).slice(0,3);
} catch {}
function count(){
  $$('.count').forEach(el=>el.textContent=selected.length);
}
count();
const search = $('#search');
const brand = $('select');
const params = new URLSearchParams(location.search);
if(search){
  search.value = params.get('q') || '';
  brand.value = ['AMD','Intel'].includes(params.get('brand')) ? params.get('brand') : '';
  search.oninput = brand.onchange = render;
  $('#reset').onclick = () => {
    search.value = brand.value = '';
    render();
    search.focus();
  };
  $('#chosen').onclick = updateList;
  $('#ranking').onclick = updateList;
}
function updateList(event){
  const id = event.target.closest('[data-id]')?.dataset.id;
  if(!id) return;
  const item = models.find(m=>m.id===id);
  selected = selected.includes(item) ? selected.filter(m=>m!==item) : [...selected,item];
  try { sessionStorage.setItem('ainexora-list',JSON.stringify(selected.map(m=>m.id))); } catch {}
  count();
  render();
  $('#ranking [data-id="'+id+'"]')?.focus({preventScroll:true});
}
function comparison(){
  $('#chosen').innerHTML = selected.length ? selected.map(m=>`<div><strong>${m.name}</strong>
    <p>Multi-core ${format(m.multi)}<br>Single-core ${format(m.single)}<br>$${m.price} · ${m.watts} W</p>
    <button data-id="${m.id}" aria-label="Remove ${m.name}">Remove</button></div>`).join('') :
    '<p>Select up to three models below to compare scores, prices and load power.</p>';
}
let metric = 'multi';
function render(){
  const rows = models.filter(m=>!search || (match(m,search.value) && m.name.startsWith(brand.value)))
    .sort((a,b)=>b[metric]-a[metric]).slice(0,search?12:5);
  if(search){
    comparison();
    $('#results').textContent = rows.length+' of 12 models · '+selected.length+' of 3 selected';
  }
  $$('[data-metric]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.metric===metric));
  $('#unit').textContent = units[metric]+' · Higher is better · Example data';
  $('#ranking').innerHTML = rows.map((m,i)=>{
    const active = selected.includes(m);
    return `<div class="row"><div><strong>${i+1}. ${m.name}</strong><b>${format(m[metric])}</b>
      <svg aria-hidden="true" viewBox="0 0 100 2" preserveAspectRatio="none"><rect width="100" height="2" fill="#e6eef4"/><rect width="${m[metric]*100/rows[0][metric]}" height="2" fill="${m.name.startsWith('AMD')?'#008396':'#2171d8'}"/></svg></div>
      ${search?`<button data-id="${m.id}" aria-pressed="${active}" aria-label="Compare ${m.name}" ${!active && selected.length===3?'disabled':''}>${active?'Added ✓':'+ Add'}</button>`:''}</div>`;
  }).join('') || '<p>No processors match. Try another name or reset the filters.</p>';
}
function sync(){
  const hash = location.hash.slice(1);
  if(search) metric=Object.hasOwn(units,hash)?hash:'multi';
  $$('.categories a').forEach((a,i)=>a.classList.toggle('active',search?(Object.hasOwn(units,hash)?a.hash===location.hash:i===5):!!finder && !i));
  if($('#ranking')) render();
  if(search && hash==='search') search.focus();
}
$$('[data-metric]').forEach(b=>b.onclick=()=>{
  metric=b.dataset.metric;
  if(search) history.replaceState(null,'','#'+metric);
  sync();
});
window.addEventListener('hashchange',sync);
sync();

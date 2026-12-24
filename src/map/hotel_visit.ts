import { diningShot } from './hotel_motion';
import * as T from 'three/webgpu';
import type { createHomeWalker } from '../player/home_walker';
import type { createNeeds } from '../player/needs';
import { can, standingHeight, prices, type Dish, beverage, chairs, createOrders, hotelPoint, inHotel, marketAngle, menu, tableLayout } from './hotel_kaveri';
import './hotel.css';

export function hotelVisit(ui:HTMLElement, walker:ReturnType<typeof createHomeWalker>, needs:ReturnType<typeof createNeeds>) {
  const orders = createOrders();
  const root = walker.root;
  const before = new T.Vector3();
  const prompt = document.createElement('div');
  prompt.className = 'kaveri-prompt';
  prompt.hidden = true;
  prompt.innerHTML = `<div><small>HOTEL KAVERI · DESINGHU</small><b></b></div>
    <button class="chosen"></button><button>Water can · Unlimited</button>`;
  const [action,water] = prompt.querySelectorAll('button');
  const message = prompt.querySelector('b')!;
  const dialog = document.createElement('dialog');
  dialog.className = 'kaveri-menu';
  dialog.setAttribute('aria-label','Hotel Kaveri menu');
  dialog.innerHTML = `<button class="dismiss" aria-label="Close menu">×</button>
    <small>மோகனூர் · HOTEL KAVERI</small><h2>What would you like?</h2>
    <label>Where would you like to eat?<select></select></label>
    <p class="food-wait"></p><div class="dishes"></div>
    <p>Tea and coffee are available between meals.</p><div class="cups"></div>
    <button class="refill">Water from the can · Unlimited</button>
    <p class="payment-note">Payments coming soon · No charge today</p>
`;
  ui.append(prompt,dialog);
  const seats = dialog.querySelector('select')!;
  tableLayout.forEach(({seated},i)=>{
    for(let j=0;j<(seated?3:1);j++)
      seats.add(new Option('Table '+(i+1)+(seated?' · Chair '+(j+1):' · Standing'),i+','+j));
  });
  const wait = dialog.querySelector('.food-wait')!;
  const foodButtons:HTMLButtonElement[]=[];
  let visible = false, refresh = true;
  let clip: ReturnType<typeof diningShot> | undefined;
  let item: Dish|'Water'|undefined;
  let time=0, consumed=false;
  let summary='';
  let plate:T.Object3D | undefined;
  let angle=0;
  function prop(name:string) {
    return root.parent?.getObjectByName('Hotel Kaveri')?.getObjectByName(name);
  }
  function greet() {
    message.textContent = 'Vanakkam! Would you like the menu?';
    action.textContent = 'Menu · E';
  }
  function consume() {
    if (!item || consumed) return;
    consumed=true;
    if (item==='Water'||item==='Tea'||item==='Coffee') needs.drink(item);
    else needs.eat();
    const key=item==='Water'?'stamina':beverage(item)?'energy':'fullness';
    const stat=key[0].toUpperCase()+key.slice(1);
    summary=stat+' '+Math.round(needs.values[key])+'% · '+
      (item==='Water'?'Free water':'₹'+prices[item]+' · Payment coming soon');
    message.textContent=summary;
  }
  function begin(id:Dish|'Water',name:string) {
    item=id;
    consumed=false;
    time=0;
    summary='';
    plate=prop(id);
    if (plate instanceof T.Mesh) {
      plate.visible=true;
      clip=diningShot(root,plate,id,angle+Math.PI);
    }
    ui.classList.add('dining');
    message.textContent=id==='Water'?'Filling your cup…':name+' · ₹'+prices[id];
    action.textContent='Skip · E';
    water.hidden=true;
  }
  function refill() {
    if (item || !visible) return;
    dialog.close();
    before.copy(root.position);
    root.position.copy(hotelPoint(can.u,can.v+1));
    walker.stand();
    angle=marketAngle;
    root.rotation.y=angle+Math.PI;
    begin('Water','Water');
  }
  water.onclick=refill;
  dialog.querySelector<HTMLButtonElement>('.refill')!.onclick=refill;
  dialog.querySelector<HTMLButtonElement>('.dismiss')!.onclick=()=>dialog.close();

  function updateWait() {
    const left=orders.remaining();
    const label=left ? 'Next meal in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' game minutes'
      : 'One item at a time · 5 game minutes between meals';
    if (wait.textContent!==label) wait.textContent=label;
    for (const btn of foodButtons) btn.disabled=left>0;
  }
  for (const [id,name,side] of menu) {
    const drink=beverage(id);
    const button=document.createElement('button');
    button.innerHTML='<b>'+name+'</b><span>'+side+'</span><strong>₹'+prices[id]+'</strong>';
    dialog.querySelector(drink?'.cups':'.dishes')!.append(button);
    if (!drink) foodButtons.push(button);
    button.onclick=()=>{
      if (!dialog.open || !orders.order(id)) return;
      dialog.close();
      const [table,seat]=seats.value.split(',').map(Number);
      const {u,v,seated}=tableLayout[table];
      const [du,dv,turn]=chairs[seat];
      before.copy(root.position);
      root.position.copy(hotelPoint(u+du,v+(seated?dv:1.02)));
      angle=marketAngle+turn;
      if (seated) {
        root.rotation.y=angle;
        walker.pose('sit',root.position.x,root.position.z,0);
      } else {
        walker.stand();
        root.rotation.y=marketAngle+Math.PI;
      }
      plate=prop(id);
      if (plate) {
        plate.position.set(u+.21*du,seated?.79:standingHeight,v+(seated?.14*dv:.26));
        plate.rotation.y=turn;
        plate.visible=true;
      }
      begin(id,name);
    };
  }
  function finish(cancel=false) {
    if (!item) return;
    if (!cancel) consume();
    clip?.dispose();
    clip=undefined;
    item=undefined;
    water.hidden=false;
    if (plate) plate.visible=false;
    plate=undefined;
    orders.finish();
    ui.classList.remove('dining');
    root.position.copy(before);
    root.rotation.y=0;
    walker.stand();
    greet();
    if (summary) message.textContent=summary;
    refresh=true;
  }
  function interact() {
    if (!visible || dialog.open) return;
    if (item) return finish();
    updateWait();
    dialog.showModal();
  }
  action.onclick=interact;
  function close() {
    finish(true);
    if (dialog.open) dialog.close();
    visible=false;
    prompt.hidden=true;
    ui.classList.remove('at-kaveri');
  }
  function update(dt:number) {
    if (item) {
      time+=dt;
      clip?.pose(Math.min(time,clip.duration));
      if (time>=(clip?.consumeAt ?? 1.2)) consume();
      else if (item==='Water' && time>=.94) message.textContent='Drinking water…';
      if (time>=(clip?.duration ?? 2)) finish();
      return;
    }
    if (!inHotel(root.position.x,root.position.z)) {
      if (visible) close();
      return;
    }
    if (!visible) {
      visible=true;
      prompt.hidden=false;
      ui.classList.add('at-kaveri');
      greet();
    }
    if (dialog.open) updateWait();
  }
  return {update,close,interact,get near(){return visible;},get open(){return dialog.open;},
    get standing(){return !!item && item!=='Water' && plate?.position.y===standingHeight;},get eating(){return !!item;},get angle(){return angle;},
    get activity(){return !item ? undefined : item==='Water'||beverage(item) ? 'drinking' as const : 'eating' as const;},
    get zoom(){return clip ? T.MathUtils.smoothstep(time,0,.55)*(1-T.MathUtils.smoothstep(time,clip.duration-.45,clip.duration)) : 0;},
    needsFrame(){ const value=refresh; refresh=false; return value; }};
}

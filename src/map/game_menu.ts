import { readProfile, saveProfile, week, type Profile } from '../player/profile';
import './game_menu.css';

export type Screen = 'menu' | 'settings' | 'house' | 'map' | 'station' | 'bus-stand' | 'village';

export function createGameMenu(
  mount: HTMLElement,
  navigate: (screen: Screen) => void,
  scenery: HTMLInputElement,
  changeProfile: (profile: Profile) => void,
) {
  const root = document.createElement('section');
  root.className = 'game-menu';
  root.setAttribute('aria-label', 'Main menu');
  root.innerHTML = `
    <div class="menu-sheet">
      <div class="menu-title">
        <span lang="ta">ஊர்</span>
        <h1>OORU</h1>
        <div>Chapter Mohanur</div>
      </div>
      <div class="menu-choices">
        <div class="ant" aria-hidden="true">
          <svg viewBox="0 0 48 58" width="42" height="51">
            <g stroke="#371f16" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 14 15 5 9 4M27 14 33 5 39 4"/>
              <path class="legs-a" d="M23 26 11 21 6 13M24 28 37 27 43 31M23 31 11 36 6 46"/>
              <path class="legs-b" d="M25 26 37 21 42 13M24 28 11 27 5 31M25 31 37 36 42 46"/>
              <g fill="#9f3920">
                <ellipse cx="24" cy="43" rx="9" ry="11"/>
                <ellipse cx="24" cy="28" rx="6" ry="7"/>
                <ellipse cx="24" cy="16" rx="9" ry="8"/>
              </g>
              <path d="M16 41Q24 45 32 41M17 47Q24 51 31 47"/>
            </g>
            <g fill="#fff8db"><circle cx="19" cy="14" r="3"/><circle cx="29" cy="14" r="3"/></g>
            <g fill="#261810"><circle cx="19" cy="13" r="1.7"/><circle cx="29" cy="13" r="1.7"/></g>
          </svg>
        </div>
        <button>Enter</button><button>Settings</button><button>Map</button>
      </div>
      <div class="menu-settings" hidden>
        <h2>Settings</h2>
        <label><input type="checkbox"/> Show illustrative map scenery</label>
        <form>
          <fieldset>
            <legend>Player</legend>
            <label>Name <input name="player" required maxlength="24" pattern=".*\\S.*" autocomplete="off"/></label>
            <label>Dress color <input name="color" type="color"/></label>
            <label>Glasses <input name="glasses" type="checkbox"/></label>
            <label>Cap <input name="cap" type="checkbox"/></label>
            <label>Watch <input name="watch" type="checkbox"/></label>
            <label>Footwear <select name="footwear">
              <option value="shoes">Shoes</option><option value="sandals">Sandals</option><option value="chappals">Chappals</option>
            </select></label>
          </fieldset>
          <p role="status"></p>
          <button type="submit" class="active">Save player</button>
        </form>
        <button class="back">Back to menu</button>
      </div>
    </div>`;
  mount.append(root);
  const choices = root.querySelector<HTMLElement>('.menu-choices')!;
  const settings = root.querySelector<HTMLElement>('.menu-settings')!;
  const check = settings.querySelector('input')!;
  const form = settings.querySelector('form')!;
  const fieldset = form.querySelector('fieldset')!;
  const message = form.querySelector('p')!;
  const save = form.querySelector('button')!;
  const back = settings.querySelector<HTMLButtonElement>('.back')!;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  let timer: number | undefined;
  function refreshProfile() {
    window.clearTimeout(timer);
    save.disabled = false;
    try {
      const p = readProfile();
      changeProfile(p);
      field('player').value = p.name;
      field('color').value = p.color;
      field('footwear').value = p.footwear;
      for (const key of ['glasses', 'cap', 'watch'] as const) field(key).checked = p[key];
      const remaining = p.unlockAt - Date.now();
      fieldset.disabled = save.hidden = remaining > 0;
      const date = new Date(remaining > 0 ? p.unlockAt : Date.now() + week).toLocaleString();
      message.textContent =
        remaining > 0
          ? 'Player saved on this device. Edit again on ' + date
          : 'Saving locks your name and appearance for 7 days, until ' + date + '.';
      if (remaining > 0) timer = window.setTimeout(refreshProfile, remaining + 1);
    } catch {
      message.textContent = 'Browser storage unavailable. Enable it to save your player.';
      save.disabled = true;
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (fieldset.disabled) return;
    try {
      saveProfile({
        name: field('player').value.trim(),
        color: field('color').value,
        cap: field('cap').checked,
        glasses: field('glasses').checked,
        watch: field('watch').checked,
        footwear: field('footwear').value as Profile['footwear'],
        unlockAt: 0,
      });
      refreshProfile();
    } catch {
      message.textContent = 'Could not save. Check browser storage and try again.';
    }
  };
  refreshProfile();
  const ant = choices.querySelector<HTMLElement>('.ant')!;
  const buttons = Array.from(choices.querySelectorAll('button'));
  const routes: Screen[] = ['house', 'settings', 'map'];
  let active = 0;
  function highlight(i: number) {
    if (active !== i) {
      ant.classList.toggle('down', i > active);
      ant.classList.add('walking');
    }
    active = i;
    ant.style.setProperty('--row', String(i));
    buttons.forEach((b, index) => b.classList.toggle('active', index === i));
  }
  ant.ontransitionend = () => ant.classList.remove('walking');
  buttons.forEach((button, i) => {
    button.onpointerenter = () => highlight(i);
    button.onfocus = () => highlight(i);
    button.onclick = () => navigate(routes[i]);
  });
  highlight(0);
  back.onclick = () => navigate('menu');
  check.onchange = () => {
    scenery.checked = check.checked;
    scenery.dispatchEvent(new Event('change'));
  };
  return {
    show(screen: Screen) {
      root.hidden = screen !== 'menu' && screen !== 'settings';
      choices.hidden = screen !== 'menu';
      settings.hidden = screen !== 'settings';
      check.checked = scenery.checked;
      if (screen === 'settings') {
        refreshProfile();
        check.focus();
      }
      if (screen === 'menu') buttons[active].focus({ preventScroll: true });
    },
    key(e: KeyboardEvent) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const next = (active + (e.key === 'ArrowUp' ? 2 : 1)) % buttons.length;
        highlight(next);
        buttons[next].focus({ preventScroll: true });
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        buttons[active].click();
      }
    },
    dispose() {
      window.clearTimeout(timer);
      root.remove();
    },
  };
}

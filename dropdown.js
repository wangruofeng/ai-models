// 统一管理单选、多选与带子控件的筛选面板。原生表单控件保留值、选项和 change 事件。
class CatalogDropdown {
  static expanded = new Set();

  static mount(scope = document) {
    for (const select of scope.querySelectorAll('select')) {
      if (select.dropdown) continue;
      const root = document.createElement('details');
      root.id = select.id + '-dropdown';
      root.dataset.dropdown = 'single';
      root.innerHTML = '<summary><span class="dropdown-value"></span></summary><div role="listbox"></div>';
      select.before(root);
      root.append(select);
      select.dropdown = new CatalogDropdown(root, select);
    }
    for (const root of scope.querySelectorAll('details[data-dropdown]')) {
      if (!root.dropdown) new CatalogDropdown(root);
    }
  }

  static sync(scope = document) {
    scope.querySelectorAll('select').forEach(select => select.dropdown.sync());
  }

  static closeOutside(target) {
    for (const dropdown of CatalogDropdown.expanded) {
      if (!dropdown.root.contains(target)) dropdown.close();
    }
  }

  constructor(root, select) {
    this.root = root;
    root.dropdown = this;
    root.classList.add('dropdown');
    this.select = select;
    this.trigger = root.querySelector(':scope > summary');
    this.trigger.classList.add('select-control');
    this.panel = this.trigger.nextElementSibling;
    this.panel.classList.add('dropdown-panel');
    this.panel.id = root.id + '-panel';
    this.trigger.setAttribute('aria-controls', this.panel.id);
    if (this.panel.showPopover) this.panel.popover = 'manual';
    this.align = () => this.position();
    this.resize = new ResizeObserver(this.align);
    if (select) {
      this.trigger.setAttribute('aria-haspopup', 'listbox');
      select.addEventListener('change', () => this.sync());
      this.sync();
    } else if (root.dataset.dropdown === 'multiple') {
      root.addEventListener('change', event => {
        const input = event.target;
        if (input.type !== 'checkbox') return;
        this.values = input.value === 'all' ? [] : this.values;
      });
    }
    root.addEventListener('toggle', () => root.open ? this.show() : this.hide());
    root.addEventListener('keydown', event => this.keydown(event));
  }

  get values() {
    return [...this.panel.querySelectorAll('input[type=checkbox]:checked:not([value=all])')].map(i => i.value);
  }

  set values(values) {
    for (const input of this.panel.querySelectorAll('input[type=checkbox]')) {
      input.checked = input.value === 'all' ? !values.length : values.includes(input.value);
    }
  }

  setLabel(element, option, text) {
    element.textContent = text;
    const src = option?.dataset.icon;
    if (!src) return;
    const image = new Image(18, 18);
    image.className = 'dropdown-icon brand-icon';
    image.alt = '';
    image.src = src;
    element.prepend(image);
  }

  sync() {
    const select = this.select;
    const option = select.selectedOptions[0];
    const name = select.getAttribute('aria-label') || document.getElementById(select.getAttribute('aria-labelledby'))?.textContent || '';
    const text = option?.label || '';
    this.setLabel(this.trigger.firstElementChild, option, select.hasAttribute('data-show-value') ? select.value : text);
    this.trigger.title = text;
    this.trigger.setAttribute('aria-label', [name, text].filter(Boolean).join(' · '));
    this.panel.setAttribute('aria-label', name);
    this.root.hidden = select.hidden;
    if (this.root.open) this.renderChoices();
  }

  renderChoices() {
    this.panel.replaceChildren(...Array.from(this.select.options, option => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'dropdown-option';
      item.tabIndex = -1;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option.selected));
      item.disabled = option.disabled;
      item.dataset.value = option.value;
      this.setLabel(item, option, option.label);
      item.onclick = () => {
        this.close(true);
        if (this.select.value === option.value) return;
        this.select.value = option.value;
        this.select.dispatchEvent(new Event('input', { bubbles: true }));
        this.select.dispatchEvent(new Event('change', { bubbles: true }));
      };
      return item;
    }));
  }

  show() {
    if (!this.root.isConnected) return;
    CatalogDropdown.closeOutside(this.root);
    CatalogDropdown.expanded.add(this);
    if (this.select) this.renderChoices();
    if (this.panel.showPopover && !this.panel.matches(':popover-open')) this.panel.showPopover();
    this.position();
    this.resize.observe(this.trigger);
    this.resize.observe(this.panel);
    const focus = this.root.dataset.dropdown !== 'panel' && this.panel.querySelector('input[type=search], [aria-selected=true]');
    if (focus) this.focusItem(focus);
  }

  close(restoreFocus = false) {
    this.root.open = false;
    this.hide();
    if (restoreFocus) this.trigger.focus({ preventScroll: true });
  }

  hide() {
    if (!CatalogDropdown.expanded.delete(this)) return;
    this.resize.disconnect();
    if (this.panel.hidePopover && this.panel.matches(':popover-open')) this.panel.hidePopover();
    for (const child of this.panel.querySelectorAll('details.dropdown[open]')) child.dropdown.close();
  }

  // 顶层弹窗不受表格、滚动容器或外层下拉的裁剪，空间不足时翻到上方。
  position() {
    if (!this.root.open) return;
    const box = this.trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop || 0;
    const bottom = top + (viewport?.height || innerHeight);
    if (!box.width || box.bottom < top || box.top > bottom) return this.close();
    const gap = 8;
    const above = box.top - top - gap * 2;
    const below = bottom - box.bottom - gap * 2;
    const panel = this.panel;
    panel.style.minWidth = box.width + 'px';
    const up = below < Math.min(panel.scrollHeight + 2, 300) && above > below;
    panel.style.setProperty('--dropdown-space', Math.max(0, up ? above : below) + 'px');
    const width = panel.offsetWidth;
    const right = document.documentElement.clientWidth - gap;
    const alignEnd = this.root.dataset.align === 'end' || box.left + width > right;
    const left = alignEnd ? box.right - width : box.left;
    panel.style.left = Math.max(gap, Math.min(left, right - width)) + 'px';
    panel.style.top = (up ? box.top - gap - panel.offsetHeight : box.bottom + gap) + 'px';
  }

  focusItem(item) {
    item.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }

  keydown(event) {
    if (event.defaultPrevented || event.isComposing) return;
    const key = event.key;
    if (key === 'Escape' && this.root.open) {
      event.preventDefault();
      this.close(true);
      return;
    }
    if (event.target.closest('.dropdown') !== this.root || event.altKey || event.ctrlKey || event.metaKey) return;
    const arrow = key === 'ArrowDown' || key === 'ArrowUp';
    if (!this.root.open) {
      if (arrow) {
        event.preventDefault();
        this.root.open = true;
      }
      return;
    }
    if (this.root.dataset.dropdown === 'panel') return;
    const search = event.target.type === 'search';
    const items = [...this.panel.querySelectorAll('.dropdown-option:enabled, input[type=checkbox]:enabled')]
      .filter(item => item.getClientRects().length);
    if (!items.length) return;
    const index = items.indexOf(event.target);
    let next;
    if (arrow) next = key === 'ArrowDown' ? (index + 1) % items.length : (index <= 0 ? items.length : index) - 1;
    else if (!search && key === 'Home') next = 0;
    else if (!search && key === 'End') next = items.length - 1;
    else if (key === 'Enter' && (search || event.target.type === 'checkbox')) {
      event.preventDefault();
      (search ? items.find(i => i.value !== 'all') : event.target)?.click();
      return;
    } else if (this.select && key.length === 1 && key !== ' ') {
      const ordered = items.slice(index + 1).concat(items.slice(0, index + 1));
      const match = ordered.find(item => item.textContent.toLowerCase().startsWith(key.toLowerCase()));
      if (match) next = items.indexOf(match);
    }
    if (next !== undefined) {
      event.preventDefault();
      this.focusItem(items[next]);
    }
  }
}

for (const type of ['pointerdown', 'focusin']) {
  document.addEventListener(type, event => CatalogDropdown.closeOutside(event.target), true);
}
function positionDropdowns() {
  for (const dropdown of CatalogDropdown.expanded) dropdown.position();
}
window.addEventListener('scroll', positionDropdowns, true);
window.addEventListener('resize', positionDropdowns);
window.visualViewport?.addEventListener('resize', positionDropdowns);

const base = "/assets/portfolio/beside/";
const groups = [
  ["一级页面", "Home", "Memories", "Voices", "Me"],
  ["新增与提取", "Add", "Videos", "Trim", "Save"],
  ["记忆项目", "Memories", "Detail", "Timeline", "Sound", "Gallery"],
  ["声音留存", "Voices", "Keepsakes", "Ask-and-Keep", "Ready", "Record", "Review"],
  ["人物档案", "Voices", "People", "Portrait", "VoiceTimeline", "Shared"],
  ["回顾与搜索", "Home", "Playing", "Search", "Results"],
  ["个人设置", "Me", "ListenBack", "Privacy"],
].map(([label, ...screens]) => ({ label, screens }));
const titles: Record<string, string> = {
  Home: "每日声音",
  Memories: "记忆项目",
  Voices: "人物与声音",
  Me: "个人中心",
  Add: "添加内容",
  Videos: "选择视频",
  Trim: "截取声音",
  Save: "存入回忆",
  Detail: "项目详情",
  Timeline: "记忆时间线",
  Sound: "声音播放",
  Gallery: "相册",
  Keepsakes: "声音留存计划",
  "Ask-and-Keep": "选择问题",
  Ready: "准备录音",
  Record: "录音",
  Review: "回听与保存",
  People: "全部人物",
  Portrait: "人物声音档案",
  VoiceTimeline: "声音时间线",
  Shared: "共同回忆",
  Playing: "正在播放",
  Search: "全局搜索",
  Results: "搜索结果",
  ListenBack: "声音回顾设置",
  Privacy: "隐私设置",
};
const pad = (n: number) => String(n).padStart(2, "0");
const mod = (n: number, length: number) => ((n % length) + length) % length;

export function initBeside(project: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => project.querySelector<T>(selector)!;
  const modal = document.querySelector<HTMLDialogElement>("#viewer")!;
  const view = <T extends HTMLElement = HTMLElement>(selector: string) => modal.querySelector<T>(selector)!;
  const viewport = view(".viewport"),
    sheet = view<HTMLImageElement>("#sheet"),
    slider = get("#slider"),
    reel = get(".reel");
  const theme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  const url = (name: string) => base + name + "-" + theme() + ".webp";
  let group = 0,
    index = 0,
    page = 0,
    ignoreClicksUntil = 0;
  const screens = () => groups[group].screens;
  const items = groups.map(({ label }, i) => {
    const tab = document.createElement("button");
    tab.textContent = label;
    tab.addEventListener("click", () => select(i));
    get(".tabs").append(tab);
    return tab;
  });

  function select(next: number, initial = 0) {
    group = next;
    index = initial;
    items.forEach((b, i) => {
      b.classList.toggle("active", i === group);
      b.setAttribute("aria-pressed", String(i === group));
    });
    reel.replaceChildren(
      ...screens().map((name, i) => {
        const b = document.createElement("button");
        b.className = "preview";
        b.setAttribute("aria-label", titles[name]);
        const frame = document.createElement("span");
        frame.className = "device";
        const img = new Image();
        img.alt = "";
        img.draggable = false;
        img.loading = "lazy";
        frame.append(img);
        b.append(frame);
        if (["Memories", "Home", "Playing"].includes(name)) {
          const mask = document.createElement("span");
          mask.className = name === "Memories" ? "mute" : "mute thumbmute";
          mask.append(
            ...Array.from({ length: name === "Memories" ? 3 : 2 }, () => document.createElement("i")),
          );
          frame.append(mask);
        }
        b.addEventListener("click", () => {
          if (Date.now() < ignoreClicksUntil) return;
          if (index === i) openScreen();
          else move(i - index);
        });
        return b;
      }),
    );
    move(0);
  }
  function move(delta: number) {
    const names = screens(),
      count = names.length;
    index = mod(index + delta, count);
    const refocus = reel.contains(document.activeElement);
    reel.querySelectorAll("button").forEach((b, i) => {
      let offset = mod(i - index, count);
      if (offset > count / 2) offset -= count;
      const far = Math.abs(offset) > 1;
      if (!far) b.querySelector("img")!.src = url(names[i]);
      b.inert = far;
      b.tabIndex = offset === 0 ? 0 : -1;
      b.style.setProperty("--offset", String(Math.max(-1.9, Math.min(1.9, offset))));
      b.style.setProperty("--zoom", offset === 0 ? "1" : far ? "0.7" : "0.835");
      b.style.setProperty("--alpha", far ? "0" : offset === 0 ? "1" : "0.86");
      b.style.setProperty("--z", far ? "0" : offset === 0 ? "4" : "2");
      b.setAttribute("aria-label", (offset === 0 ? "放大查看" : "切换到") + titles[names[i]]);
    });

    const number = document.createElement("small");
    number.textContent = pad(index + 1) + " / " + pad(count);
    get(".status").replaceChildren(number, titles[names[index]]);
    if (refocus)
      reel.querySelector<HTMLButtonElement>("button[tabindex='0']")?.focus({ preventScroll: true });
  }
  function syncTheme() {
    const mode = theme();
    project.querySelectorAll<HTMLImageElement>("[data-art]").forEach((img) => {
      const src = img.getAttribute("src")!;
      img.setAttribute("src", src.replace(/-(dark|light)\./, "-" + mode + "."));
    });
    get("#switchMode").textContent = mode === "dark" ? "切换至浅色 ◐" : "切换至深色 ◐";
    if (reel.childElementCount) move(0);
  }
  syncTheme();
  select(0);
  new MutationObserver(syncTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  get("#switchMode").onclick = () => document.querySelector<HTMLInputElement>("[data-theme-toggle]")?.click();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  project.querySelectorAll<HTMLButtonElement>("[data-goto]").forEach(
    (b) =>
      (b.onclick = () => {
        select(Number(b.dataset.goto), Number(b.dataset.pos));
        slider.focus({ preventScroll: true });
        const tabs = get(".tabs");
        const offset = parseFloat(getComputedStyle(tabs).scrollMarginTop);
        window.scrollTo({
          top: scrollY + tabs.getBoundingClientRect().top - offset,
          behavior: reduced.matches ? "instant" : "smooth",
        });
      }),
  );
  get(".previous").onclick = () => move(-1);
  get(".forward").onclick = () => move(1);
  get("#enlarge").onclick = () => openScreen();

  function zoom(on: boolean) {
    viewport.classList.toggle("zoomed", on);
    view("#zoom").textContent = on ? "适应窗口" : "放大";
    viewport.scrollTo({ left: 0, top: 0, behavior: "instant" });
  }
  function show(delta = 0) {
    const length = screens().length;
    page = mod(page + delta, length);
    zoom(false);
    const name = screens()[page];
    view(".mute").hidden = name !== "Memories";
    sheet.alt = groups[group].label + " / " + titles[name];
    sheet.src = url(name);
    view("#viewTitle").textContent = sheet.alt;
    view(".paging span").textContent = pad(page + 1) + " / " + pad(length);
  }
  function openScreen() {
    page = index;
    show();
    modal.showModal();
    view(".close").focus();
  }
  view(".close").onclick = () => modal.close();
  view("#less").onclick = () => show(-1);
  view("#more").onclick = () => show(1);
  view("#zoom").onclick = () => zoom(!viewport.classList.contains("zoomed"));
  sheet.onclick = () => {
    if (Date.now() >= ignoreClicksUntil) zoom(!viewport.classList.contains("zoomed"));
  };
  modal.onclose = () => {
    if (!sheet.hasAttribute("src")) return;
    move(page - index);
    sheet.removeAttribute("src");
  };

  function swipe(node: HTMLElement, advance: (delta: number) => void) {
    let origin: { x: number; y: number } | undefined;
    node.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0 || (node === sheet && viewport.classList.contains("zoomed"))) return;
      origin = { x: e.clientX, y: e.clientY };
    });
    node.addEventListener("pointermove", (e) => {
      if (origin && e.isPrimary && Math.abs(e.clientX - origin.x) > 12) node.setPointerCapture(e.pointerId);
    });
    node.addEventListener("pointerup", (e) => {
      if (!origin || !e.isPrimary) return;
      const dx = e.clientX - origin.x,
        dy = e.clientY - origin.y;
      origin = undefined;
      if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
        ignoreClicksUntil = Date.now() + 320;
        advance(dx < 0 ? 1 : -1);
      }
    });
    node.addEventListener("pointercancel", () => {
      origin = undefined;
    });
  }
  swipe(slider, move);
  swipe(sheet, show);
  let last = 0;
  slider.addEventListener(
    "wheel",
    (e) => {
      const delta = e.shiftKey ? e.deltaY : e.deltaX;
      if (e.ctrlKey || !delta || (!e.shiftKey && Math.abs(delta) < Math.abs(e.deltaY))) return;
      e.preventDefault();
      if (Date.now() - last > 400 && Math.abs(delta) > 4) {
        last = Date.now();
        move(Math.sign(delta));
      }
    },
    { passive: false },
  );
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    if (modal.open) {
      if (modal.classList.contains("reading")) return;
      if (!viewport.classList.contains("zoomed")) {
        e.preventDefault();
        show(delta);
      }
      return;
    }
    const rect = slider.getBoundingClientRect();
    if (
      !document.querySelector("dialog[open]") &&
      rect.top < innerHeight * 0.75 &&
      rect.bottom > innerHeight * 0.25
    ) {
      e.preventDefault();
      move(delta);
    }
  });
}

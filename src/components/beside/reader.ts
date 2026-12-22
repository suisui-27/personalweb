const manuals = {
  vi: {
    title: "Visual Identity",
    short: "VI 手册",
    pages: ["封面", "品牌理念", "标志构成", "标志组合", "品牌字体", "品牌配色", "辅助图形", "应用图标", "启动页", "首页应用", "声音留存", "封底"],
  },
  ds: {
    title: "UI Design System",
    short: "UI 手册",
    pages: ["封面", "布局网格", "字体层级", "深浅配色", "导航与图标", "声音播放", "卡片", "人物与列表", "基础控件", "界面状态", "深色界面", "浅色界面"],
  },
};
type Manual = keyof typeof manuals;
const number = (n: number) => String(n).padStart(2, "0");

export function initReader(project: HTMLElement) {
  const dialog = document.querySelector<HTMLDialogElement>("#viewer")!;
  const reader = dialog.querySelector<HTMLElement>(".reader")!;
  const get = (s: string) => reader.querySelector<HTMLElement>(s)!;
  const scroll = get(".book-scroll");
  const pages = get(".book-pages");
  const rail = get("#book-index");
  const toggle = get(".thumb-toggle");
  const zoom = get(".book-zoom");
  const mobile = matchMedia("(max-width: 760px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let book: Manual = "vi";
  let active = -1;
  let goToFooter = false;

  function highlight(i: number) {
    if (i === active) return;
    active = i;
    const thumb = rail.children[i] as HTMLElement;
    rail.querySelector("[aria-current]")?.removeAttribute("aria-current");
    thumb.setAttribute("aria-current", "page");
    get(".book-count").textContent = number(i + 1) + " / " + number(pages.childElementCount);
    if (!rail.hidden) reveal(thumb);
  }

  function reveal(thumb: HTMLElement) {
    const offset = thumb.getBoundingClientRect().top - rail.getBoundingClientRect().top;
    if (offset < 0 || offset + thumb.offsetHeight > rail.clientHeight) {
      rail.scrollTop += offset + (thumb.offsetHeight - rail.clientHeight) / 2;
    }
  }

  function setRail(visible: boolean) {
    rail.hidden = !visible;
    toggle.setAttribute("aria-expanded", String(visible));
    scroll.inert = mobile.matches && visible;
    if (visible && active >= 0) reveal(rail.children[active] as HTMLElement);
  }

  // When several sheets fit on a phone, distribute the anchors across the
  // available scroll range so the last few thumbnails have distinct targets.
  function step() {
    const last = pages.childElementCount - 1;
    const lastTop = (pages.lastElementChild as HTMLElement).offsetTop;
    return Math.max(1, Math.min(lastTop, scroll.scrollHeight - scroll.clientHeight) / last);
  }

  function track() {
    if (reader.hidden || !dialog.open) return;
    const last = pages.childElementCount - 1;
    const i = Math.round(scroll.scrollTop / step());
    highlight(Math.max(0, Math.min(last, i)));
  }

  function jump(index: number) {
    if (mobile.matches) {
      setRail(false);
      scroll.focus({ preventScroll: true });
    }
    const i = Math.max(0, Math.min(index, pages.childElementCount - 1));
    scroll.scrollTop = step() * i;
    highlight(i);
  }

  function setZoom(on: boolean, position = scroll.scrollTop / step()) {
    reader.classList.toggle("magnified", on);
    zoom.textContent = on ? "还原" : "放大";
    zoom.setAttribute("aria-pressed", String(on));
    scroll.scrollTop = position * step();
    scroll.scrollLeft = (scroll.scrollWidth - scroll.clientWidth) / 2;
  }

  function load(key: Manual) {
    book = key;
    const manual = manuals[key];
    active = -1;
    reader.classList.remove("magnified");
    get("#book-title").textContent = mobile.matches ? manual.short : "beside / " + manual.title;
    get(".other-book").textContent = key === "vi" ? "查看 UI 手册 ↗" : "查看 VI 手册 ↗";
    rail.replaceChildren();
    pages.replaceChildren();
    manual.pages.forEach((label, i) => {
      const image = new Image(1440, 960);
      image.alt = manual.short + " · " + number(i + 1) + " " + label;
      image.loading = i < 2 ? "eager" : "lazy";
      image.src = `/assets/portfolio/beside/${key}/${i + 1}.webp`;
      pages.append(image);
      const thumb = document.createElement("button");
      const preview = image.cloneNode() as HTMLImageElement;
      preview.alt = "";
      thumb.append(preview, number(i + 1) + "　" + label);
      thumb.onclick = () => jump(i);
      rail.append(thumb);
    });
    setRail(!mobile.matches);
    scroll.scrollTo(0, 0);
    rail.scrollTop = 0;
    setZoom(false);
    highlight(0);
    scroll.focus({ preventScroll: true });
  }

  project.querySelectorAll<HTMLButtonElement>("[data-book]").forEach(button => {
    button.onclick = () => {
      reader.hidden = false;
      dialog.classList.add("reading");
      dialog.setAttribute("aria-labelledby", "book-title");
      dialog.showModal();
      load(button.dataset.book as Manual);
    };
  });
  scroll.addEventListener("scroll", track, { passive: true });
  toggle.onclick = () => {
    const position = scroll.scrollTop / step();
    setRail(rail.hidden);
    scroll.scrollTop = position * step();
  };
  get(".book-body").onclick = event => {
    if (mobile.matches && event.target === get(".book-body")) setRail(false);
  };
  get(".close").onclick = () => dialog.close();
  zoom.onclick = () => {
    if (mobile.matches) setRail(false);
    setZoom(!reader.classList.contains("magnified"));
  };
  pages.onclick = event => {
    if (!(event.target instanceof HTMLImageElement)) return;
    const page = Array.from(pages.children).indexOf(event.target);
    setZoom(!reader.classList.contains("magnified"), page);
  };
  get(".other-book").onclick = () => load(book === "vi" ? "ds" : "vi");
  get(".to-cover").onclick = () => jump(0);
  get(".to-footer").onclick = () => {
    goToFooter = true;
    dialog.close();
  };
  dialog.addEventListener("cancel", event => {
    if (!reader.hidden && mobile.matches && !rail.hidden) {
      event.preventDefault();
      setRail(false);
      toggle.focus();
    }
  });
  dialog.addEventListener("keydown", event => {
    if (reader.hidden || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      jump(active + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
  dialog.addEventListener("close", () => {
    if (reader.hidden) return;
    reader.hidden = true;
    dialog.classList.remove("reading");
    dialog.setAttribute("aria-labelledby", "viewTitle");
    rail.replaceChildren();
    pages.replaceChildren();
    if (goToFooter) {
      goToFooter = false;
      const footer = project.querySelector<HTMLElement>("#project-footer")!;
      footer.focus({ preventScroll: true });
      footer.scrollIntoView({ block: "end", behavior: reduced.matches ? "instant" : "smooth" });
    }
  });
  mobile.addEventListener("change", () => {
    if (reader.hidden) return;
    get("#book-title").textContent = mobile.matches ? manuals[book].short : "beside / " + manuals[book].title;
    setRail(!mobile.matches);
  });
  let width = innerWidth;
  window.addEventListener("resize", () => {
    if (width === innerWidth) return;
    width = innerWidth;
    if (!reader.hidden && active >= 0) scroll.scrollTop = active * step();
  });
}


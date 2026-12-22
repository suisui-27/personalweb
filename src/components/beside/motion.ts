import { contour } from "./contour";

type Draw = (time: number, strength: number, focus: number) => void;
const { sin, exp } = Math;
const round = (n: number) => Math.round(n * 100) / 100;

// Each strand in the master uses M C C S. Move knots and their adjacent handles
// together so the tangents stay continuous and the ends still meet.
function ribbon(svg: SVGSVGElement): Draw {
  const strands = Array.from(svg.querySelectorAll("path"), (path) => ({
    path,
    points: path
      .getAttribute("d")!
      .match(/-?[\d.]+/g)!
      .map(Number),
  }));
  return (t, energy, focus) => {
    const left = energy * exp(-12 * (focus - 0.28) ** 2);
    const right = energy * exp(-12 * (focus - 0.77) ** 2);
    strands.forEach(({ path, points: p }, i) => {
      const lane = i / (strands.length - 1);
      const phase = t * 0.76 - lane * 1.55;
      const dx = round(13 * sin(phase) + left * 9);
      const dy = round(14 * sin(phase + 0.9) - left * 17);
      const ex = round(16 * sin(phase - 1.65) - right * 8);
      const ey = round(16 * sin(phase - 1.2) + 6 * energy);
      const rise = round(19 * sin(phase - 2.8) - right * 30);
      path.setAttribute(
        "d",
        `M${p[0]} ${p[1]} C${p[2]} ${p[3]} ${p[4] + dx} ${p[5] + dy} ${p[6] + dx} ${p[7] + dy}` +
          ` C${p[8] + dx} ${p[9] + dy} ${p[10] + ex} ${p[11] + ey} ${p[12] + ex} ${p[13] + ey}` +
          ` S${p[14]} ${p[15] + rise} ${p[16]} ${p[17]}`,
      );
    });
  };
}

function voices(svg: SVGSVGElement): Draw {
  const bars = Array.from(svg.querySelectorAll("path"))
    .filter((path) => Number(path.getAttribute("stroke-width")) < 10)
    .map((path) => {
      const [x, y, height] = path
        .getAttribute("d")!
        .match(/-?[\d.]+/g)!
        .map(Number);
      return { path, x, center: y + height / 2, height };
    });
  return (t, energy, focus) => {
    for (const { path, x, center, height } of bars) {
      const distance = Math.abs(x - 400) / 400;
      const beat = sin(3.2 * t - 12 * distance) * 0.18 + sin(5.1 * t + x / 41) * 0.09;
      const echo = energy * exp(-95 * (focus - x / 800) ** 2);
      const length = Math.min(178, height * (1 + beat) + echo * 49);
      path.setAttribute("d", `M${x} ${round(center - length / 2)}v${round(length)}`);
    }
  };
}

function vinyl(svg: SVGSVGElement): Draw {
  const grooves = svg.querySelector("g")!;
  // Concentric circles stay perfectly round. Only their reflected light moves.
  return (t) => {
    grooves.setAttribute("transform", `rotate(${round(11 * t)} 400 200)`);
  };
}

function peaks(svg: SVGSVGElement): Draw {
  const paths = Array.from(svg.querySelectorAll("path"));
  const portrait = svg.parentElement!.classList.contains("portrait");
  return (time, energy, focus) => {
    paths.forEach((path, i) => {
      path.setAttribute("d", contour(i / (paths.length - 1), portrait, time, energy, focus));
    });
  };
}

const animations = { wave: ribbon, symbol: voices, vinyl, contour: peaks };

export function initMotion(project: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const button = project.querySelector<HTMLButtonElement>("[data-motion-toggle]")!;
  const viewer = document.querySelector<HTMLDialogElement>("#viewer");
  let paused = reduced.matches;
  let frame = 0,
    last = 0;
  const scenes = Array.from(project.querySelectorAll<HTMLElement>("[data-motion]"), (el) => {
    const init = animations[el.dataset.motion as keyof typeof animations];
    const drawings = Array.from(el.querySelectorAll("svg"), init);
    const scene = { el, drawings, visible: false, time: 0, strength: 0, target: 0, focus: 0.5, x: 0.5 };
    const area = el.parentElement!;
    const respond = (e: PointerEvent) => {
      if (paused || !scene.visible || !e.isPrimary) return;
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      const y = (e.clientY - box.top) / box.height;
      scene.x = Math.max(0, Math.min(1, x));
      scene.target = x >= 0 && x <= 1 && y >= 0 && y <= 1 ? 1 : 0;
      if (e.type === "pointerdown" && scene.target) {
        scene.focus = scene.x;
        scene.strength = Math.max(scene.strength, 0.55);
      }
    };
    area.addEventListener("pointermove", respond, { passive: true });
    area.addEventListener("pointerdown", respond, { passive: true });
    for (const name of ["pointerleave", "pointercancel", "pointerup"]) {
      area.addEventListener(name, () => {
        scene.target = 0;
      });
    }
    return scene;
  });

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / 30 - 1) return;
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    const theme = document.documentElement.dataset.theme === "light" ? 1 : 0;
    for (const scene of scenes) {
      if (!scene.visible) continue;
      scene.time += dt * (scene.el.dataset.motion === "vinyl" ? 1 + 2 * scene.strength : 1);
      scene.focus += (scene.x - scene.focus) * (1 - exp(-dt * 9));
      scene.strength += (scene.target - scene.strength) * (1 - exp(-dt * (scene.target ? 4 : 2)));
      (scene.drawings[theme] ?? scene.drawings[0])(scene.time, scene.strength, scene.focus);
    }
  }

  function schedule() {
    const active = !paused && !document.hidden && !viewer?.open && scenes.some((scene) => scene.visible);
    if (active && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const scene = scenes.find((item) => item.el === entry.target)!;
      scene.visible = entry.isIntersecting;
      if (!scene.visible) scene.strength = scene.target = 0;
    }
    schedule();
  });
  scenes.forEach((scene) => observer.observe(scene.el));
  document.addEventListener("visibilitychange", schedule);
  if (viewer) new MutationObserver(schedule).observe(viewer, { attributes: true, attributeFilter: ["open"] });

  function setPaused(value: boolean) {
    paused = value;
    button.dataset.paused = String(paused);
    button.title = paused ? "播放线条动效" : "暂停线条动效";
    button.setAttribute("aria-label", button.title);
    schedule();
  }
  button.hidden = false;
  button.onclick = () => setPaused(!paused);
  reduced.addEventListener("change", () => setPaused(reduced.matches));
  setPaused(paused);
}

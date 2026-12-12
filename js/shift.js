(() => {
  "use strict";

  const layout = window.stationLayout;
  const { Deck, objects, canStand, roomAt, circuits } = window.stationDeck;
  const find = (selector) => document.querySelector(selector);
  const page = document.body.dataset.page;
  const viewport = find("#viewport");
  const canvas = find("#deck");
  const tramSpawn = {x:-61, y:98};
  const interact = find("#interact");
  const nearby = find("#nearby");
  const dialog = find("#station-dialog");
  const content = find("#dialog-content");
  const closeDialog = find("#close-dialog");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const deck = new Deck(canvas, motion);
  const keyDirections = {
    ArrowUp: [0, -1], w: [0, -1], ArrowLeft: [-1, 0], a: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0], ArrowDown: [0, 1], s: [0, 1]
  };
  const directions = {
    tram:"Walk out onto the platform.",
    airlock:"Head east through the lift hall to the Logic Relay.",
    coil:"The Logic Relay is east. The Teaching Deck is south.",
    logic:"Change the gate inputs at the relay console.",
    darkroom:"Use the developing tray to reveal the graduation photograph.",
    crew:"Inspect the chessboard, bookshelf, series player and volleyball.",
    teaching:"Guide the bug to the archive printer terminal.",
    archive:"Inspect the printer. Crew Quarters are west along the passage.",
    robotics:"Dock the rover at the pump with its replacement part.",
    aquatics:"Inspect the medal beside the observation window.",
    summit:"The Final Current · Synchronize the three project sources at the coil."
  };
  const rewards = {logic:"Follow the cable east into the Graduation Darkroom.",teaching:"Follow the cable south into the Crew Archive.",robotics:"Follow the cable east into the Aquatics Locker."};
  const mementos = {logic:"graduation",teaching:"certificates",robotics:"medal"};
  const destinations = {logic:"Visit the Logic Relay on the upper east deck.",teaching:"Visit the Teaching Deck on the lower central deck.",robotics:"Visit the Motor Bay on the lower east deck."};
  const saveKey = "tesla-station-adventure-v2";
  const keys = new Set();
  const pointers = new Map();
  const pulses = {};
  const pendingPulses = new Set();
  let liftTimer;
  let walkingTo;

  let model = load();
  let active = false;
  let lastTime = performance.now();
  let lastSaved = lastTime;
  let nearest;
  let focusBack;
  let panelCleanup;
  let dirty = false;
  let viewportReady = false;
  let coreTimer;
  let finaleTimer;
  const player = { ...layout.spawn, facing: 0, moving: false };

  function blank() {
    return { repairs: [], logs: [], core: false, finalCurrent: false, position: null };
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey));
      if (!saved || !Array.isArray(saved.repairs) || !Array.isArray(saved.logs)) return blank();
      const repairs = circuits.filter((circuit) => saved.repairs.includes(circuit));
      const logs = [...new Set(saved.logs.filter((id) => typeof id === "string"))];
      const position = saved.position;
      const validPosition = position && Number.isFinite(position.x) && Number.isFinite(position.y) && canStand(position.x, position.y);
      const core = saved.core === true && repairs.length === circuits.length;
      return { repairs, logs, core, finalCurrent: core && saved.finalCurrent === true, position: validPosition ? position : null };
    } catch {
      return blank();
    }
  }

  function save() {
    if (active) model.position = { x: player.x, y: player.y, page };
    try {
      localStorage.setItem(saveKey, JSON.stringify(model));
    } catch {
      // The current shift can continue in memory when storage is unavailable.
    }
    lastSaved = performance.now();
    dirty = false;
  }

  function setPlayer(position) {
    walkingTo=null;
    Object.assign(player, position, { moving: false, facing: 0 });
    deck.camera = null;
  }

  function activate(position, focus = true) {
    setPlayer(position);
    active = true;
    find("#pass").hidden = roomAt(player)?.id !== "tram";
    if (focus) canvas.focus({ preventScroll: true });
    refreshNearby();
    save();
  }

  function roomPosition(room) {
    return objects.find((item) => item.id === room).at;
  }

  function refreshNearby() {
    const room = roomAt(player);
    const title = room?.title.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) || "Connecting corridor";
    const roomTitle = find("#shift-title");
    if (title !== roomTitle.textContent) {
      roomTitle.textContent = title;

    }
    nearest = undefined;
    let closest = 25;
    if (active && room) {
      for (const item of objects) {
        if (item.room !== room.id) continue;
        const distance = Math.hypot(player.x - item.at.x, player.y - item.at.y);
        if (distance < closest) {
          closest = distance;
          nearest = item;
        }
      }
    }
    interact.classList.toggle("available", Boolean(nearest));
    interact.disabled = !active;
    interact.setAttribute("aria-label", nearest ? `Interact with ${nearest.title}` : "Interact");
    const id = room?.id;
    find("#pass").hidden = id !== "tram";
    const revisits={graduation:"Graduation photograph",certificates:"Certificate record"};
    const next = nearest ? (model.logs.includes(nearest.id) && revisits[nearest.id]) || nearest.title : "";
    if (nearby.textContent !== next) nearby.textContent = next;
    interact.disabled = !nearest;
    let objective = directions[id] || "Follow the corridor to the next compartment.";
    const nextCircuit=circuits.find(key=>!model.repairs.includes(key));
    let nextTask = "Ride the coil lift in the upper central hall.";
    if (nextCircuit) nextTask = destinations[nextCircuit];
    if (model.core) nextTask = "Station online. Explore Crew Quarters or revisit the field journal.";
    if (model.repairs.includes(id)) objective = model.logs.includes(mementos[id]) ? nextTask : rewards[id];
    if(id==="airlock" && model.repairs.length) objective=nextTask;
    if(id==="aquatics" && model.logs.includes("medal")) objective=model.logs.includes("lab") ? nextTask : "Read the rover service log back in the Motor Bay.";
    if(id==="archive" && model.logs.includes("certificates")) objective=nextTask;
    if (id === "coil" && model.repairs.length === 3) objective = "Ride the lift to the Tesla coil.";
    if (id === "darkroom" && model.logs.includes("graduation")) objective = "Return west. " + nextTask;
    if (id === "archive" && !model.repairs.includes("teaching")) objective = "Walk west to Crew Quarters, then east to the Teaching Deck.";
    if (id === "summit" && model.finalCurrent) objective = "Station online. The return lift is to the southwest.";
    if (find("#objective").textContent !== objective) find("#objective").textContent = objective;
  }

  function updateStatus() {
    find("#readout").textContent = model.core ? "Full power" : model.repairs.length + " / 3 circuits";
    refreshNearby();
  }

  function clearInputs() {
    walkingTo = null;
    keys.clear();
    pointers.clear();
    player.moving = false;
  }

  function move(dx, dy, distance) {
    const length = Math.hypot(dx, dy);
    if (!length || liftTimer) return;
    deck.arrivalAt = -2000;
    const x = player.x + dx * distance / length;
    const y = player.y + dy * distance / length;
    const permittedX = canStand(x, player.y) && !facilities.blocked(x,player.y,model.repairs);
    if (permittedX) player.x = x;
    const permittedY = canStand(player.x, y) && !facilities.blocked(player.x,y,model.repairs);
    if (permittedY) player.y = y;
    player.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
    player.moving = Boolean((dx && permittedX) || (dy && permittedY));
    dirty ||= player.moving;
  }

  function loop(time) {
    const elapsed = Math.min((time - lastTime) / 1000, .035);
    lastTime = time;
    player.moving = false;
    if (active && !dialog.open) {
      let dx = 0;
      let dy = 0;
      const directions = new Set([...keys, ...pointers.values()].map((key) => keyDirections[key]));
      for (const [x, y] of directions) {
        dx += x;
        dy += y;
      }
      if (dx || dy) walkingTo = null;
      if (walkingTo && walkingTo.path.length) {
        const point = walkingTo.path[0];
        const distance = Math.hypot(point.x-player.x,point.y-player.y);
        move(point.x-player.x,point.y-player.y,Math.min(distance,elapsed*91));
        if (Math.hypot(point.x-player.x,point.y-player.y)<.1) walkingTo.path.shift();
        else if (!player.moving) walkingTo=null;
      } else if (walkingTo) {
        const item=walkingTo.item;
        walkingTo=null;
        if(item && Math.hypot(player.x-item.at.x,player.y-item.at.y)<28) window.stationMissions.open(item,api());
      } else move(Math.sign(dx), Math.sign(dy), elapsed * 91);
      if (player.moving) refreshNearby();
      if (dirty && time - lastSaved > 650) save();
    }
    if (deck.draw(player, model, active, nearest, time, pulses, elapsed) && !viewportReady) {
      viewport.classList.add("ready");
      viewportReady = true;
    }
    requestAnimationFrame(loop);
  }

  function panel(label, title, markup, afterOpen, reader = false) {
    dialog.classList.remove("discovery");
    const reopening = dialog.open;
    if (panelCleanup) panelCleanup();
    panelCleanup = undefined;
    if (!reopening) focusBack = document.activeElement;
    clearInputs();
    find("#dialog-label").textContent = label;
    find("#dialog-title").textContent = title;
    content.innerHTML = markup;
    if (!reopening) {
      dialog.classList.toggle("reader",reader);
      if(reader) {
        for(const child of viewport.children) if(child!==dialog) child.inert=true;
        dialog.show();
      } else dialog.showModal();
    }
    dialog.scrollTop = 0;
    closeDialog.focus({ preventScroll: true });
    if (afterOpen) panelCleanup = afterOpen(content);
  }

  function repair(id) {
    if (model.repairs.includes(id)) return false;
    model.repairs.push(id);
    pendingPulses.add(id);
    updateStatus();
    save();
    return true;
  }

  function energize(showFinale) {
    if (coreTimer !== undefined || model.finalCurrent || model.repairs.length !== circuits.length) return;
    dialog.close();
    if (!model.logs.includes("future")) model.logs.push("future");
    model.core = true;
    model.finalCurrent = true;
    save();
    deck.finalPowerAt = performance.now();
    find("#objective").textContent = "Sending power from the repaired circuits to the Tesla coil…";
    coreTimer = setTimeout(() => {
      coreTimer = undefined;
      updateStatus();
      save();
      finaleTimer = setTimeout(() => {
        if (!dialog.open && roomAt(player)?.id === "summit") showFinale();
      }, motion.matches ? 0 : 1550);
    }, motion.matches ? 0 : 1510);
  }

  function interactWithObject() {
    if (!active || liftTimer) return;
    refreshNearby();
    if (!nearest) {
      nearby.textContent = "Walk closer to a marked object to interact.";
      return;
    }
    window.stationMissions.open(nearest, api());
  }

  function ride(up) {
    if (liftTimer) return;
    clearInputs();
    deck.lift = {start:performance.now(),from:player.y,to:up?-78:114};
    liftTimer = setTimeout(() => {
      activate(up ? {x:278,y:-80} : roomPosition("coil"));
      deck.lift = null;
      liftTimer = undefined;
    }, motion.matches ? 0 : 660);
  }

  function api() {
    return {panel,reader:(label,title,markup,bind)=>panel(label,title,markup,bind,true),model,motion,updateStatus,save,repair,energize,ride,
      reset:resetShift, close:()=>dialog.close()};
  }

  function resetShift(onCancel) {
    panel("Shift controls", "Reset this shift?", `<p>Clear the repaired circuits, discovered logs, and saved position on this browser.</p>
      <div class="dialog-actions"><button type="button" class="button" data-cancel>Cancel</button>
      <button type="button" class="button primary" data-confirm>Reset shift</button></div>`, (body) => {
      body.querySelector("[data-cancel]").onclick = typeof onCancel === "function" ? onCancel : () => dialog.close();
      body.querySelector("[data-confirm]").onclick = () => {
        clearTimeout(coreTimer);
        clearTimeout(finaleTimer);
        coreTimer = undefined;
        clearTimeout(liftTimer);
        liftTimer=undefined;
        deck.lift=null;
        deck.finalPowerAt=undefined;
        pendingPulses.clear();
        model = blank();
        for (const id of circuits) delete pulses[id];
        updateStatus();
        deck.arrivalAt = performance.now();
        activate(tramSpawn,false);
        focusBack = canvas;
        dialog.close();
      };
    });
  }

  function showHint() {
    const room = roomAt(player)?.id;
    const hint = window.stationMissions.hint(room,model) || find("#objective").textContent;
    panel("Shift controls", "Hint", `<p>${hint}</p>`);
  }

  function moveFromTouch(button, event) {
    if (!active || dialog.open || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    walkingTo=null;
    pointers.set(event.pointerId, button.dataset.move);
    move(...keyDirections[button.dataset.move], 4);
    refreshNearby();
  }

  function keyboardKey(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener("keydown", (event) => {
    if (event.key==="Escape" && dialog.open && dialog.classList.contains("reader")) {
      event.preventDefault();dialog.close();return;
    }
    if (!active || dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target !== document.body && !target.closest("main")) return;
    const key = keyboardKey(event);
    if (Object.hasOwn(keyDirections, key)) {
      event.preventDefault();
      keys.add(key);
    } else if ((key === "e" || key === " ") && !(key === " " && target.closest("button"))) {
      event.preventDefault();
      if (!event.repeat) interactWithObject();
    }
  });
  window.addEventListener("keyup", (event) => keys.delete(keyboardKey(event)));
  window.addEventListener("blur", clearInputs);
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    model=load();
    if (page==="home") activate(tramSpawn);
    if (page==="about") {activate({x:285,y:477});window.stationMissions.about(api());}
    updateStatus();
  });
  window.addEventListener("pagehide", () => { if (dirty) save(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearInputs(); });

  for (const button of document.querySelectorAll("[data-move]")) {
    button.addEventListener("pointerdown", (event) => moveFromTouch(button, event));
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, (event) => pointers.delete(event.pointerId));
    }
    button.addEventListener("click", (event) => {
      if (event.detail || !active || dialog.open) return;
      move(...keyDirections[button.dataset.move], 12);
      refreshNearby();
    });
  }

  const requested = new URLSearchParams(location.search).get("room");
  const previous = model.position;
  // A navigation selects a destination. Only a reload resumes that page in place.
  const reloaded = performance.getEntriesByType("navigation")[0]?.type === "reload";
  const resume = reloaded && previous?.page === page;
  let entry = page === "about" ? {x:285,y:477} : tramSpawn;
  if (resume) entry = previous;
  if (circuits.includes(requested)) entry = roomPosition(requested);
  if (entry === tramSpawn) deck.arrivalAt = performance.now();
  find("#explore").onclick = () => activate(previous && roomAt(previous)?.id !== "tram" ? previous : layout.spawn);
  if(model.core) deck.finalPowerAt = -4000;
  activate(entry);
  if (page === "about" && !resume) window.stationMissions.about(api());
  find("#journal").onclick = () => window.stationMissions.journal(api());
  find("#read").onclick = () => window.stationMissions.portfolio(api());
  if (page === "projects") window.stationMissions.projects(api());
  if (location.hash === "#reading") window.stationMissions.portfolio(api());
  canvas.addEventListener("click", event => {
    if (!deck.worldTransform || dialog.open || liftTimer) return;
    const bounds = canvas.getBoundingClientRect();
    const point = new DOMPoint((event.clientX-bounds.left)*canvas.width/bounds.width,
      (event.clientY-bounds.top)*canvas.height/bounds.height).matrixTransform(deck.worldTransform.inverse());
    const item = objects.find(o => Math.abs(point.x-o.position.x)<14 && Math.abs(point.y-o.position.y+6)<18);
    const target=item ? item.at : point;
    const allowed=(x,y)=>canStand(x,y) && !facilities.blocked(x,y,model.repairs);
    if(!allowed(target.x,target.y)) return;
    const path=window.stationPath(player,target,allowed);
    if(path) walkingTo={path,item};
    else nearby.textContent="That route is closed.";
    canvas.focus({preventScroll:true});
  });
  interact.addEventListener("click", interactWithObject);
  find("#hint").addEventListener("click", showHint);
  find("#reset").addEventListener("click", resetShift);
  closeDialog.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (dialog.classList.contains("reader")) {
      for(const child of viewport.children) child.inert=false;
      dialog.classList.remove("reader");
    }
    if (panelCleanup) panelCleanup();
    panelCleanup = undefined;
    for (const id of pendingPulses) pulses[id] = performance.now();
    pendingPulses.clear();
    if (focusBack instanceof HTMLElement && focusBack.isConnected) {
      focusBack.focus({ preventScroll: true });
    }
  });
  updateStatus();
  refreshNearby();
  requestAnimationFrame(loop);
})();

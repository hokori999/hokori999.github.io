(() => {
  "use strict";

  const layout = window.stationLayout;
  const { Deck, objects, canStand, roomAt, circuits } = window.stationDeck;
  const find = (selector) => document.querySelector(selector);
  const page = document.body.dataset.page;
  const viewport = find("#viewport");
  const canvas = find("#deck");
  const intro = find("#open-shift");
  const start = find("#start");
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
  const roomDescriptions = {
    airlock: "Check in at the shift terminal or read the physics notebook.",
    coil: "Approach the master switch to check the core.",
    logic: "Approach the gate console to test the two signal channels.",
    crew: "Find the graduation photo, swimming medal, and chessboard.",
    teaching: "Approach the Bug Arena console to program the bug.",
    robotics: "Approach the rover console to test docking alignment."
  };
  const saveKey = "tesla-station-shift-v1";
  const keys = new Set();
  const pointers = new Map();
  const pulses = {};
  const pendingPulses = new Set();
  const crewItems = ["graduation", "medal", "chess"];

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
    return { repairs: [], logs: [], core: false, position: null };
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey));
      if (!saved || !Array.isArray(saved.repairs) || !Array.isArray(saved.logs)) return blank();
      const repairs = circuits.filter((circuit) => saved.repairs.includes(circuit));
      const logs = [...new Set(saved.logs.filter((id) => typeof id === "string"))];
      const position = saved.position;
      const validPosition = position && Number.isFinite(position.x) && Number.isFinite(position.y) && canStand(position.x, position.y);
      return { repairs, logs, core: saved.core === true && repairs.length === circuits.length, position: validPosition ? position : null };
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
    Object.assign(player, position, { moving: false, facing: 0 });
    deck.camera = null;
  }

  function activate(position, focus = true) {
    setPlayer(position);
    active = true;
    intro.hidden = true;
    if (focus) canvas.focus({ preventScroll: true });
    refreshNearby();
    save();
  }

  function roomPosition(room) {
    if (room === "airlock") return layout.spawn;
    if (room === "crew") return { x: 109, y: 294 };
    return objects.find((item) => item.id === room).at;
  }

  function refreshNearby() {
    const room = roomAt(player);
    const title = room?.title.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) || "Connecting corridor";
    const roomTitle = find("#shift-title");
    if (title !== roomTitle.textContent) {
      roomTitle.textContent = title;
      find("#map-room").textContent = title;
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
    const message = nearest
      ? `${nearest.title} · Press E, Space or Interact.`
      : roomDescriptions[room?.id] || "Follow the corridor to the next room.";
    const next = active ? message : "Start your shift to move around the station.";
    if (nearby.textContent !== next) nearby.textContent = next;
  }

  function updateStatus() {
    const count = model.repairs.length;
    const power = find("#power-status");
    const online = model.core || count === circuits.length;
    power.classList.toggle("online", online);
    power.textContent = model.core ? "Full power" : online ? "Core ready" : "Emergency power";
    find("#readout").textContent = `${count} / ${circuits.length} CIRCUITS ONLINE`;
    const crewProgress = `${crewItems.filter((item) => model.logs.includes(item)).length} / ${crewItems.length} crew logs discovered`;
    if (find("#crew-progress").textContent !== crewProgress) find("#crew-progress").textContent = crewProgress;
    find("#objective-title").textContent = model.core ? "Station online" : online ? "Energize the Tesla Core" : "Restore station power";
    find("#objective").textContent = model.core
      ? "Shift complete. Keep exploring the deck or revisit the project and crew logs."
      : online
        ? "All circuits are online. Return to the Tesla Core and throw the master switch."
        : "Check the Arrivals terminal, repair the three circuits, then energize the Tesla Core.";
    find("#circuit-meter").querySelectorAll("span").forEach((segment, index) => segment.classList.toggle("online", index < count));
    document.querySelectorAll("[data-circuit]").forEach((row) => {
      const repaired = model.repairs.includes(row.dataset.circuit);
      row.classList.toggle("online", repaired);
      row.querySelector(".circuit-state").textContent = repaired ? "Online" : "Offline";
      row.querySelector(".circuit-symbol").textContent = repaired ? "✓" : "◇";
    });
  }

  function clearInputs() {
    keys.clear();
    pointers.clear();
    player.moving = false;
  }

  function move(dx, dy, distance) {
    const length = Math.hypot(dx, dy);
    if (!length) return;
    const x = player.x + dx * distance / length;
    const y = player.y + dy * distance / length;
    const permittedX = canStand(x, player.y);
    if (permittedX) player.x = x;
    const permittedY = canStand(player.x, y);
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
      move(Math.sign(dx), Math.sign(dy), elapsed * 91);
      if (player.moving) refreshNearby();
      if (dirty && time - lastSaved > 650) save();
    }
    if (deck.draw(player, model, active, nearest, time, pulses, elapsed) && !viewportReady) {
      viewport.classList.add("ready");
      viewportReady = true;
    }
    requestAnimationFrame(loop);
  }

  function panel(label, title, markup, afterOpen) {
    const reopening = dialog.open;
    if (panelCleanup) panelCleanup();
    panelCleanup = undefined;
    if (!reopening) focusBack = document.activeElement;
    clearInputs();
    find("#dialog-label").textContent = label;
    find("#dialog-title").textContent = title;
    content.innerHTML = markup;
    if (!reopening) dialog.showModal();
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
    if (coreTimer !== undefined || model.core || model.repairs.length !== circuits.length) return;
    dialog.close();
    const started = performance.now();
    for (const [index, id] of circuits.entries()) pulses[id] = started + index * 110;
    find("#objective").textContent = "Sending power from the repaired circuits to the Tesla coil…";
    coreTimer = setTimeout(() => {
      coreTimer = undefined;
      model.core = true;
      updateStatus();
      save();
      finaleTimer = setTimeout(() => {
        if (!dialog.open && roomAt(player)?.id === "coil") showFinale();
      }, motion.matches ? 0 : 500);
    }, motion.matches ? 0 : 1510);
  }

  function interactWithObject() {
    if (!active) return;
    refreshNearby();
    if (!nearest) {
      nearby.textContent = "Walk closer to a marked object to interact.";
      return;
    }
    window.stationMissions.open(nearest, {
      panel, model, motion, updateStatus, save, repair, energize, isEnergizing: () => coreTimer !== undefined
    });
  }

  function resetShift() {
    panel("Shift controls", "Reset this shift?", `<p>Clear the repaired circuits, discovered logs, and saved position on this browser.</p>
      <div class="dialog-actions"><button type="button" class="button" data-cancel>Cancel</button>
      <button type="button" class="button primary" data-confirm>Reset shift</button></div>`, (body) => {
      body.querySelector("[data-cancel]").onclick = () => dialog.close();
      body.querySelector("[data-confirm]").onclick = () => {
        clearTimeout(coreTimer);
        clearTimeout(finaleTimer);
        coreTimer = undefined;
        pendingPulses.clear();
        model = blank();
        for (const id of circuits) delete pulses[id];
        updateStatus();
        activate(page === "about" ? roomPosition("crew") : layout.spawn, false);
        focusBack = canvas;
        dialog.close();
      };
    });
  }

  function showHint() {
    const room = roomAt(player)?.id;
    const fallback = model.core ? "The station is online. Visit Crew Quarters for Leyla’s personal logs."
      : model.repairs.length === circuits.length ? "Return to the Tesla Core and use its master switch."
        : roomDescriptions[room] || "Use the Room directory for a quick trip or follow the corridors on the map.";
    const hint = window.stationMissions.hint(room, model) || fallback;
    panel("Shift controls", "Hint", `<p>${hint}</p>`);
  }

  function moveFromTouch(button, event) {
    if (!active || dialog.open || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.move);
    move(...keyDirections[button.dataset.move], 4);
    refreshNearby();
  }

  function keyboardKey(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener("keydown", (event) => {
    if (!active || dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target !== document.body && !target.closest(".game-panel")) return;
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

  const requested = new URLSearchParams(window.location.search).get("room");
  if (layout.rooms.some((room) => room.id === requested)) {
    activate(roomPosition(requested), false);
  } else if (page === "about") {
    const resume = history.state?.teslaAbout && model.position?.page === "about";
    const position = resume ? model.position : roomPosition("crew");
    activate(position, false);
    history.replaceState({ ...history.state, teslaAbout: true }, "");
  }
  start.textContent = model.position && !active ? "Resume Shift ↗" : "Start Shift ↗";
  start.addEventListener("click", () => {
    activate(model.position || layout.spawn);
    find(".game-controls").scrollIntoView({ block: "nearest" });
  });
  interact.addEventListener("click", interactWithObject);
  find("#hint").addEventListener("click", showHint);
  find("#reset").addEventListener("click", resetShift);
  closeDialog.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (panelCleanup) panelCleanup();
    panelCleanup = undefined;
    for (const id of pendingPulses) pulses[id] = performance.now();
    pendingPulses.clear();
    if (focusBack instanceof HTMLElement && focusBack.isConnected) {
      focusBack.focus({ preventScroll: true });
    }
  });
  document.querySelectorAll("[data-travel]").forEach((button) => {
    button.addEventListener("click", () => {
      activate(roomPosition(button.dataset.travel));
      canvas.scrollIntoView({ block: "nearest" });
    });
  });

  updateStatus();
  refreshNearby();
  requestAnimationFrame(loop);
})();

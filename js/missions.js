(() => {
  "use strict";

  const { logs, projects } = window.portfolio;
  const puzzles = window.stationPuzzles;
  const crewItems = ["graduation", "medal", "chess"];
  const repairText = {
    logic: "Both signal channels passed. The Logic Relay is online.",
    teaching: "Bug reached the goal. The Teaching Deck and the certificate printer have power.",
    robotics: "Rover docked. The Motor Bay and the lab log have power."
  };
  const hints = {
    logic: "Use both inputs for the AND gate’s high target. For the OR gate’s low target, neither input can be high.",
    teaching: "Move forward one square, turn toward the goal, then move forward twice.",
    robotics: "The guide track turns left at the marker. Try a turn close to 60 degrees.",
    crew: "Look for the framed photo on the left wall, the medal on the right wall, and the board on the lower-right workbench."
  };

  function projectFigure(project) {
    return `<figure class="dialog-media"><img src="assets/portfolio/${project.image}" alt="${project.alt}"><figcaption>${project.caption}</figcaption></figure>`;
  }

  function videoLink(project) {
    return `<a class="button primary" href="${project.video}">Watch project video <span aria-hidden="true">↗</span></a>`;
  }

  function showProject(id, api, firstRepair) {
    const project = projects[id];
    const title = firstRepair ? `${project.room} online` : project.title;
    api.panel(project.room, title, `<p class="repair-banner">${repairText[id]}</p>
      ${firstRepair ? `<h3 class="log-title">${project.title}</h3>` : ""}
      <p>${project.text}</p>
      ${projectFigure(project)}
      <div class="dialog-actions">${videoLink(project)}<button class="button" type="button" data-replay>Replay repair</button></div>`, (body) => {
      body.querySelector("[data-replay]").onclick = () => play(id, api);
    });
  }

  function play(id, api) {
    const project = projects[id];
    const puzzle = puzzles[id];
    api.panel(project.room, { logic: "Gate console", teaching: "Bug Arena", robotics: "Rover alignment" }[id], puzzle.markup, (body) => {
      return puzzle.run(body, () => {
        const first = api.repair(id);
        showProject(id, api, first);
      }, api.motion);
    });
  }

  function showLog(id, api, finale = false) {
    const log = logs[id];
    if (!api.model.logs.includes(id)) {
      api.model.logs.push(id);
      api.updateStatus();
      api.save();
    }
    const portrait = id === "graduation" ? `<figure class="dialog-media log-portrait">
      <img src="assets/portfolio/leyla-graduation.webp" alt="Leyla Babayeva at her ADA School graduation" width="1050" height="1400"></figure>` : "";
    api.panel(log.room, finale ? "Station online" : log.title, `
      ${finale ? `<p class="repair-banner">The Tesla coil is energized. All six rooms have power.</p><h3 class="log-title">${log.title}</h3>` : ""}
      ${portrait}<p>${log.text}</p>
      <div class="dialog-actions"><a href="about.html#reading" data-reading>Read the full station log</a></div>`, bindReadingLink);
  }

  function bindReadingLink(body) {
    if (document.body.dataset.page === "about") {
      body.querySelector("[data-reading]").onclick = () => {
        document.querySelector("#reading details").open = true;
        document.querySelector("#station-dialog").close();
      };
    }
  }

  function openCrew(api) {
    const collected = api.model.logs.filter((id) => crewItems.includes(id)).length;
    api.panel("Crew Quarters", "Crew log", `<p>Explore the three marked objects to read my story.</p>
      <ul class="log-checklist">${crewItems.map((id) => `<li>${logs[id].title} <strong>${api.model.logs.includes(id) ? "Discovered" : "On the deck"}</strong></li>`).join("")}</ul>
      <p class="eyebrow">${collected} / ${crewItems.length} crew logs discovered</p>
      <div class="dialog-actions"><a href="about.html#reading" data-reading>Read the full station log</a></div>`, bindReadingLink);
  }

  function masterSwitch(api) {
    const missing = Object.keys(projects).filter((id) => !api.model.repairs.includes(id));
    if (api.model.core) {
      showLog("future", api, true);
    } else if (missing.length) {
      api.panel("Tesla Core", "Master switch", `<p>Restore these circuits before energizing the coil:</p>
        <ul class="log-checklist">${missing.map((id) => `<li>${projects[id].room} <strong>Offline</strong></li>`).join("")}</ul>`);
    } else if (api.isEnergizing()) {
      api.panel("Tesla Core", "Routing power", "<p>The circuit pulses are on their way to the coil.</p>");
    } else {
      api.panel("Tesla Core", "Master switch", `<p>All three circuits are online. Route the restored power to the Tesla coil.</p>
        <div class="dialog-actions"><button type="button" class="button primary" data-energize>Energize Tesla coil</button></div>`, (body) => {
        body.querySelector("[data-energize]").onclick = () => api.energize(() => showLog("future", api, true));
      });
    }
  }

  function open(item, api) {
    const { id } = item;
    if (item.requires && (item.requires === "core" ? !api.model.core : !api.model.repairs.includes(item.requires))) {
      api.panel(item.room === "coil" ? "Tesla Core" : projects[item.room].room, item.title, `<p>${
        item.requires === "core" ? "Energize the Tesla coil to open this log." : "Repair this room’s circuit to access this station."
      }</p>`);
    } else if (logs[id]) {
      showLog(id, api);
    } else if (projects[id]) {
      if (api.model.repairs.includes(id)) showProject(id, api, false);
      else play(id, api);
    } else if (id === "crew") {
      openCrew(api);
    } else if (id === "coil") {
      masterSwitch(api);
    } else if (id === "certificates") {
      api.panel("Teaching Deck", item.title, `<p>I also printed all the participation certificates.</p>
        <div class="dialog-actions"><button class="button primary" type="button" data-project>Read the lesson log</button></div>`, (body) => {
        body.querySelector("[data-project]").onclick = () => showProject("teaching", api, false);
      });
    } else if (id === "lab") {
      const project = projects.robotics;
      api.panel("Motor Bay", item.title, `<p>${project.text}</p>${projectFigure(project)}<div class="dialog-actions">${videoLink(project)}</div>`);
    } else {
      api.panel("Arrivals", "Shift terminal", `<p>Emergency power is holding. Bring the Logic Relay, Teaching Deck, and Motor Bay online in any order, then return to the Tesla Core.</p>
        <p>Follow the corridors and approach the amber markers. Press <kbd>E</kbd>, <kbd>Space</kbd>, or Interact to use an object. The physics notebook is on the other side of this room.</p>`);
    }
  }

  function hint(room, model) {
    if (room === "crew") return hints.crew;
    return model.repairs.length < 3 && !model.repairs.includes(room) ? hints[room] : undefined;
  }

  window.stationMissions = { open, hint };
})();

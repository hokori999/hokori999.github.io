(() => {
  "use strict";

  const logicChannels = [
    { name: "A · Power feed", gate: "AND", target: 1, inputs: [0, 0], calculate: (a, b) => Number(a && b),
      rule: "An AND gate sends 1 only when both inputs are 1.",
      failure: "The power feed needs a high signal. Set both inputs to 1." },
    { name: "B · Fault alarm", gate: "OR", target: 0, inputs: [1, 0], calculate: (a, b) => Number(a || b),
      rule: "An OR gate sends 1 when either input is 1.",
      failure: "The fault alarm needs a low signal. Set both inputs to 0." }
  ];

  function logic(body, complete) {
    let channelIndex = 0;
    let inputs = [...logicChannels[0].inputs];
    const switches = [...body.querySelectorAll("[data-switch]")];
    const flow = body.querySelector(".gate-flow");
    const output = body.querySelector("#gate-output");
    const feedback = body.querySelector(".puzzle-feedback");

    function update() {
      const channel = logicChannels[channelIndex];
      const signal = channel.calculate(...inputs);
      body.querySelector(".channel-name").textContent = `Channel ${channel.name}`;
      body.querySelector(".gate-unit").textContent = channel.gate;
      body.querySelector(".logic-target").textContent = channel.target;
      switches.forEach((button, i) => {
        button.setAttribute("aria-pressed", Boolean(inputs[i]));
        button.querySelector("b").textContent = inputs[i];
        flow.querySelectorAll(".input-wire")[i].classList.toggle("live", Boolean(inputs[i]));
      });
      flow.querySelector(".output-wire").classList.toggle("live", Boolean(signal));
      output.textContent = signal;
    }

    switches.forEach((button, index) => {
      button.onclick = () => {
        inputs[index] = 1 - inputs[index];
        update();
      };
    });
    body.querySelector("[data-test]").onclick = () => {
      const channel = logicChannels[channelIndex];
      if (channel.calculate(...inputs) !== channel.target) {
        feedback.textContent = channel.failure;
      } else if (channelIndex === logicChannels.length - 1) {
        complete();
      } else {
        channelIndex += 1;
        inputs = [...logicChannels[channelIndex].inputs];
        feedback.textContent = "Power feed repaired. Test the fault alarm channel next.";
        update();
      }
    };
    body.querySelector("[data-rule]").onclick = () => {
      feedback.textContent = logicChannels[channelIndex].rule;
    };
    update();
  }

  const logicMarkup = `<p>Set the inputs to match the target output, then test each channel.</p>
    <div class="puzzle-panel">
      <div class="instrument-heading"><strong class="channel-name"></strong><span>Target <b class="logic-target"></b></span></div>
      <div class="gate-flow">
        <button type="button" class="button gate-a" data-switch aria-pressed="false">Input A <b>0</b></button>
        <span class="input-wire wire-a" aria-hidden="true"></span>
        <button type="button" class="button gate-b" data-switch aria-pressed="false">Input B <b>0</b></button>
        <span class="input-wire wire-b" aria-hidden="true"></span>
        <span class="gate-unit"></span><span class="output-wire" aria-hidden="true"></span>
        <span class="gate-output">Output <output id="gate-output" aria-live="polite">0</output></span>
      </div>
    </div>
    <div class="dialog-actions"><button class="button primary" type="button" data-test>Test channel</button><button class="button" type="button" data-rule>Gate rule</button></div>
    <p class="puzzle-feedback" role="status"></p>`;

  const bugStart = { x: 0, y: 2, facing: 0 };
  const bugTarget = { x: 1, y: 0 };
  const wall = { x: 2, y: 2 };
  const boardSize = 5;
  const commands = { forward: "Forward 1", twice: "Forward 2", left: "Turn left", right: "Turn right" };
  const stepsByHeading = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const headings = ["east", "south", "west", "north"];
  const arrows = ["→", "↓", "←", "↑"];
  const sameTile = (a, b) => a.x === b.x && a.y === b.y;

  function bugPath(sequence) {
    const bug = { ...bugStart };
    const states = [];
    let failure = "";
    outer: for (const command of sequence) {
      if (command === "left" || command === "right") {
        bug.facing = (bug.facing + (command === "left" ? 3 : 1)) % 4;
        states.push({ ...bug, command });
        continue;
      }
      const [dx, dy] = stepsByHeading[bug.facing];
      for (let step = 0; step < (command === "twice" ? 2 : 1); step++) {
        const next = { x: bug.x + dx, y: bug.y + dy };
        if (sameTile(next, wall)) {
          failure = "The bug hit the wall. Turn before moving through that square.";
          break outer;
        }
        if (next.x < 0 || next.y < 0 || next.x >= boardSize || next.y >= boardSize) {
          failure = "The bug reached the board edge. Check the direction of your turn.";
          break outer;
        }
        Object.assign(bug, next);
        states.push({ ...bug, command });
      }
    }
    if (!failure && !sameTile(bug, bugTarget)) failure = "The bug stopped short of the goal. Adjust the turn or the number of steps.";
    return { states, failure };
  }

  function bugArena(body, complete, motion) {
    const sequence = [];
    const tileIndex = ({ x, y }) => y * boardSize + x;
    const tiles = [...body.querySelectorAll(".bug-tile")];
    const slots = [...body.querySelectorAll("[data-slot]")];
    const addButtons = [...body.querySelectorAll("[data-command]")];
    const bugIcon = body.querySelector(".arena-bug");
    const feedback = body.querySelector(".puzzle-feedback");
    const run = body.querySelector("[data-run]");
    const clear = body.querySelector("[data-clear]");
    let dragged;
    let timer;
    let running = false;

    function drawBug(bug) {
      bugIcon.style.setProperty("--col", bug.x);
      bugIcon.style.setProperty("--row", bug.y);
      bugIcon.querySelector("span").textContent = arrows[bug.facing];
      tiles[tileIndex(bug)].classList.add("visited");
    }

    function updateBlocks() {
      slots.forEach((button, index) => {
        const command = sequence[index];
        button.textContent = command ? `${index + 1}. ${commands[command]}` : `${index + 1}. Empty`;
        button.setAttribute("aria-label", command ? `Remove step ${index + 1}, ${commands[command]}` : `Step ${index + 1} empty`);
        button.setAttribute("aria-disabled", String(!command || running));
        button.draggable = Boolean(command && !running);
      });
      const canAdd = !running && sequence.length < slots.length;
      addButtons.forEach((button) => {
        button.setAttribute("aria-disabled", String(!canAdd));
        button.draggable = canAdd;
      });
      clear.setAttribute("aria-disabled", String(running));
      run.setAttribute("aria-disabled", String(running));
    }

    function startDrag(event, command, index) {
      if (!event.currentTarget.draggable || !command) {
        event.preventDefault();
        return;
      }
      dragged = { command, index };
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", commands[command]);
    }

    function endDrag() {
      dragged = undefined;
      slots.forEach((slot) => slot.classList.remove("drop-target"));
    }

    function resetBoard() {
      tiles.forEach((cell) => cell.classList.remove("visited"));
      drawBug(bugStart);
    }

    addButtons.forEach((button) => {
      button.ondragstart = (event) => startDrag(event, button.dataset.command);
      button.ondragend = endDrag;
      button.onclick = () => {
        if (running || sequence.length === slots.length) return;
        sequence.push(button.dataset.command);
        updateBlocks();
        feedback.textContent = `Added ${commands[button.dataset.command]} as step ${sequence.length}.`;
      };
    });
    slots.forEach((button, index) => {
      button.ondragstart = (event) => startDrag(event, sequence[index], index);
      button.ondragend = endDrag;
      button.ondragover = (event) => {
        if (!dragged || running) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        button.classList.add("drop-target");
      };
      button.ondragleave = () => button.classList.remove("drop-target");
      button.ondrop = (event) => {
        if (!dragged || running) return;
        event.preventDefault();
        const { command, index: origin } = dragged;
        if (origin !== undefined) sequence.splice(origin, 1);
        const destination = Math.min(index, sequence.length);
        sequence.splice(destination, 0, command);
        endDrag();
        updateBlocks();
        feedback.textContent = `Placed ${commands[command]} at step ${destination + 1}.`;
      };
      button.onclick = () => {
        if (running || !sequence[index]) return;
        sequence.splice(index, 1);
        updateBlocks();
        feedback.textContent = `Removed step ${index + 1}.`;
      };
    });
    clear.onclick = () => {
      if (running) return;
      sequence.length = 0;
      resetBoard();
      updateBlocks();
      feedback.textContent = "Cleared the program.";
    };
    run.onclick = () => {
      if (running) return;
      if (sequence.length !== slots.length) {
        feedback.textContent = "Add three command blocks before running the program.";
        return;
      }
      const { states, failure } = bugPath(sequence);
      resetBoard();
      running = true;
      updateBlocks();
      let index = 0;

      function end() {
        running = false;
        updateBlocks();
        if (failure) feedback.textContent = failure;
        else complete();
      }

      function advance() {
        if (index >= states.length) {
          end();
          return;
        }
        const state = states[index++];
        drawBug(state);
        feedback.textContent = `${commands[state.command]}. Row ${state.y + 1}, column ${state.x + 1}, facing ${headings[state.facing]}.`;
        timer = setTimeout(advance, 250);
      }

      if (motion.matches) {
        states.forEach(drawBug);
        end();
      } else {
        timer = setTimeout(advance, 120);
      }
    };
    resetBoard();
    updateBlocks();
    return () => clearTimeout(timer);
  }

  const bugMarkup = `<p>The bug starts in row 3, column 1, facing east. A wall is two squares ahead. Drag or select three blocks to reach the goal. Select a filled slot to remove its block.</p>
    <div class="bug-board" role="img" aria-label="Five by five board. Bug starts in row 3, column 1 facing east. Wall at row 3, column 3. Goal at row 1, column 2.">
      ${Array.from({ length: boardSize ** 2 }, (_, index) => {
        const tile = { x: index % boardSize, y: Math.floor(index / boardSize) };
        const type = sameTile(tile, wall) ? "wall" : sameTile(tile, bugTarget) ? "goal" : "";
        return `<span class="bug-tile ${type}">${type.toUpperCase()}</span>`;
      }).join("")}
      <div class="arena-bug"><i></i><span></span></div>
    </div>
    <div class="command-slots" aria-label="Program order">
      ${Array.from({ length: 3 }, (_, index) => `<button class="button" type="button" data-slot="${index}"></button>`).join("")}
    </div>
    <div class="command-options" aria-label="Available commands">
      ${Object.entries(commands).map(([value, label]) => `<button class="button" type="button" data-command="${value}">${label}</button>`).join("")}
    </div>
    <div class="dialog-actions"><button class="button primary" type="button" data-run>Run program</button><button class="button" type="button" data-clear>Clear blocks</button></div>
    <p class="puzzle-feedback" role="status"></p>`;

  const roverStart = { x: 52, y: 134 };
  const bend = { x: 184, y: 134 };
  const dock = { x: 226, y: 61, width: 28, height: 24 };
  const turnDistance = 84;
  const trackWidth = 320;
  const trackHeight = 174;
  const startDistance = bend.x - roverStart.x;

  function roverPath(direction, angle) {
    const radians = (direction === "left" ? -1 : 1) * angle * Math.PI / 180;
    const path = [];
    for (let distance = 0; distance <= startDistance + turnDistance; distance += 2) {
      const turned = distance > startDistance;
      const heading = turned ? radians : 0;
      const segment = turned ? distance - startDistance : distance;
      const start = turned ? bend : roverStart;
      const x = start.x + segment * Math.cos(heading);
      const y = start.y + segment * Math.sin(heading);
      if (x < 12 || x > trackWidth - 12 || y < 12 || y > trackHeight - 12) break;
      path.push({ x, y, heading });
    }
    const end = path[path.length - 1];
    const arrived = Math.abs(end.x - dock.x) <= dock.width / 2 && Math.abs(end.y - dock.y) <= dock.height / 2;
    return { path, arrived, end };
  }

  function drawTrack(canvas, path, step) {
    const ctx = canvas.getContext("2d");
    const mul = canvas.width / trackWidth;
    ctx.setTransform(mul, 0, 0, mul, 0, 0);
    ctx.fillStyle = "#131b23";
    ctx.fillRect(0, 0, trackWidth, trackHeight);
    function line(points, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const { x, y } of points.slice(1)) ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#2a3740";
    ctx.lineWidth = 1;
    for (let x = 16; x < trackWidth; x += 16) line([{ x, y: 0 }, { x, y: trackHeight }], "#2a3740", 1);
    for (let y = 16; y < trackHeight; y += 16) line([{ x: 0, y }, { x: trackWidth, y }], "#2a3740", 1);
    ctx.lineJoin = "round";
    line([roverStart, bend, dock], "#293945", 29);
    ctx.setLineDash([4, 5]);
    line([roverStart, bend, dock], "#9a784f", 1.5);
    ctx.setLineDash([]);
    ctx.strokeStyle = "#75ccba";
    ctx.lineWidth = 1;
    ctx.strokeRect(dock.x - dock.width / 2, dock.y - dock.height / 2, dock.width, dock.height);
    ctx.fillStyle = "#75ccba";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("PUMP DOCK", dock.x, 40);
    ctx.fillStyle = "#ffc07c";
    ctx.fillText("TURN", bend.x, 161);
    ctx.fillRect(bend.x - 2, bend.y - 2, 4, 4);
    if (step > 0) line(path.slice(0, step + 1), "#81e7d6", 2);
    const { x, y, heading } = path[step];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.fillStyle = "#0d131a";
    ctx.fillRect(-10, -8, 16, 4);
    ctx.fillRect(-10, 4, 16, 4);
    ctx.fillStyle = "#879caa";
    ctx.fillRect(-11, -5, 17, 10);
    ctx.fillStyle = "#2b434d";
    ctx.fillRect(-6, -3, 7, 6);
    ctx.fillStyle = "#cf8e58";
    ctx.fillRect(-8,-3,4,6);
    ctx.fillStyle = "#ffc07c";
    ctx.fillRect(5, -4, 6, 8);
    ctx.restore();
  }

  function rover(body, complete, motion) {
    const canvas = body.querySelector(".rover-track");
    const angle = body.querySelector("#turn-angle");
    const output = body.querySelector("#angle-value");
    const run = body.querySelector("[data-drive]");
    const feedback = body.querySelector(".puzzle-feedback");
    let frame;
    let running = false;

    drawTrack(canvas, [{ ...roverStart, heading: 0 }], 0);
    angle.oninput = () => { output.textContent = `${angle.value}°`; };
    run.onclick = () => {
      if (running) return;
      const direction = body.querySelector("[name=turn-direction]:checked").value;
      const { path, arrived, end } = roverPath(direction, Number(angle.value));
      const start = performance.now();
      feedback.textContent = "Rover in motion.";
      run.setAttribute("aria-disabled", "true");
      running = true;

      function finish() {
        running = false;
        run.setAttribute("aria-disabled", "false");
        if (arrived) complete();
        else if (direction === "right") feedback.textContent = "The rover turned away from the dock. Try steering left.";
        else if (end.y > dock.y) feedback.textContent = "The turn was too shallow. Increase the left-turn angle.";
        else feedback.textContent = "The turn was too sharp. Decrease the left-turn angle.";
      }

      function advance(now) {
        const progress = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 950));
        drawTrack(canvas, path, Math.floor(progress * (path.length - 1)));
        if (progress < 1) frame = requestAnimationFrame(advance);
        else finish();
      }

      frame = requestAnimationFrame(advance);
    };
    return () => cancelAnimationFrame(frame);
  }

  const roverMarkup = `<p>Deliver the copper replacement part to the pump. The rover drives east to the bend, then follows your chosen turn for a fixed distance.</p>
    <canvas class="rover-track" width="640" height="348" role="img" aria-label="Rover track with a straight eastbound section and a dock up and to the right of the turn marker."></canvas>
    <fieldset class="direction"><legend>Turn direction</legend>
      <label><input type="radio" name="turn-direction" value="left" checked> Left</label>
      <label><input type="radio" name="turn-direction" value="right"> Right</label>
    </fieldset>
    <div class="angle-control"><label for="turn-angle">Turn angle <output id="angle-value" for="turn-angle">35°</output></label>
      <input id="turn-angle" type="range" min="15" max="90" step="5" value="35">
    </div>
    <div class="dialog-actions"><button class="button primary" type="button" data-drive>Run rover</button></div>
    <p class="puzzle-feedback" role="status"></p>`;

  window.stationPuzzles = {
    logic: { markup: logicMarkup, run: logic },
    teaching: { markup: bugMarkup, run: bugArena },
    robotics: { markup: roverMarkup, run: rover }
  };
})();

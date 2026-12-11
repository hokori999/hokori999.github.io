(() => {
  "use strict";

  const layout = window.stationLayout;
  const terminals = {
    airlock: ["Shift terminal", "terminal"],
    coil: ["Master switch", "switch"],
    logic: ["Gate console", "gate"],
    crew: ["Crew log", "terminal"],
    teaching: ["Bug Arena console", "bug"],
    robotics: ["Rover console", "rover"]
  };
  const objects = layout.terminals.map(({ room, console: position, interactFrom }) => {
    const [title, icon] = terminals[room];
    return { id: room, room, title, icon, position, at: room === "airlock" ? { x: 87, y: 108 } : interactFrom };
  });
  objects.push(
    { id: "notebook", room: "airlock", title: "Physics notebook", icon: "book", position: { x: 158, y: 125 }, at: { x: 158, y: 111 } },
    { id: "graduation", room: "crew", title: "Graduation photo", icon: "photo", position: { x: 62, y: 250 }, at: { x: 62, y: 279 } },
    { id: "medal", room: "crew", title: "Swimming medal", icon: "medal", position: { x: 167, y: 249 }, at: { x: 167, y: 278 } },
    { id: "chess", room: "crew", title: "Chessboard", icon: "chess", position: { x: 161, y: 332 }, at: { x: 161, y: 316 } },
    { id: "future", room: "coil", title: "Future-career log", icon: "book", position: { x: 368, y: 134 }, at: { x: 368, y: 116 }, requires: "core" },
    { id: "certificates", room: "teaching", title: "Certificate printer", icon: "print", position: { x: 374, y: 335 }, at: { x: 374, y: 317 }, requires: "teaching" },
    { id: "lab", room: "robotics", title: "Lab and code log", icon: "book", position: { x: 570, y: 335 }, at: { x: 570, y: 317 }, requires: "robotics" }
  );

  const contains = ({ x, y, w, h }, px, py) => px >= x && px <= x + w && py >= y && py <= y + h;
  const roomAt = ({ x, y }) => layout.rooms.find((room) => contains(room, x, y));
  const canStand = (x, y) => {
    const footprint = [[x - 4, y - 3], [x + 4, y - 3], [x - 4, y + 3], [x + 4, y + 3]];
    return footprint.every(([px, py]) => layout.walkable.some((area) => contains(area, px, py)) &&
      !layout.obstacles.some((area) => contains(area, px, py)));
  };
  const doors = [[215, 96, true], [425, 96, true], [215, 292, true], [425, 292, true],
    [111, 199, false], [320, 199, false], [529, 199, false]].map(([x, y, horizontal]) => ({ x, y, horizontal, openness: 0 }));
  const branches = {
    logic: [[609, 81], [609, 101], [444, 101], [444, 104], [411, 104], [411, 101], [399, 101], [399, 79], [357, 79]],
    teaching: [[400, 276], [400, 264], [328, 264], [328, 161], [328, 158], [395, 158], [395, 79], [357, 79]],
    robotics: [[610, 276], [610, 300], [445, 300], [328, 300], [328, 158], [395, 158], [395, 79], [357, 79]]
  };
  const circuits = Object.keys(branches);
  const emergency = "#e69b58";
  const live = "#84f6dd";

  class Deck {
    constructor(canvas, reducedMotion) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.reducedMotion = reducedMotion;
      this.map = new Image();
      this.engineer = new Image();
      this.map.src = "assets/game/station-deck.png";
      this.engineer.src = "assets/game/engineer.png";
      this.camera = null;
    }

    rect(x, y, w, h, color) {
      this.ctx.fillStyle = color;
      this.ctx.fillRect(x, y, w, h);
    }

    line(points, color, width = 1) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      points.slice(1).forEach((point) => ctx.lineTo(...point));
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }

    glow(x, y, radius, color) {
      const ctx = this.ctx;
      const wash = ctx.createRadialGradient(x, y, 0, x, y, radius);
      wash.addColorStop(0, color);
      wash.addColorStop(1, "transparent");
      this.rect(x - radius, y - radius, 2 * radius, 2 * radius, wash);
    }

    draw(player, model, active, nearest, now, pulses, elapsed) {
      if (!this.map.naturalWidth || !this.engineer.naturalWidth) return false;
      const { canvas, ctx } = this;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) return false;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const fit = Math.min(width / layout.width, height / layout.height);
      const zoomed = active && canvas.clientWidth < 620;
      const scale = zoomed ? Math.max(fit, Math.min(width / 235, height / 155)) : fit;
      const pan = (coordinate, size, extent) => Math.min(extent - size / 2, Math.max(size / 2, coordinate));
      const target = { x: pan(player.x, width / scale, layout.width), y: pan(player.y, height / scale, layout.height) };
      if (!zoomed) {
        this.camera = { x: layout.width / 2, y: layout.height / 2 };
      } else if (!this.camera || this.lastScale !== scale || this.reducedMotion.matches ||
        Math.hypot(target.x - this.camera.x, target.y - this.camera.y) > 110) {
        this.camera = target;
      } else {
        const rate = Math.min(1, elapsed * 12);
        this.camera.x += (target.x - this.camera.x) * rate;
        this.camera.y += (target.y - this.camera.y) * rate;
      }
      this.lastScale = scale;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      this.rect(0, 0, width, height, "#0a101b");
      ctx.setTransform(scale, 0, 0, scale, Math.round(width / 2 - this.camera.x * scale), Math.round(height / 2 - this.camera.y * scale));
      ctx.drawImage(this.map, 0, 0);
      this.drawLighting(model, now, pulses);
      this.drawEquipment(model, active, nearest);
      this.drawDoors(player, elapsed);
      if (active) this.drawEngineer(player, now);
      if (zoomed) this.drawOverview(player, model, width, ratio);
      return true;
    }

    drawLighting(model, now, pulses) {
      for (const room of layout.rooms) {
        const powered = model.core || model.repairs.includes(room.id);
        this.rect(room.x, room.y + 46, room.w, room.h - 46, powered ? "#62dfcb16" : "#080b1626");
        const { x, y } = layout.terminals.find((terminal) => terminal.room === room.id).lamp;
        const color = powered ? live : emergency;
        this.glow(x, y, powered ? 44 : 29, powered ? "#66ffe078" : "#ff9a4e55");
        this.rect(x - 6, y - 4, 12, 6, "#10161d");
        this.rect(x - 4, y - 3, 8, 3, color);
        this.rect(x - 3, y + 1, 6, 1, powered ? "#519887" : "#995c37");
        this.line([[room.x + 8, room.y + 8], [room.x + room.w - 9, room.y + 8]], powered ? "#65e8d2" : "#715642");
      }
      for (const id of circuits) {
        const route = branches[id];
        const powered = model.repairs.includes(id);
        this.line(route, "#101521", 5);
        this.line(route, powered ? "#4dd6bf" : "#346064", 2);
        const start = pulses[id];
        if (start !== undefined && !this.reducedMotion.matches) this.drawPulse(route, (now - start) / 1250);
      }
      if (model.core) {
        this.glow(320, 53, 102, "#5af1d16c");
        this.line([[286, 41], [301, 36], [308, 47], [322, 40], [336, 46], [345, 35], [356, 41]], "#aaffef", 2);
        this.line([[285, 57], [299, 55], [308, 61], [322, 54], [333, 64], [345, 55], [356, 57]], "#69e1d5");
      }
    }

    drawPulse(route, progress) {
      if (progress < 0 || progress > 1) return;
      const lengths = route.slice(1).map(([x, y], index) => Math.hypot(x - route[index][0], y - route[index][1]));
      let distance = progress * lengths.reduce((sum, length) => sum + length, 0);
      for (let index = 0; index < lengths.length; index++) {
        const length = lengths[index];
        if (distance <= length) {
          const [x, y] = route[index];
          const [endX, endY] = route[index + 1];
          const px = x + (endX - x) * distance / length;
          const py = y + (endY - y) * distance / length;
          this.glow(px, py, 25, "#a9fff4a5");
          this.rect(px - 3, py - 2, 6, 4, "#ddfff3");
          return;
        }
        distance -= length;
      }
    }

    drawEquipment(model, active, nearest) {
      const ctx = this.ctx;
      // Copper windings over the original coil mounts.
      for (const x of [285, 321, 356]) {
        this.rect(x - 2, 45, 4, 21, "#6f4c3c");
        for (let y = 47; y < 65; y += 3) {
          this.rect(x - 5, y, 10, 1, y % 2 ? "#de9466" : "#ad6042");
        }
        this.rect(x - 10, 41, 20, 2, model.core ? "#baffef" : "#a7b8b7");
      }
      // Workroom silhouettes, equipment drawers, and floor markings.
      this.toolRack(27, 145);
      this.toolRack(239, 340);
      this.toolRack(594, 346);
      this.line([[300, 96], [341, 96]], "#916548");
      this.line([[326, 345], [399, 345]], "#566b73");
      this.line([[520, 345], [594, 345]], "#916548");
      this.rect(512, 353, 77, 3, "#b37b48");
      for (let x = 517; x < 589; x += 8) this.rect(x, 353, 3, 3, "#3a3434");

      for (const item of objects) {
        const { x, y } = item.position;
        const focused = item === nearest;
        const usable = !item.requires || (item.requires === "core" ? model.core : model.repairs.includes(item.requires));
        const color = focused ? "#cefff4" : model.logs.includes(item.id) ? live : usable ? emergency : "#92a2aa";
        this.drawObject(item.icon, x, y, color);
        const markerY = y - 13;
        ctx.save();
        ctx.translate(x, markerY);
        ctx.rotate(Math.PI / 4);
        this.rect(-3, -3, 6, 6, "#10161d");
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.strokeRect(-3, -3, 6, 6);
        if (focused) this.rect(-1, -1, 2, 2, live);
        ctx.restore();
      }

      if (!active) {
        for (const room of layout.rooms) {
          ctx.font = "bold 7px monospace";
          const label = room.title.toUpperCase();
          const labelWidth = ctx.measureText(label).width;
          this.rect(room.x + (room.w - labelWidth) / 2 - 4, room.y + 111, labelWidth + 8, 14, "#0d1520de");
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = room.accent;
          ctx.fillText(label, room.x + room.w / 2, room.y + 118);
        }
      }
    }

    toolRack(x, y) {
      this.rect(x, y, 14, 19, "#151c26");
      this.rect(x + 1, y + 1, 12, 16, "#35424b");
      this.line([[x + 3, y + 5], [x + 10, y + 5]], "#76838a");
      this.line([[x + 3, y + 10], [x + 10, y + 10]], "#76838a");
      this.line([[x + 5, y + 5], [x + 5, y + 12]], "#d29965");
      this.line([[x + 8, y + 8], [x + 8, y + 14]], "#85c7c5");
    }

    drawObject(icon, x, y, color) {
      const rect = (dx, dy, w, h, fill) => this.rect(x + dx, y + dy, w, h, fill);
      rect(-10, -7, 20, 14, "#111923");
      rect(-9, -6, 18, 12, "#414b50");
      rect(-8, -5, 16, 10, "#222e3a");
      switch (icon) {
        case "photo":
          rect(-6, -5, 12, 10, "#e6ad76");
          rect(-5, -4, 10, 8, "#5a8c97");
          rect(-2, -3, 4, 4, "#edb889");
          rect(-4, 1, 8, 3, "#252939");
          break;
        case "medal":
          rect(-5, -5, 3, 5, "#e1a168");
          rect(2, -5, 3, 5, "#8ed4cd");
          rect(-3, 0, 6, 5, "#f3c579");
          rect(-1, 1, 2, 3, "#a96642");
          break;
        case "chess":
          for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) rect(-6 + col * 3, -6 + row * 3, 3, 3, (col + row) % 2 ? "#6d655b" : "#e6c89b");
          }
          rect(-5, -5, 2, 2, "#352a2b");
          rect(1, 0, 2, 2, "#faf0d7");
          break;
        case "book":
          rect(-6, -4, 11, 8, "#658d93");
          rect(-6, -5, 10, 7, "#d3b58a");
          rect(-4, -4, 1, 6, "#825f54");
          rect(0, -2, 3, 1, "#735f51");
          break;
        case "print":
          rect(-5, -5, 10, 4, "#eee0c2");
          rect(-7, -2, 14, 6, "#7f9ba4");
          rect(-4, 2, 8, 4, "#e1ceac");
          break;
        case "switch":
          rect(-6, 2, 12, 2, "#8c674f");
          rect(-1, -4, 3, 7, color);
          rect(-4, -5, 8, 2, "#d48856");
          break;
        case "gate":
          rect(-6, -3, 5, 1, color);
          rect(-6, 2, 5, 1, color);
          rect(-2, -4, 5, 9, "#7db197");
          rect(4, 0, 3, 1, color);
          break;
        case "bug":
          rect(-3, -3, 6, 7, "#8fcead");
          rect(-6, -1, 12, 2, color);
          rect(-4, 2, 8, 1, color);
          break;
        case "rover":
          rect(-6, -4, 12, 8, "#8b9796");
          rect(-4, -5, 2, 10, "#191e24");
          rect(3, -5, 2, 10, "#191e24");
          rect(-1, -3, 3, 2, color);
          break;
        default:
          rect(-7, -4, 14, 6, "#355967");
          rect(-5, -2, 8, 1, color);
          rect(-5, 0, 5, 1, color);
      }
    }

    drawDoors(player, elapsed) {
      const ctx = this.ctx;
      for (const door of doors) {
        const open = Math.hypot(player.x - door.x, player.y - door.y) < 29 ? 1 : 0;
        const rate = this.reducedMotion.matches ? 1 : Math.min(1, elapsed * 9);
        door.openness += (open - door.openness) * rate;
        const slat = Math.max(1, Math.round(11 * (1 - door.openness)));
        ctx.save();
        ctx.translate(door.x, door.y);
        if (!door.horizontal) ctx.rotate(Math.PI / 2);
        this.rect(-3, -14, 6, 28, "#101723");
        this.rect(-2, -13, 4, slat, "#67777a");
        this.rect(-2, 13 - slat, 4, slat, "#67777a");
        this.rect(-1, -14, 2, 2, open ? live : emergency);
        this.rect(-1, 12, 2, 2, open ? live : emergency);
        ctx.restore();
      }
    }

    drawEngineer(player, now) {
      const ctx = this.ctx;
      const x = Math.round(player.x);
      const y = Math.round(player.y);
      const frame = player.moving && !this.reducedMotion.matches ? 1 + Math.floor(now / 110) % 2 : 0;
      this.rect(x - 8, y - 4, 16, 5, "#0a0f178f");
      ctx.drawImage(this.engineer, frame * 24, player.facing * 32, 24, 32, x - 12, y - 32, 24, 32);
    }

    drawOverview(player, model, width, ratio) {
      const ctx = this.ctx;
      const scale = .095;
      ctx.setTransform(ratio, 0, 0, ratio, width - 73 * ratio, 9 * ratio);
      this.rect(0, 0, 65, 39, "#0d141ded");
      ctx.strokeStyle = "#525f62";
      ctx.lineWidth = 1;
      ctx.strokeRect(.5, .5, 64, 38);
      for (const room of layout.rooms) {
        const powered = model.core || model.repairs.includes(room.id);
        this.rect(2 + room.x * scale, 1 + room.y * scale, room.w * scale, room.h * scale, powered ? "#3d897e" : "#394b58");
      }
      this.rect(1 + player.x * scale, player.y * scale, 3, 3, "#ffc477");
    }
  }

  window.stationDeck = { Deck, objects, canStand, roomAt, circuits };
})();

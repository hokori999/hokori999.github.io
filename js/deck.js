(() => {
  "use strict";

  const layout = window.stationLayout;
  const terminals = {
    airlock: ["Shift terminal", "terminal"],
    coil: ["Coil lift", "switch"],
    logic: ["Gate console", "gate"],
    crew: ["Crew log", "terminal"],
    teaching: ["Bug Arena console", "bug"],
    robotics: ["Rover console", "rover"]
  };
  const objects = layout.terminals.map(({ room, console: position, interactFrom }) => {
    const [title, icon] = terminals[room];
    return { id: room, room, title, icon, position, at: room === "airlock" ? { x: 87, y: 108 } : interactFrom };
  });
  function device(id, room, title, icon, x, y, ax, ay, requires) {
    return {id, room, title, icon, position:{x,y}, at:{x:ax,y:ay}, requires};
  }
  objects.push(
    device("graduation","darkroom","Develop photograph","photo",735,82,735,99,"logic"),
    device("certificates","archive","Collect certificate","print",320,452,320,466,"teaching"),
    device("medal","aquatics","Swimming medal","medal",744,273,744,291,"robotics"),
    device("lab","robotics","Rover service log","book",569,330,569,310,"robotics"),
    device("chess","crew","Chessboard","chess",162,334,162,314),
    device("books","crew","Bookshelf","book",54,250,54,277),
    device("series","crew","Series player","terminal",153,248,153,277),
    device("volleyball","crew","Volleyball","ball",104,354,104,341),
    device("student","archive","University ID","photo",267,443,267,459),
    device("notebook","archive","Physics notebook","book",367,443,367,459),
    device("ambition","archive","Career notes","book",366,494,366,480),
    device("master","summit","Coil master switch","switch",322,-114,322,-99),
    device("return","summit","Return lift","switch",275,-74,275,-78)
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
  const branches = window.facilities.routes;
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
      this.photo = new Image();
      this.photo.src = "assets/portfolio/leyla-graduation.webp";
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
      let scale = ratio * Math.max(1.55, Math.min(canvas.clientWidth / 245, canvas.clientHeight / 180, 3.5));
      let target = {x:player.x, y:player.y - 12};
      for (const gate of facilities.gates) {
        const age = now - pulses[gate.id];
        if (age >= 0 && age < 1400 && !this.reducedMotion.matches) {
          const weight = Math.sin(Math.PI * age / 1400);
          target.x += (gate.x - player.x) * weight;
          target.y += (gate.y - player.y) * weight;
        }
      }
      // The lift travels along the shaft between the two landing coordinates.
      let actor=player;
      if (this.lift && !this.reducedMotion.matches) {
        const ride=Math.min(1,(now-this.lift.start)/650);
        const f=ride*ride*(3-2*ride);
        actor={...player,x:275,y:this.lift.from+(this.lift.to-this.lift.from)*f};
        target={x:actor.x,y:actor.y-12};
      }
      if(this.finalPowerAt !== undefined && !this.reducedMotion.matches) {
        const age=now-this.finalPowerAt;
        const overview=Math.max(0,Math.min(1,age/650,(3000-age)/650));
        scale+=(Math.min(width/980,height/740)-scale)*overview;
        target.x+=(324-target.x)*overview;
        target.y+=(182-target.y)*overview;
      }
      if (!this.camera || this.lastScale !== scale || this.reducedMotion.matches ||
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
      const left=Math.floor((this.camera.x-width/(2*scale))/28)*28;
      const top=Math.floor((this.camera.y-height/(2*scale))/34)*34;
      for(let x=left;x<left+width/scale+56;x+=28) for(let y=top;y<top+height/scale+68;y+=34) {
        const seed=Math.abs(x*19+y*37);
        this.rect(x+seed%23,y+seed%29,1,1,seed%3 ? "#304655" : "#748891");
      }
      ctx.drawImage(this.map, 0, 0);
      this.drawFacilities(model,now,pulses);
      this.drawLighting(model, now, pulses);
      this.worldTransform = ctx.getTransform();
      this.drawEquipment(model, active, nearest);
      this.drawDoors(player, elapsed);
      if(this.lift && !this.reducedMotion.matches) {
        this.rect(actor.x-16,actor.y-3,32,9,"#57747b");
        this.rect(actor.x-16,actor.y+5,32,2,"#e9ac69");
      }
      if (active) this.drawEngineer(actor, now);

      return true;
    }

    arrival(now) {
      if(this.reducedMotion.matches || this.arrivalAt === undefined) return 1;
      return Math.max(0,Math.min(1,(now-this.arrivalAt)/1600));
    }

    drawTram(now) {
      const ctx=this.ctx;
      const arrival=this.arrival(now);
      const drift=48*(1-Math.min(1,arrival/.65))**2;
      const metal="#57636a", copper="#ad734b", dark="#162331", light="#e4ad71";
      // Dock rails continue behind the car. The sleepers establish its speed as it brakes.
      for(let x=-416;x<8;x+=18) {
        this.rect(x,52,5,106,"#24303a");
        this.rect(x+1,151,3,5,metal);
      }
      for(const y of [53,155]) {
        this.rect(-421,y,430,3,"#72533e");
        this.rect(-421,y,430,1,"#b08d69");
      }
      ctx.save();ctx.translate(-Math.round(drift),0);
      const hull=(points,color)=>{
        ctx.beginPath();ctx.moveTo(...points[0]);
        points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle=color;ctx.fill();
      };
      hull([[-147,72],[-132,55],[-11,55],[3,67],[3,138],[-8,148],[-131,148],[-147,133]],metal);
      hull([[-144,74],[-131,58],[-12,58],[0,69],[0,136],[-10,145],[-130,145],[-144,132]],dark);
      this.rect(-132,61,121,3,copper);
      this.rect(-132,140,120,3,copper);
      this.rect(-135,86,128,50,"#2a3943");
      for(let x=-132;x<-5;x+=15) for(let y=87;y<135;y+=12) {
        this.rect(x,y,14,11,"#2e3d46");this.rect(x+1,y+1,1,1,"#6a7479");
      }
      // Drivers' instruments, vinyl seats, wheel housings and the maintenance case.
      this.rect(-141,92,10,30,"#58636a");
      this.rect(-139,93,7,9,"#162431");this.rect(-138,96,5,2,"#82c9bc");
      for(let k=0;k<4;k++) this.rect(-137,105+3*k,4,1,k%2?light:copper);
      for(const x of [-120,-93,-53]) {
        this.rect(x,124,18,12,"#121e26");this.rect(x+1,123,16,8,"#466669");
        this.rect(x+1,121,16,3,"#628182");this.rect(x+1,132,16,2,copper);
        this.rect(x+2,148,13,4,"#17222a");this.rect(x+5,152,7,2,metal);
      }
      this.rect(-27,121,16,11,"#8e623f");this.rect(-28,123,18,2,light);this.rect(-23,119,8,2,metal);
      this.rect(-125,65,114,19,"#879398");this.rect(-124,66,112,17,"#102736");
      ctx.save();ctx.beginPath();ctx.rect(-124,66,112,17);ctx.clip();
      for(let k=0;k<8;k++) this.rect(-150+k*23+drift,70+k%6,2,1,"#8db6bc");
      ctx.font="bold 6px monospace";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#ffd18a";
      ctx.fillText("TESLA STATION",-89+drift*1.5,75);ctx.restore();
      for(const x of [-119,-58,-16]) this.rect(x,64,2,21,"#6b787d");
      for(const y of [70,131]) {this.rect(-4,y,4,4,"#ffbf77");this.glow(-2,y,11,"#eb8b4259");}
      const leaf=Math.round(15*(1-Math.max(0,(arrival-.65)/.35)));
      this.rect(-3,82,5,leaf,light);this.rect(-3,112-leaf,5,leaf,light);
      for(let k=0;k<4;k++) this.rect(-16,85+k*7,2,4,light);
      ctx.font="bold 5px monospace";ctx.textAlign="center";ctx.fillStyle="#d7bea0";
      ctx.fillText("MAINTENANCE TRAM",-77,138);
      ctx.restore();
    }

    drawFacilities(model,now,pulses) {
      const t = this.reducedMotion.matches ? 0 : now/1000;
      const ctx = this.ctx;
      const label = (text,x,y,color="#c6d6cf") => {
        ctx.font="bold 6px monospace";
        ctx.textAlign="center"; ctx.textBaseline="middle";
        this.rect(x-ctx.measureText(text).width/2-3,y-5,ctx.measureText(text).width+6,10,"#101a24");
        ctx.fillStyle=color; ctx.fillText(text,x,y);
      };
      for(const x of [259,289]) this.rect(x,-64,3,92,"#465965");
      for(let y=-55;y<28;y+=12) this.rect(259,y,33,2,"#293b4a");
      for (const p of facilities.passages) {
        this.rect(p.x,p.y,p.w,p.h,"#364653");
        this.rect(p.x+2,p.y+2,p.w-4,p.h-4,"#202f3c");
      }
      for (const r of facilities.rooms) {
        if (r.id==="tram") continue;
        this.rect(r.x-2,r.y-3,r.w+4,r.h+6,"#70818a");
        this.rect(r.x,r.y,r.w,r.h,"#172434");
        for(let y=r.y+4;y<r.y+r.h-6;y+=11) this.rect(r.x+3,y,r.w-6,1,"#2e404f");
        this.rect(r.x+2,r.y+2,r.w-4,25,"#303d48");
        this.rect(r.x+4,r.y+4,r.w-8,2,model.core?"#a2f7d2":"#b68153");
        label(r.title.toUpperCase(),r.x+r.w/2,r.y+15);
      }
      this.drawTram(now);
      label("PLATFORM  →",48,89,"#f0bd76");
      for(const gate of facilities.gates) {
        const online=model.repairs.includes(gate.id);
        const progress = online ? Math.min(1,Math.max(0,(now-(pulses[gate.id]??-2000)-650)/400)) : 0;
        const length=14*(1-(this.reducedMotion.matches && online ? 1 : progress));
        ctx.save();ctx.translate(gate.x,gate.y);if(gate.vertical)ctx.rotate(Math.PI/2);
        this.rect(-3,-15,6,length,"#ba8d63");this.rect(-3,15-length,6,length,"#ba8d63");
        this.rect(-3,-18,6,2,online?"#88efcc":"#ffa65e");ctx.restore();
      }
      // Safelight and developing baths on the darkroom bench.
      this.rect(675,75,87,11,"#58626b");this.rect(675,86,87,4,"#303a41");
      for(const x of [681,697,713]) {
        this.rect(x,77,13,6,"#9b9e94");this.rect(x+1,78,11,4,"#353742");
      }
      this.rect(758,63,14,4,"#cf7757");this.glow(764,68,24,"#ba604b64");
      // Archive paper cabinet and printer carriage.
      for(const x of [258,272,355,369]) {
        this.rect(x,438,12,22,"#54656b");
        for(let y=440;y<459;y+=6) this.rect(x+2,y,8,3,"#25323a");
      }
      this.rect(302,447,36,11,"#5a6669");
      this.rect(305,444,30,6,"#303e46");this.rect(313,450,14,3,"#111e26");
      label("↓ CREW ARCHIVE",349,356,"#a8c5c1");
      label("DARKROOM →",573,150,"#d6b89e");
      label("LOCKER →",570,349,"#acd7d6");
      label("COIL LIFT",275,150);
      this.rect(256,105,38,2,"#a3aaa0");this.rect(256,105,2,15,"#a3aaa0");this.rect(292,105,2,15,"#a3aaa0");
      // Pump impeller, observation glass and the moving reflections on the locker.
      this.rect(673,260,53,24,"#0c1d2b");
      if(model.repairs.includes("robotics")) {
        for(let k=0;k<5;k++) this.rect(676+(k*9+t*8)%41,264+k*3,8,1,"#74c3c2");
        ctx.save();ctx.translate(687,274);ctx.rotate(t*2);
        this.rect(-7,-1,14,3,"#d8995f");this.rect(-1,-7,3,14,"#d8995f");ctx.restore();
        this.glow(744,270,15,"#edc97880");
      }
      if(model.repairs.includes("teaching") && !model.logs.includes("certificates")) {
        const feed=Math.max(0,Math.min(1,(now-(pulses.teaching??-2000))/1300));
        this.rect(315,452,10,4+feed*12,"#efe3ba");
        this.rect(317,455,6,1,"#94794c");
      }
      for(let i=0;i<6;i++) this.rect(312,-144+i*4,21,2,"#ca8854");
      this.rect(307,-146,31,3,model.core?"#acffef":"#80959e");
      for (const [index,x] of [278,322,366].entries()) {
        const active=model.repairs.includes(circuits[index]);
        this.rect(x-8,-153,16,5,active?"#6bdadc":"#354752");
        this.line([[x,-151],[x,-147],[322,-147]],active?"#68d6cd":"#45525c");
      }
      if(model.core) {
        this.glow(322,-144,48,"#7aeeddb0");
        for (const side of [-1,1]) {
          const offset=2*Math.sin(t*2);
          this.line([[322,-145],[322+side*9,-153+offset],[322+side*13,-149],[322+side*27,-155-offset],[322+side*37,-151]],"#affaff",1.5);
        }
        for(let i=0;i<12;i++) this.rect(297+(i*13)%48,-135-(i*7+t*6)%25,1,1,"#a3e8ec");
      }
      // Glass-fronted swimming trophy cabinet surrounding the medal mount.
      this.line([[730,282],[730,260],[758,260],[758,282],[730,282]],"#829ca5");
      this.rect(731,281,27,2,"#a47d55");
      const next=["logic","teaching","robotics"].find(id=>!model.repairs.includes(id));
      if(next) {
        const object=objects.find(o=>o.id===next);
        this.glow(object.at.x,object.at.y,13+2*Math.sin(t*2),"#e7aa5966");
      }
    }

    drawLighting(model, now, pulses) {
      for (const room of layout.rooms) {
        const powered = model.core || model.repairs.includes(room.id);
        this.rect(room.x, room.y + 46, room.w, room.h - 46, powered ? "#62dfcb16" : "#080b1626");
        const terminal = layout.terminals.find((terminal) => terminal.room === room.id);
        if (!terminal) continue;
        const {x,y}=terminal.lamp;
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
      if(this.finalPowerAt !== undefined) {
        for(const [index,[x,y]] of [[485,135],[275,330],[485,330]].entries()) {
          const route=[[x,y],[x, y<200?96:292],[320,y<200?96:292],[320,96],[275,96],[275,-72],[322,-72],[322,-144]];
          this.line(route,model.core?"#56c7ad":"#477378",1);
          if(!this.reducedMotion.matches) this.drawPulse(route,(now-this.finalPowerAt-index*80)/1250);
        }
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
        const beat = focused && !this.reducedMotion.matches ? (1-Math.cos(performance.now()/330))/2 : 0;
        this.drawObject(item.icon, x, y-(item.id==="volleyball"?Math.round(4*beat):0), color);
        if(item.id==="chess") {
          const file=Math.round(beat)*3;
          this.rect(x-4+file,y-4,3,2,"#f1dbb1");this.rect(x-3+file,y-6,2,3,"#f1dbb1");
        }
        if(item.id==="series") {
          this.rect(x-8,y-5,16,10,"#7f6857");this.rect(x-6,y-4,11,7,focused?"#86dacf":"#334852");
          this.rect(x-5,y-3+Math.round(beat*3),8,1,"#628a8d");
        }
        if(item.id==="books" && focused) {
          this.rect(x,y-5,2+Math.round(4*beat),8,"#ead6a9");this.rect(x-5,y-5,5,8,"#d6c09a");
        }
        if(item.id==="graduation" && model.logs.includes("graduation") && this.photo.naturalWidth) ctx.drawImage(this.photo,x-5,y-7,10,14);
        if(item.id==="medal" && model.repairs.includes("robotics")) {
          const reflection=this.reducedMotion.matches ? 1 : (1+Math.sin(performance.now()/650))/2;
          this.rect(x+1,y,2,2,"rgba(255,247,189,"+reflection+")");
        }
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

      {
        for (const room of layout.rooms.filter(r => !facilities.rooms.includes(r))) {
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
        case "ball":
          rect(-5,-4,10,8,"#d6d7bb"); rect(-1,-4,2,8,"#56778c"); break;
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
      const drift=roomAt(player)?.id==="tram" ? 48*(1-Math.min(1,this.arrival(now)/.65))**2 : 0;
      const x = Math.round(player.x-drift);
      const y = Math.round(player.y) - Number(!player.moving && !this.reducedMotion.matches && Math.sin(now / 500) > .75);
      const frame = player.moving && !this.reducedMotion.matches ? 1 + Math.floor(now / 110) % 2 : 0;
      this.rect(x - 8, y - 4, 16, 5, "#0a0f178f");
      ctx.drawImage(this.engineer, frame * 24, player.facing * 32, 24, 32, x - 12, y - 32, 24, 32);
    }


  }

  window.stationDeck = { Deck, objects, canStand, roomAt, circuits };
})();

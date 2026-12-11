(() => {
  "use strict";
  const { logs, projects } = window.portfolio;
  const stories = {
    graduation:{ title:"The graduation photograph", text:logs.graduation.text, short:"I graduated from ADA School with a 2.98 GPA. Now I’m studying for my BSEEE at ADA University." },
    notebook:{title:"From physics to the workbench",text:logs.notebook.text,short:"What I love about physics is the moment a calculation turns into a prediction."},
    certificates:{title:"The participation certificate",text:projects.teaching.text,short:"I translated the Bug Arena slides into Azerbaijani and adapted them for our lesson."},
    medal:{title:"The swimming medal",text:logs.medal.text,short:"Before university, I swam competitively and earned medals. Choosing engineering as my career changed where I put my time."},
    lab:{title:"The rover’s service log",text:projects.robotics.text,short:"I contacted faculty, reserved the sessions, and coordinated the arrangements. I also helped write the robot’s code."},
    chess:{title:"The chessboard",text:logs.chess.text,short:"Chess and a long-running story both give me a reason to pay attention to an earlier move."},
    books:{title:"Bookshelf",text:logs.chess.text,short:"When I have an evening away from coursework, I like to play chess, read, or watch a series."},
    series:{title:"Series player",text:logs.chess.text,short:"Game of Thrones is one of my favourites."},
    volleyball:{title:"Volleyball",text:logs.medal.text,short:"Swimming is a hobby for me now, and I also play volleyball for fun."},
    future:{title:"A note to my future self",text:logs.future.text,short:logs.future.text.split(". ")[0]+"."}
  };
  const response = {
    logic:"The Graduation Darkroom door has power. Walk east from the relay and use the developing tray.",
    teaching:"The certificate printer has power. Walk south from the Teaching Deck and collect the printout.",
    robotics:"The pump is running. Follow the pipe east into the Aquatics Locker."
  };
  const titles = {logic:"Gate console",teaching:"Bug Arena",robotics:"Pump delivery"};
  const hints = {
    logic:"The AND channel needs both inputs high. The OR alarm needs both inputs low.",
    teaching:"Try Forward 1, Turn left, then Forward 2.",
    robotics:"Turn left about 60 degrees at the bend to deliver the replacement part."
  };
  const entry = (id) => '<details class="entry"><summary>'+stories[id].title+'</summary><p>'+stories[id].text+'</p></details>';
  function archive() {
    return Object.entries(projects).map(([id,p]) => `<article class="archive-record">
      <p class="eyebrow">SITE 1101 · Project ${p.number}${id==="teaching"?" · Hour of Code":""}</p><h3>${p.title}</h3><p>${p.text}</p>
      <figure><img src="assets/portfolio/${p.image}" alt="${p.alt}"><figcaption>${p.caption}</figcaption></figure>
      ${p.thumbnail ? '<figure><img src="assets/portfolio/'+p.thumbnail+'" alt="Opening title of the team video"><figcaption>Team video thumbnail</figcaption></figure>' : ''}
      <a class="button primary" href="${p.video}">Watch project video ↗</a> <a href="index.html?room=${id}">Visit ${p.room}</a>
      </article>`).join("");
  }
  function missionArchive(api) {
    api.panel("Station records","Mission archive",archive());
  }
  function portfolio(api) {
    api.panel("Instructor access","Read portfolio",`<img class="reader-photo" src="assets/portfolio/leyla-graduation.webp" alt="Leyla at her ADA School graduation"><h3>Leyla Babayeva</h3><p>I’m Leyla, a first-year Electrical and Electronics Engineering student at ADA University. Physics is what drew me here.</p><h3>Personal field journal</h3>
      ${["graduation","notebook","medal","chess","future"].map(entry).join("")}<h3>Mission archive</h3>${archive()}`);
  }
  function journal(api) {
    const discovered=Object.keys(stories).filter(id=>api.model.logs.includes(id));
    api.panel("Crew Archive","Field journal",discovered.length ? discovered.map(entry).join("") : "<p>Your field journal is empty. Inspect objects aboard the station to collect Leyla’s stories.</p>");
  }
  function discover(id,api) {
    const first=!api.model.logs.includes(id);
    const ids=id==="graduation"?["graduation","notebook"]:[id];
    ids.forEach(key=>{if(!api.model.logs.includes(key)) api.model.logs.push(key);});
    api.save();api.updateStatus();
    const photo=id==="graduation" ? `<img class="reader-photo ${first?"develop":""}" src="assets/portfolio/leyla-graduation.webp" alt="Developed photograph of Leyla at her ADA School graduation">` : "";
    api.panel("Leyla’s field journal",stories[id].title,`${photo}<p>${stories[id].short}</p>
      ${id==="graduation"?"<p>"+stories.notebook.short+"</p>":""}${ids.map(entry).join("")}
      <div class="dialog-actions"><button class="button" data-journal>Open field journal</button></div>`, body=>{
      body.querySelector("[data-journal]").onclick=()=>journal(api);
    });
    document.querySelector("#station-dialog").classList.add("discovery");
  }
  function play(id,api) {
    const puzzle=window.stationPuzzles[id];
    api.panel(projects[id].room,titles[id],puzzle.markup,body=>puzzle.run(body,()=>{
      const first=api.repair(id);
      if(first) api.close();
      else api.panel(projects[id].room,"Test complete","<p>"+response[id]+"</p>");
    },api.motion));
  }
  function open(item,api) {
    const {id}=item;
    if(item.requires && !api.model.repairs.includes(item.requires)) {
      api.panel(item.title,"Waiting for power","<p>Repair the "+projects[item.requires].room+" to use this equipment.</p>");
    } else if(stories[id]) discover(id,api);
    else if(projects[id]) play(id,api);
    else if(id==="crew") journal(api);
    else if(id==="return") api.ride(false);
    else if(id==="coil") {
      if(api.model.repairs.length===3) api.ride(true);
      else api.panel("Lift hall","Coil lift","<p>Restore all three circuits to power the lift. Remaining stations: "+Object.keys(projects).filter(key=>!api.model.repairs.includes(key)).map(key=>projects[key].room).join(", ")+".</p>");
    } else if(id==="master") {
      if(api.model.core) discover("future",api);
      else api.panel("Tesla coil","Master switch",'<p>All three circuits are ready.</p><button class="button primary" data-energize>Energize Tesla coil</button>',body=>{
        body.querySelector("[data-energize]").onclick=()=>api.energize(()=>discover("future",api));
      });
    } else api.panel("Arrivals","Shift terminal","<p>Walk east to the Logic Relay, south to Crew Quarters, or follow the lower corridor to the Teaching Deck and Motor Bay. Repair all three circuits to power the coil lift.</p>");
  }
  window.stationMissions={open,journal,portfolio,projects:missionArchive,hint:(id,model)=>model.repairs.includes(id)?undefined:hints[id]};
})();

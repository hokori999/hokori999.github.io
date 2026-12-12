(() => {
  "use strict";
  const { projects } = window.portfolio;
  const stories = {
    ...window.stationMemories,
    certificates:{title:"The participation certificate",text:projects.teaching.text},
    lab:{title:"The rover’s service log",text:projects.robotics.text}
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
    api.reader("Station records","Mission archive",archive());
  }
  const academic = ["student","graduation","notebook","future"];
  const hobbies = Object.keys(stories).filter(id => stories[id].token);
  function about(api) {
    api.reader("Crew Archive","About Leyla",`<div class="archive-identity"><img class="reader-photo" src="assets/portfolio/leyla-graduation.webp" alt="Leyla’s ADA School graduation"><h3>Leyla Babayeva</h3><p>First-year BSEEE student · ADA University</p></div>
      <h3>Academic memories</h3>${academic.map(entry).join("")}<h3>Off duty</h3>${hobbies.map(entry).join("")}
      <div class="dialog-actions"><button class="button primary" data-leave>Explore the archive →</button></div>`,body=>{
      body.querySelector("[data-leave]").onclick=api.close;
    });
  }
  function portfolio(api) {
    api.reader("Instructor access","Read portfolio",`<img class="reader-photo" src="assets/portfolio/leyla-graduation.webp" alt="Leyla at her ADA School graduation"><h3>Leyla Babayeva</h3><p>I’m Leyla, a first-year Electrical and Electronics Engineering student at ADA University. Physics is what drew me here.</p><h3>Personal field journal</h3>
      ${[...academic,...hobbies].map(entry).join("")}<h3>Mission archive</h3>${archive()}`);
  }
  function journal(api) {
    const discovered=Object.keys(stories).filter(id=>api.model.logs.includes(id));
    api.panel("Crew Archive","Field journal",discovered.length ? (hobbies.every(key=>api.model.logs.includes(key)) ? "<p class=repair-banner>Beyond the Circuit · All five hobby keepsakes</p>" : "") + discovered.map(entry).join("") + (api.model.finalCurrent ? '<button class="button" data-reward>View your achievement badge</button>' : "") : "<p>Your field journal is empty. Inspect objects aboard the station to collect Leyla’s stories.</p>", body => {
      const badge = body.querySelector("[data-reward]");
      if (badge) badge.onclick = () => window.finalCurrent.reward(api,stories);
    });
  }
  function discover(id,api) {
    const first=!api.model.logs.includes(id);
    const ids=id==="graduation"?["graduation","notebook"]:[id];
    ids.forEach(key=>{if(!api.model.logs.includes(key)) api.model.logs.push(key);});
    api.save();api.updateStatus();
    const story=stories[id];
    const photo=id==="graduation" ? `<img class="reader-photo ${first?"develop":""}" src="assets/portfolio/leyla-graduation.webp" alt="Leyla at her ADA School graduation">` : "";
    const token=story.token ? `<div class="memento ${id}"><i aria-hidden="true">${story.art}</i><span>${story.token} · Collected</span></div>` : "";
    const secret=first && story.token && hobbies.every(key=>api.model.logs.includes(key)) ? '<p class="repair-banner">Secret achievement unlocked · Beyond the Circuit</p>' : "";
    api.panel("Leyla’s field journal",story.title,`${photo}${token}<p>${story.text}</p>${secret}
      ${id==="graduation"?entry("notebook"):""}<div class="dialog-actions"><button class="button" data-journal>Open field journal</button></div>`,body=>{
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
    else if(id==="crew") about(api);
    else if(id==="ambition") discover("future",api);
    else if(id==="return") api.ride(false);
    else if(id==="coil") {
      if(api.model.repairs.length===3) api.ride(true);
      else api.panel("Lift hall","Coil lift","<p>Restore all three circuits to power the lift. Remaining stations: "+Object.keys(projects).filter(key=>!api.model.repairs.includes(key)).map(key=>projects[key].room).join(", ")+".</p>");
    } else if(id==="master") {
      const reward = () => window.finalCurrent.reward(api,stories);
      if(api.model.finalCurrent) reward();
      else window.finalCurrent.synchronize(api,reward);
    } else api.panel("Arrivals","Shift terminal","<p>Walk east to the Logic Relay, south to Crew Quarters, or follow the lower corridor to the Teaching Deck and Motor Bay. Repair all three circuits to power the coil lift.</p>");
  }
  window.stationMissions={open,journal,portfolio,about,projects:missionArchive,hint:(id,model)=>model.repairs.includes(id)?undefined:hints[id]};
})();

(() => {
  "use strict";

  const channels = [
    { name: "Logic Relay", project: "Logic Gates", phase: 1 },
    { name: "Teaching Deck", project: "Hour of Code", phase: 4 },
    { name: "Motor Bay", project: "Robotics", phase: 3 }
  ];

  function waveform(phase) {
    return Array.from({length: 81}, (_, x) => {
      const y = 15 - 11 * Math.sin(x / 80 * Math.PI * 2 + phase * Math.PI / 3);
      return x + "," + y.toFixed(1);
    }).join(" ");
  }

  function synchronize(api, complete) {
    const phases = channels.map(channel => channel.phase);
    const rows = channels.map((channel, i) => `<fieldset class="phase"><legend>${channel.name} · ${channel.project}</legend>
      <svg viewBox="0 0 80 30" preserveAspectRatio="none" aria-hidden="true"><polyline class="reference" points="${waveform(0)}"/><polyline data-wave="${i}"/></svg>
      <div class="phase-controls"><button class="button" data-channel="${i}" data-step="-1" aria-label="Retard ${channel.name} by 60 degrees">−60°</button>
      <output data-reading="${i}"></output><button class="button" data-channel="${i}" data-step="1" aria-label="Advance ${channel.name} by 60 degrees">+60°</button></div></fieldset>`).join("");
    api.panel("Tesla coil chamber", "The Final Current", `<p>Align all three turquoise waveforms with the dashed reference at 0°. Each tap shifts one source by 60°.</p>${rows}
      <button class="button primary" data-sync>Synchronize the coil</button><p role="status" data-feedback></p>`, body => {
      const paint = i => {
        body.querySelector('[data-wave="'+i+'"]').setAttribute("points", waveform(phases[i]));
        body.querySelector('[data-reading="'+i+'"]').textContent = phases[i] ? phases[i] * 60 + "°" : "0° · aligned";
      };
      phases.forEach((_, i) => paint(i));
      body.querySelectorAll("[data-step]").forEach(button => {
        button.onclick = () => {
          const i = Number(button.dataset.channel);
          phases[i] = (phases[i] + Number(button.dataset.step) + 6) % 6;
          paint(i);
          body.querySelector("[data-feedback]").textContent = "";
        };
      });
      body.querySelector("[data-sync]").onclick = () => {
        const missing = channels.filter((_, i) => phases[i] !== 0);
        if (missing.length) body.querySelector("[data-feedback]").textContent = "Adjust " + missing.map(c => c.name).join(", ") + " to reach 0°.";
        else api.energize(complete);
      };
    });
  }

  function reward(api, stories) {
    const collected = Object.keys(stories).filter(id => api.model.logs.includes(id));
    const beyond = Object.keys(stories).filter(id => stories[id].token).every(id => collected.includes(id));
    api.panel("MISSION COMPLETE", "TESLA STATION FULLY POWERED", `<section class="reward">
      <img width="180" height="180" src="assets/rewards/master-of-the-current.png" alt="Hexagonal copper and electric-blue badge with a lightning bolt over a Tesla coil">
      <p class="eyebrow">100% POWER RESTORED</p><h3>MASTER OF THE CURRENT</h3>
      <a class="button" href="assets/rewards/master-of-the-current.png" download="Master of the Current.png">Download badge · PNG</a></section>
      <h3>Shift report</h3><p>${channels.map(c => c.name+" ✓").join(" · ")} · The Final Current ✓</p>
      <details class="entry"><summary>Collected memories · ${collected.length} / ${Object.keys(stories).length}</summary>
      <ul>${collected.map(id => "<li>"+stories[id].title+"</li>").join("")}</ul></details>
      ${beyond ? "<p class='repair-banner'>Secret achievement · Beyond the Circuit</p>" : ""}
      <h3>From Leyla</h3><p>Thank you for taking this shift with me. I wanted you to see what my team worked on and what I learned along the way. I hope you’ll remember the moment you got something working here.</p>
      <p>${stories.future.text}</p><div class="dialog-actions"><button class="button primary" data-continue>Continue Exploring</button><button class="button" data-again>Play Again</button></div>`, body => {
      body.querySelector("[data-continue]").onclick = api.close;
      body.querySelector("[data-again]").onclick = () => api.reset(() => reward(api,stories));
    });
  }
  window.finalCurrent = {synchronize, reward};
})();

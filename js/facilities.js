// Extensions share the floor coordinates, collision map and camera of the supplied deck.
(() => {
  const layout = window.stationLayout;
  const rooms = [
    {id:"tram",title:"Maintenance tram",x:-130,y:57,w:133,h:91},
    {id:"darkroom",title:"Graduation Darkroom",x:662,y:44,w:128,h:115,requires:"logic"},
    {id:"archive",title:"Crew Archive",x:247,y:415,w:145,h:99,requires:"teaching"},
    {id:"aquatics",title:"Aquatics Locker",x:662,y:240,w:128,h:115,requires:"robotics"},
    {id:"summit",title:"Tesla coil",x:253,y:-157,w:136,h:101}
  ];
  const passages = [
    {x:-4,y:83,w:28,h:26},{x:616,y:82,w:50,h:28},
    {x:97,y:368,w:28,h:124},{x:97,y:466,w:156,h:26},{x:306,y:368,w:28,h:54},{x:616,y:278,w:50,h:28}
  ];
  const gates = [
    {id:"logic",x:646,y:96},{id:"teaching",x:320,y:395,vertical:true},{id:"robotics",x:646,y:292}
  ];
  const routes = {
    logic:[[485,135],[512,135],[512,99],[646,99],[706,99],[706,82]],
    teaching:[[275,330],[310,330],[310,355],[320,355],[320,395],[320,453]],
    robotics:[[485,330],[536,330],[536,294],[646,294],[700,294],[700,268],[742,268]]
  };
  layout.rooms.find(room => room.id === "coil").title = "Coil lift hall";
  layout.rooms.push(...rooms);
  layout.walkable.push(...rooms,...passages);
  function blocked(x,y,repairs) {
    return gates.some(g => !repairs.includes(g.id) && Math.abs(x-g.x)<(g.vertical?18:6) && Math.abs(y-g.y)<(g.vertical?6:18));
  }
  window.facilities={rooms,passages,gates,routes,blocked};
})();

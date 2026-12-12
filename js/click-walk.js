// Short four-direction routes let a pointer reach the same walkable tiles as the keys.
window.stationPath = function(start, goal, allowed) {
  const step = 5;
  const origin = {x:start.x,y:start.y,parent:null};
  const frontier = [origin];
  const visited = new Set(["0,0"]);
  for (let i=0; i<frontier.length && i<12000; i++) {
    const tile = frontier[i];
    if (Math.hypot(tile.x-goal.x,tile.y-goal.y)<step) {
      const path=[];
      for(let p=tile;p.parent;p=p.parent) path.push({x:p.x,y:p.y});
      return path.reverse();
    }
    for(const [dx,dy] of [[0,step],[0,-step],[step,0],[-step,0]]) {
      const x=tile.x+dx, y=tile.y+dy;
      const key=Math.round((x-start.x)/step)+","+Math.round((y-start.y)/step);
      if(visited.has(key)) continue;
      visited.add(key);
      if(allowed(x,y)) frontier.push({x,y,parent:tile});
    }
  }
  return null;
};

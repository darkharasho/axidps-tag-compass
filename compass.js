// Tag compass: where the commander is from where your camera looks, and markers over downed
// squad mates (pure, tested with node). Loaded in a page it sets `tagCompass`.
(function (root) {
  "use strict";

  const M_PER_UNIT = 0.0254; // the game's distances are in inches
  const MAX_MARKERS = 64;

  // The arrow to `target` from `from`, on the ground plane (x east, z north): degrees clockwise
  // from where the camera looks (−180..180), the horizontal distance and the height difference
  // in metres.
  function pointer(from, camFront, target) {
    const dx = target[0] - from[0], dz = target[2] - from[2];
    const bearing = Math.atan2(dx, dz);
    const heading = Math.atan2(camFront[0], camFront[2]);
    let a = (bearing - heading) * 180 / Math.PI;
    while (a > 180) a -= 360;
    while (a <= -180) a += 360;
    return {angle: a, dist: Math.hypot(dx, dz), dy: target[1] - from[1]};
  }

  function units(m, how) {
    if (how === "metres") return m < 10 ? `${(Math.round(m * 10) / 10)} m` : `${Math.round(m)} m`;
    return Math.round(m / M_PER_UNIT).toLocaleString("en-US");
  }

  // World markers for downed (and, with opts.dead, dead) squad mates; never you.
  function markers(squad, opts) {
    const o = Object.assign({down: true, dead: false, mine: false}, opts || {});
    const members = squad && Array.isArray(squad.members) ? squad.members : [];
    const me = members.find(m => m.me);
    const out = [];
    for (const m of members) {
      if (m.me || !m.account) continue;
      if (o.mine && me && m.group !== me.group) continue;
      if (m.state === "down" && o.down) {
        out.push({at: {account: m.account}, shape: "ring", color: "#e69f00", size: 26, label: "Down", maxDistance: 90});
      } else if (m.state === "dead" && o.dead) {
        out.push({at: {account: m.account}, shape: "square", color: "#9aa1ab", size: 18, label: "Dead", maxDistance: 90});
      }
      if (out.length >= MAX_MARKERS) break;
    }
    return out;
  }

  // Follows the commander through the position feed. update() returns {state} with the arrow:
  // "live" (seen now), "stale" (out of range: the last place seen), "away" (never seen since
  // they took the tag), "self" (you are the commander) or "none" (no commander).
  function tracker() {
    let who = null, last = null, lastMap = null;
    return {
      update(position, squad) {
        let cmd = squad && squad.commander;
        // The feed loses the commander for a while (out of range, respawning, axidps 1.0.14
        // forgetting tags every 10 s): keep following them while they are in the squad.
        const members = squad && Array.isArray(squad.members) ? squad.members : [];
        if (!cmd && who && members.some(m => m.account === who)) cmd = who;
        // The tag is read from the markers of players loaded near you: a commander out of render
        // range has none. The squad's leader is its commander, wherever they are.
        if (!cmd) {
          const lead = members.find(m => m.role === "commander" && m.account);
          if (lead) cmd = lead.account;
        }
        if (!cmd) { who = null; last = null; return {state: "none"}; }
        if (cmd !== who) { who = cmd; last = null; }
        // A spot seen on another map means nothing here.
        const map = position ? position.map : null;
        if (map != null && map !== lastMap) { last = null; lastMap = map; }
        const list = position && Array.isArray(position.squad) ? position.squad : [];
        const mine = list.find(s => s.me);
        if ((mine && mine.account === cmd) || members.some(m => m.me && m.account === cmd)) return {state: "self"};
        const seen = list.find(s => s.account === cmd);
        if (seen) last = seen.pos;
        const av = position && position.avatar && position.avatar.pos;
        const cam = position && position.camera && position.camera.front;
        if (!last || !av || !cam) return {state: seen ? "live" : "away"};
        return Object.assign({state: seen ? "live" : "stale"}, pointer(av, cam, last));
      },
    };
  }

  const api = {pointer, units, markers, tracker, M_PER_UNIT};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.tagCompass = api;
})(typeof window !== "undefined" ? window : globalThis);

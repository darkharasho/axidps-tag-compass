// Writes dev/preview.html: compass.html with a stand-in SDK, you facing north and the commander
// to the north-east, for checking the look outside the game. `node dev/preview.js`.
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..");
let html = fs.readFileSync(path.join(dir, "compass.html"), "utf8");
const stub = `<script>
const H = {};
window.axidps = {on(t, f) { (H[t] = H[t] || []).push(f); }, ready(f) { setTimeout(() => { f(); feed(); }, 0); },
  events: ["position", "squad", "game"], world: {set(m) { console.log("world.set", JSON.stringify(m)); }, clear() {}}};
const emit = (t, v) => (H[t] || []).forEach(f => f(v));
function feed() {
  emit("settings", {farther: "1200", units: "game units"});
  emit("game", {mode: "wvw"});
  emit("squad", {commander: ":Tag.1", members: [{account: ":Me.2", me: true, group: 1, state: "up"},
    {account: ":Tag.1", group: 1, state: "up"}, {account: ":Jo.3", group: 1, state: "down"}]});
  emit("position", {avatar: {pos: [0, 0, 0]}, camera: {front: [0, -0.3, 0.95]},
    squad: [{account: ":Tag.1", pos: [40, 9, 40]}, {account: ":Me.2", me: true, pos: [0, 0, 0]}]});
}
</script>`;
html = html.replace('<script src="/_sdk/axidps.js"></script>', stub).replace('src="compass.js"', 'src="../compass.js"');
html = html.replace("<style>", `<style>:root{--bg:#1b1f27;--raise:#2a303b;--line:#3a4150;--line-hi:#5a6476;--text:#d8dde6;--title:#fff;--dim:#8b93a3;--accent:#e0a040;--fs:13px} body{background:var(--bg);color:var(--text);font:13px sans-serif}`);
fs.writeFileSync(path.join(__dirname, "preview.html"), html);
console.log("wrote dev/preview.html");

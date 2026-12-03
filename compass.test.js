const test = require("node:test");
const assert = require("node:assert");
const C = require("./compass.js");

const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test("arrow_straight_ahead", () => {
  // Camera looks north (+z); the tag is 30 m north: arrow up, 30 m.
  const r = C.pointer([0, 0, 0], [0, -0.3, 0.95], [0, 0, 30]);
  assert.ok(near(r.angle, 0, 1e-9), r.angle);
  assert.ok(near(r.dist, 30));
  assert.strictEqual(r.dy, 0);
});

test("arrow_right_left_behind", () => {
  const north = [0, 0, 1];
  assert.ok(near(C.pointer([0, 0, 0], north, [10, 0, 0]).angle, 90), "east is to the right");
  assert.ok(near(C.pointer([0, 0, 0], north, [-10, 0, 0]).angle, -90), "west is to the left");
  assert.ok(near(Math.abs(C.pointer([0, 0, 0], north, [0, 0, -10]).angle), 180), "south is behind");
  // Camera looking east: a tag to the north is on the left.
  assert.ok(near(C.pointer([0, 0, 0], [1, 0, 0], [0, 0, 10]).angle, -90));
});

test("height_and_horizontal_distance", () => {
  const r = C.pointer([0, 10, 0], [0, 0, 1], [3, 22, 4]);
  assert.ok(near(r.dist, 5));
  assert.ok(near(r.dy, 12));
});

test("units", () => {
  assert.strictEqual(C.units(30.48, "game units"), "1,200");
  assert.strictEqual(C.units(30.48, "metres"), "30 m");
  assert.strictEqual(C.units(1.2, "metres"), "1.2 m");
});

const member = (account, group, state, o = {}) => Object.assign({account, name: account, group, state, me: false, here: true}, o);
const SQ = {members: [member(":me.1", 1, "down", {me: true}), member(":a.2", 1, "down"), member(":b.3", 2, "down"),
  member(":c.4", 1, "dead"), member(":d.5", 1, "up")], commander: ":d.5"};

test("markers_downed_only_by_default", () => {
  const m = C.markers(SQ, {});
  assert.deepStrictEqual(m.map(x => x.at.account), [":a.2", ":b.3"], "never yourself, never the dead by default");
  assert.deepStrictEqual(Object.assign({}, m[0], {at: null}),
    {at: null, shape: "ring", color: "#e69f00", size: 26, label: "Down", maxDistance: 90});
});

test("markers_dead_and_group", () => {
  const m = C.markers(SQ, {dead: true, mine: true});
  assert.deepStrictEqual(m.map(x => [x.at.account, x.label]), [[":a.2", "Down"], [":c.4", "Dead"]]);
  assert.deepStrictEqual(C.markers(SQ, {down: false}), []);
  assert.deepStrictEqual(C.markers(null, {}), []);
});

test("markers_capped_at_64", () => {
  const many = {members: Array.from({length: 80}, (_, i) => member(`:p.${i}`, 1, "down"))};
  assert.strictEqual(C.markers(many, {}).length, 64);
});

test("target: the commander's position, kept when out of range", () => {
  const t = C.tracker();
  const pos = (sq) => ({avatar: {pos: [0, 0, 0]}, camera: {front: [0, 0, 1]}, squad: sq});
  assert.deepStrictEqual(t.update(pos([]), {commander: null}), {state: "none"});
  let r = t.update(pos([{account: ":d.5", pos: [0, 0, 50]}]), {commander: ":d.5"});
  assert.strictEqual(r.state, "live");
  assert.ok(near(r.dist, 50));
  r = t.update(pos([]), {commander: ":d.5"});
  assert.strictEqual(r.state, "stale", "the last known spot, greyed");
  assert.ok(near(r.dist, 50));
  assert.deepStrictEqual(t.update(pos([]), {commander: ":x.9"}), {state: "away"}, "a new commander never seen");
  r = t.update(pos([{account: ":me.1", me: true, pos: [0, 0, 0]}]), {commander: ":me.1"});
  assert.deepStrictEqual(r, {state: "self"}, "you are the commander");
});

test("last_seen_spot_is_per_map", () => {
  const t = C.tracker();
  const sq = {commander: ":d.5", members: []};
  const pos = (map, list) => ({map, avatar: {pos: [0, 0, 0]}, camera: {front: [0, 0, 1]}, squad: list});
  assert.strictEqual(t.update(pos(38, [{account: ":d.5", pos: [0, 0, 50]}]), sq).state, "live");
  assert.strictEqual(t.update(pos(38, []), sq).state, "stale");
  assert.deepStrictEqual(t.update(pos(1099, []), sq), {state: "away"}, "a new map forgets the old spot");
});

test("no_position_yet", () => {
  const t = C.tracker();
  assert.deepStrictEqual(t.update(null, {commander: ":d.5", members: []}), {state: "away"});
  assert.deepStrictEqual(t.update(null, null), {state: "none"});
});

// axidps 1.0.14 sends `commander: null` while the tag is still up: it forgets tags on the
// map re-push every 10 s, and while the commander is out of range or respawning.
test("commander_kept_while_the_feed_drops_the_tag", () => {
  const t = C.tracker();
  const pos = (list) => ({map: 38, avatar: {pos: [0, 0, 0]}, camera: {front: [0, 0, 1]}, squad: list});
  const rows = [member(":me.1", 1, "up", {me: true}), member(":d.5", 1, "up")];
  assert.strictEqual(t.update(pos([{account: ":d.5", pos: [0, 0, 50]}]), {commander: ":d.5", members: rows}).state, "live");
  let r = t.update(pos([{account: ":d.5", pos: [0, 0, 60]}]), {commander: null, members: rows});
  assert.strictEqual(r.state, "live", "still pointing while in the squad");
  assert.ok(near(r.dist, 60));
  r = t.update(pos([]), {commander: null, members: [rows[0], member(":d.5", 1, "up", {here: false})]});
  assert.strictEqual(r.state, "stale", "out of range: the last spot");
  assert.ok(near(r.dist, 60));
  assert.deepStrictEqual(t.update(pos([]), {commander: null, members: [rows[0]]}), {state: "none"}, "left the squad");
});

test("commander_handover_follows_the_new_tag", () => {
  const t = C.tracker();
  const pos = (list) => ({map: 38, avatar: {pos: [0, 0, 0]}, camera: {front: [0, 0, 1]}, squad: list});
  const rows = [member(":me.1", 1, "up", {me: true}), member(":a.2", 1, "up"), member(":b.3", 2, "up")];
  assert.strictEqual(t.update(pos([{account: ":a.2", pos: [0, 0, 50]}]), {commander: ":a.2", members: rows}).state, "live");
  assert.strictEqual(t.update(pos([{account: ":a.2", pos: [0, 0, 50]}]), {commander: null, members: rows}).state, "live");
  const both = [{account: ":a.2", pos: [0, 0, 50]}, {account: ":b.3", pos: [30, 0, 0]}];
  const r = t.update(pos(both), {commander: ":b.3", members: rows});
  assert.strictEqual(r.state, "live");
  assert.ok(near(r.angle, 90) && near(r.dist, 30), "points to the new commander");
  assert.strictEqual(t.update(pos(both), {commander: null, members: rows}).angle, r.angle, "and keeps them");
});

test("self_kept_while_the_feed_drops_the_tag", () => {
  const t = C.tracker();
  const rows = [member(":me.1", 1, "up", {me: true})];
  const p = {map: 38, avatar: {pos: [0, 0, 0]}, camera: {front: [0, 0, 1]}, squad: [{account: ":me.1", me: true, pos: [0, 0, 0]}]};
  assert.deepStrictEqual(t.update(p, {commander: ":me.1", members: rows}), {state: "self"});
  assert.deepStrictEqual(t.update(p, {commander: null, members: rows}), {state: "self"});
});

// The tag is read from the game's markers, which only hold players loaded near you: a commander
// out of render range has no tag in the feed, but the squad still lists them as its commander.
test("squad_leader_out_of_range_is_the_commander", () => {
  const t = C.tracker();
  const pos = (list) => ({map: 38, avatar: {pos: [0, 0, 0]}, camera: {front: [0, 0, 1]}, squad: list});
  const rows = [member(":me.1", 1, "up", {me: true}), member(":g.7", 1, "up", {role: "commander", here: false})];
  assert.deepStrictEqual(t.update(pos([]), {commander: null, members: rows}), {state: "away"});
  const r = t.update(pos([{account: ":g.7", pos: [0, 0, 80]}]), {commander: null, members: rows});
  assert.strictEqual(r.state, "live", "points once they load in");
  assert.ok(near(r.dist, 80));
  const lead = [member(":me.1", 1, "up", {me: true, role: "commander"})];
  assert.deepStrictEqual(t.update(pos([]), {commander: null, members: lead}), {state: "self"}, "you lead the squad");
  assert.deepStrictEqual(C.tracker().update(pos([]), {commander: null, members: [rows[0]]}), {state: "none"});
});

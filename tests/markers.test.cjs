const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
function load(name, context) { vm.runInContext(readFileSync(path.join(root, name), 'utf8'), context); }

test('20 registered markers; reserved IDs never change route progress', () => {
  const context = vm.createContext({window: {}});
  load('spatial/guide-data.js', context);
  context.window.GUIDE_PLAN = context.GUIDE_PLAN;
  load('locations.js', context); load('tour-engine.js', context);
  const catalog = context.window.GUIDE_LOCATIONS, plan = context.GUIDE_PLAN;
  assert.deepEqual(Object.keys(catalog).map(Number), Array.from({length:20}, (_,i)=>i));
  assert.equal(plan.markers.length, 12);
  const tour = context.TourEngine.create({planId:plan.planId,routeId:'full',order:plan.routes.full.order,markers:plan.markers});
  tour.observe(plan.routes.full.order[0]);
  for (let id=12; id<20; id++) {
    assert.equal(catalog[id].reserved, true);
    assert.match(catalog[id].message, /尚未配置地点/);
    const before = JSON.stringify(tour.snapshot());
    assert.equal(tour.observe(id).status, 'unknown');
    assert.equal(JSON.stringify(tour.snapshot()), before);
  }
  assert.equal(tour.observe(plan.routes.full.order[1]).status, 'accepted');
});

test('all 20 PNGs and their five-size A4 sheets decode with the shipped detector', () => {
  const context = vm.createContext({});
  load('vendor/cv.js', context); load('vendor/aruco.js', context);
  const detector = new context.AR.Detector({dictionaryName:'ARUCO'});
  const files = JSON.parse(execFileSync('powershell.exe', ['-NoProfile','-File',path.join(__dirname,'read-markers.ps1')], {encoding:'utf8'}));
  assert.equal(files.length, 120);
  for (const file of files) {
    const data = Array.from({length:70*70}, (_,i) => file.cells[Math.floor(i/70/10)*7+Math.floor(i%70/10)]*255);
    const corners = [{x:0,y:0},{x:69,y:0},{x:69,y:69},{x:0,y:69}];
    const marker = detector.getMarker({width:70,height:70,data}, corners);
    assert.equal(marker?.id, file.id, `${file.kind} ID ${file.id}`);
  }
});

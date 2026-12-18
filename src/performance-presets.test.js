import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig } from './config.js';
import { applyPerformance,capturePerformance,restorePerformance } from './performance-presets.js';
test('presets keep personal layout, theme, wallpaper and companion positions; originals restore exactly',()=>{
  const original=normalizeConfig({theme:'warm',glassBlur:31,blur:6,motionLevel:'ultra',mascotSeason:'summer',dockX:32,mascotCatPosition:28,dim:70});
  const saved=capturePerformance(original);
  for(const name of ['light','balanced','full']){
    const changed=applyPerformance(original,name);
    for(const key of ['theme','dockX','mascotCatPosition','dim','mascots','wallpaperEnabled'])assert.equal(changed[key],original[key]);
    assert.deepEqual(restorePerformance(changed,saved),original);
  }
  const light=applyPerformance(original,'light');assert(!light.motion&&!light.optics&&!light.composerBeam);assert.equal(light.glassBlur,0);
  assert.throws(()=>applyPerformance(original,'constructor'));assert.throws(()=>restorePerformance(original,{}));
});

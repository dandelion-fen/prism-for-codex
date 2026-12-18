import { DEFAULT_CONFIG, normalizeConfig } from './config.js';

export const PERFORMANCE_KEY = 'prism:performance-original:v1';
const keys = ['motion','motionLevel','optics','ambientIntensity','pointerEffects','pointerStrength','continuousAmbient',
  'rimLight','rimStrength','composerBeam','sidebarBeam','beamSpeed','glassBlur','blur','facets','mascotSeason'];
export const PERFORMANCE_PRESETS = Object.freeze({
  light: { motion:false,motionLevel:'subtle',optics:false,continuousAmbient:false,pointerEffects:false,rimLight:false,
    composerBeam:false,sidebarBeam:false,glassBlur:0,blur:0,facets:false,mascotSeason:'off' },
  balanced: Object.fromEntries(keys.map(key=>[key,DEFAULT_CONFIG[key]])),
  full: { motion:true,motionLevel:'ultra',optics:true,ambientIntensity:75,pointerEffects:true,pointerStrength:85,
    continuousAmbient:true,rimLight:true,rimStrength:80,composerBeam:true,sidebarBeam:true,beamSpeed:100,
    glassBlur:18,blur:0,facets:true,mascotSeason:'auto' },
});
export const capturePerformance = state => {const normalized=normalizeConfig(state);return Object.fromEntries(keys.map(key=>[key,normalized[key]]));};
export function applyPerformance(state, preset) {
  if (!Object.hasOwn(PERFORMANCE_PRESETS,preset)) throw Error('Unknown performance preset.');
  return normalizeConfig({...state,...PERFORMANCE_PRESETS[preset]});
}
export function restorePerformance(state, saved) {
  if (!saved || typeof saved!=='object' || Array.isArray(saved) || !keys.every(key=>Object.hasOwn(saved,key))) throw Error('Missing original performance settings.');
  return normalizeConfig({...state,...capturePerformance(saved)});
}

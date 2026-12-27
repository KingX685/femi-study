'use strict';
// Starts the app, and the helper that keeps it on the phone for days with no network.
F.start();
if ('serviceWorker' in navigator && F.cloud.on) {
  const had = !!navigator.serviceWorker.controller; let turned = false;
  navigator.serviceWorker.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => { /* the app still works, only not offline */ });
  // A new version arrived. Swap to it when she is not in the middle of something.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || turned) return; const go = () => { if (turned || !document.hidden && (F.studying || document.querySelector('.veil,.zoomer') || Object.values(F.jobs).some(j => !j.err) || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName))) return; turned = true; location.reload(); }; addEventListener('hashchange', () => setTimeout(go, 50)); document.addEventListener('visibilitychange', () => { if (document.hidden && !Object.values(F.jobs).some(j => !j.err)) go(); }); });
}

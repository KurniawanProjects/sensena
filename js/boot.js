/* FrameSAP.id — inisialisasi */
(function(FS){
'use strict';
FS.setTheme(FS.prefs.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
FS.$('#themeBtn').onclick = () => FS.setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
FS.S.filter = FS.prefs.filter || 'normal';
FS.loadCustom();
FS.buildSteppers();
FS.initPages();
FS.initDesigner();
FS.initFilters();
FS.show(location.hash.slice(1) || 'beranda');
Promise.all(FS.FONTS.map(f => document.fonts.load(`700 24px "${f}"`).catch(() => {}))).then(() => {
  if (FS.repaintAll) FS.repaintAll(); if (FS.repaintDesign) FS.repaintDesign();
});
})(window.FS);

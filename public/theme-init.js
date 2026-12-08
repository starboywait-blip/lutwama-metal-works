/* Runs before the page paints so there is no light/dark flash. */
(function () {
  try {
    var saved = localStorage.getItem('lutwama_theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();

// Loads a data file from this folder. The key changes every five minutes, so new shops
// and screenshots show up quickly even though browsers cache .js files for hours.
(function () {
  const folder = new URL('.', document.currentScript.src).href;
  window.loadTurtleData = function (file) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = folder + file + '?t=' + Math.floor(Date.now() / 300000);
      script.onload = resolve;
      script.onerror = () => reject(new Error('Could not load ' + file));
      document.head.appendChild(script);
    });
  };
})();

/* One-time, browser-memory transfers between the upload, stats and certificate pages. */
(function () {
  'use strict';
  async function request(message) {
    if (!navigator.serviceWorker) return null;
    return new Promise(resolve => {
      const channel = new MessageChannel();
      let settled = false;
      const timer = setTimeout(() => finish(null), 1000);
      function finish(result) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        channel.port1.close();
        resolve(result);
      }
      channel.port1.onmessage = event => finish(event.data);
      navigator.serviceWorker.ready.then(registration => {
        if (settled) return;
        if (!registration.active) return finish(null);
        try { registration.active.postMessage(message, [channel.port2]); }
        catch { finish(null); }
      }).catch(() => finish(null));
    });
  }
  window.IBQuoteHandoff = {
    async send(value, kind = 'quotes') {
      if (!value || (kind === 'quotes' && !Object.keys(value).length)) return '';
      const token = crypto.randomUUID();
      return await request({type:'put-recap-value',token,kind,value}) ? token : '';
    },
    async receive(kind = 'quotes') {
      const match = /^#([qs])=([a-f0-9-]{36})$/.exec(location.hash);
      if (match?.[1] !== (kind === 'consent' ? 's' : 'q')) return null;
      history.replaceState(history.state,'',location.pathname+location.search);
      return request({type:'get-recap-value',token:match[2],kind});
    }
  };
})();

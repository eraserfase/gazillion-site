/* Observation only. Checkout, native signup and playback retain their owners. */
(function () {
  'use strict';
  if (!/^(www\.)?gazillionindustries\.com$/i.test(location.hostname) || window.GZLandingEvents) return;
  var product = document.currentScript && document.currentScript.dataset.product;
  var products = {
    journeyman: {name:'JOURNEYMAN', slug:'journeyman', price:59},
    tripleog: {name:'TRIPLE OG', slug:'tripleog', price:39},
    beefy: {name:'BEEFY', slug:'beefy', price:39},
    f12: {name:'F(ilter)12', slug:'f12-plugin-only', price:49},
    skruu: {name:'SKRUU', slug:'skruu', price:29},
    drugs: {name:'DRUGS', slug:'drugs', price:0},
    winnetka: {name:'WINNETKA', slug:'winnetka', price:49},
    // Free until the page clock and the Pi switch both turn it to $19 (2026-11-16T07:48:35Z).
    bendo: {name:'BENDO', slug:'bendo', price:Date.now() < Date.parse('2026-11-16T07:48:35Z') ? 0 : 19},
    smplutility: {name:'SMPLUTILITY', slug:'smplutility', price:0},
    // The WINO WILLY X GAZILLION pack series (20 Nov 2026): one key, every pack's two listings
    // (wino-pack-N-deluxe $19, wino-pack-N-free $0) and the free Drum Breaks (wino-breaks).
    wino: {name:'WINO WILLY X GAZILLION', slug:/^wino-[a-z0-9-]+$/, price:function(s){return /-deluxe$/.test(s) ? 19 : 0;}},
    // Apps sold on the App Store (12 Dec 2026): the buy click is a link to apps.apple.com/.../id<app>.
    // Prices as App Store Connect / the App Store lookup read them that day: SLAPBOX free, CHORDEA $9.99.
    slapbox: {name:'SLAPBOX', app:'6841864470', price:0},
    chordea: {name:'CHORDEA', app:'6757318321', price:9.99}
  };
  var item = products[product];
  if (!item) return;
  window.GZLandingEvents = true;
  function track(name, props) {
    try {
      var tracker = window.GZTraffic || window.umami;
      if (tracker && tracker.track) {
        var result = tracker.track(name, Object.assign({product:product}, props || {}));
        if (result && result.catch) result.catch(function () {});
      }
    } catch (_) {}
  }
  function checkout(event) {
    if (event.type === 'auxclick' ? event.button !== 1 : event.button > 0) return;
    var link = event.target && event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    try {
      var url = new URL(link.href, location.href);
      var appLink = !!item.app && url.protocol === 'https:' && url.hostname === 'apps.apple.com' && new RegExp('/id' + item.app + '/?$').test(url.pathname);
      if (!appLink && (url.protocol !== 'https:' || url.hostname !== 'gazillionindustries.gumroad.com' || !(item.slug instanceof RegExp ? url.pathname.indexOf('/l/') === 0 && item.slug.test(url.pathname.slice(3)) : url.pathname === '/l/' + item.slug))) return;
      var price = typeof item.price === 'function' ? item.price(url.pathname.slice(3)) : item.price;
      var position = link.dataset.pos || (link.closest('.paymarks') ? 'pay_wallet' : 'unknown');
      window.GZ_ATTR?.mark('buy', product);
      track(product === 'drugs' ? 'buy_click' : 'buy_click_' + product, {position:position});
      if (window.fbq) window.fbq('track', 'InitiateCheckout', {content_name:item.name, content_ids:[product], content_type:'product', value:price, currency:'USD'});
      // Gumroad owns GA begin_checkout at actual checkout; this is navigation intent.
      if (window.gtag) window.gtag('event', 'checkout_handoff', {currency:'USD', value:price, items:[{item_id:product,item_name:item.name,price:price,quantity:1}]});
      // Owned click rows and live checkout transitions are already collected by
      // traffic.js and presence.js. Do not emit either a second time here.
    } catch (_) {}
  }
  document.addEventListener('click', checkout, true);
  document.addEventListener('auxclick', checkout, true);
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form.matches('.signup form') || form.action !== 'https://app.kit.com/forms/9851450/subscriptions') return;
    // Keep the incumbent list_signup series: it measures submitted intent,
    // not provider acceptance or a confirmed subscriber. Native posting stays native.
    track('list_signup', {position:'landing_footer', phase:'submit'});
  }, true);
  document.addEventListener('product-share', function () { track('share_open_' + product); });
  document.addEventListener('product-link-copied', function () { track('share_link_copied_' + product); });
  document.addEventListener('product-native-shared', function () { track('share_native_' + product); });
  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest && event.target.closest('.instrument-detail,.panel-button');
    if (button) track('interface_open_' + product);
  }, true);
  var bank = document.querySelector('#bank-audio'), lastPreset = '';
  if (bank) {
    bank.addEventListener('playing', function () {
      if (bank.muted || bank.volume <= 0 || document.hidden) return;
      var asset = bank.currentSrc || bank.src;
      if (!asset || asset === lastPreset) return;
      lastPreset = asset;
      var selected = document.querySelector('.preset-preview[aria-pressed="true"]');
      track('preset_play_' + product, {asset:asset, video:selected?.dataset.name || '', phase:'audible'});
    });
    bank.addEventListener('ended', function () { lastPreset = ''; });
    bank.addEventListener('pause', function () { lastPreset = ''; });
  }
})();

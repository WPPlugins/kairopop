/**
 * WooCommerce hooks for the Kairopop popup runtime (popups-runtime.js reads
 * window.__AI_POPUPS__.platform; every hook left out keeps its Shopify code).
 * Config comes from Kairopop_Storefront::config().
 */
(function () {
  'use strict';

  var cfg = window.__AI_POPUPS__;
  if (!cfg || !cfg.woocommerce) return;
  var wc = cfg.woocommerce;

  function withQuery(url, name, value) {
    if (!value) return url;
    return url + (url.indexOf('?') === -1 ? '?' : '&') + encodeURIComponent(name) + '=' + encodeURIComponent(value);
  }

  function ajaxUrl(endpoint) {
    return String(wc.ajaxUrl).replace('%%endpoint%%', endpoint);
  }

  function postJson(url, body) {
    return fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
  }

  // The cart actions and the coupon link check a nonce tied to the shopper's
  // WooCommerce session (Kairopop_Storefront::NONCE_ACTION). It is not in the page:
  // it is asked for before the first cart action, which also starts the session.
  var nonce = '';
  var nonceRequest = null;

  function loadNonce(fresh) {
    if (!nonceRequest || fresh) {
      nonceRequest = postJson(ajaxUrl('kairopop_nonce'), {})
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .then(function (data) {
          nonce = (data && data.nonce) || '';
          return nonce;
        })
        .catch(function () {
          nonce = '';
          return nonce;
        });
    }
    return nonceRequest;
  }

  // A 403 is a nonce that went stale (a day old, or the session changed): one retry with a new one.
  function cartAction(endpoint, body) {
    function send(value) {
      return postJson(withQuery(ajaxUrl(endpoint), wc.nonceParam, value), body);
    }
    return loadNonce(false)
      .then(send)
      .then(function (res) {
        return res.status === 403 ? loadNonce(true).then(send) : res;
      });
  }

  cfg.platform = {
    // REST root may be /wp-json/… or /?rest_route=/…: the query goes after the route.
    proxyUrl: function (path) {
      var parts = String(path).split('?');
      var url = String(cfg.proxyBase).replace(/\/$/, '') + parts[0];
      if (parts[1]) url += (url.indexOf('?') === -1 ? '?' : '&') + parts[1];
      // Writes need the REST nonce (Kairopop_Rest::storefront_permission()); the proxy drops it.
      return withQuery(url, '_wpnonce', cfg.restNonce);
    },

    pageKind: function () {
      return cfg.pageType || null;
    },

    stampAttributes: function (patch) {
      return cartAction('kairopop_stamp', { attributes: patch });
    },

    addToCart: function (id) {
      return cartAction('kairopop_add_to_cart', { id: Number(id) })
        .then(function (res) {
          if (res.ok) document.body.dispatchEvent(new Event('wc_fragment_refresh'));
          return res.ok;
        })
        .catch(function () {
          return false;
        });
    },

    // Kairopop_Storefront::take_coupon_link() applies the code only with the nonce.
    // The runtime stamps the cart before it hands out a link, so the nonce is here
    // by then; without it the link only takes the shopper to the page.
    discountUrl: function (code, back) {
      var url = withQuery(String(wc.homeUrl), wc.couponParam, code);
      url = withQuery(url, 'redirect', back);
      return withQuery(url, wc.nonceParam, nonce);
    },

    // Store API cart → the /cart.js fields the threshold check reads. Like Shopify's
    // total_price: after discounts, without shipping.
    readCart: function () {
      return fetch(wc.cartUrl, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .then(function (cart) {
          if (!cart || !cart.totals) return null;
          var minor = Number(cart.totals.currency_minor_unit);
          var scale = Math.pow(10, isNaN(minor) ? 2 : minor);
          var t = cart.totals;
          var total = (Number(t.total_price) || 0) - (Number(t.total_shipping) || 0) - (Number(t.total_shipping_tax) || 0);
          return {
            item_count: Number(cart.items_count) || 0,
            total_price: Math.round((total * 100) / scale),
            currency: cart.totals.currency_code,
          };
        });
    },
  };
})();

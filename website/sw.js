/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "plus/plus.js",
    "revision": "066c0de6d3f7134f5a61d6ea90ab0866"
  }, {
    "url": "plus/plus.css",
    "revision": "2f6a1cc32bba1cdd481c31e82ea9844d"
  }, {
    "url": "plus/qrcode.js",
    "revision": "fbb6b69bce6abf116d6eb147ad5484a5"
  }, {
    "url": "plus/quotes.js",
    "revision": "e380787eec78c77ed504c09d448bbf50"
  }, {"url": "plus/assist.js", "revision": "6b974f9b0ee75e344ae6cbeb6df45e7b"}, {
    "url": "plus/notes.js",
    "revision": "e53dced0ddfe0863cdbbe65d228568af"
  }, {
    "url": "auth/callback.html",
    "revision": "f9216fe57c843e4bccdc433dab275b10"
  }, {
    "url": "auth/callback.js",
    "revision": "653d217b5700d52afe8659e6a1d8cbe2"
  }, {
    "url": "fonts/cormorant-garamond-latin-500-italic.woff2",
    "revision": "76f3894e94c44cd1b442bf011ef15c7d"
  }, {
    "url": "fonts/cormorant-garamond-latin-500-normal.woff2",
    "revision": "07aaaf6fa28f8eaa027d5795641a23f8"
  }, {
    "url": "fonts/cormorant-garamond-latin-600-normal.woff2",
    "revision": "ddcd9af5763d9acb3c7efe152ade1403"
  }, {
    "url": "fonts/cormorant-garamond-latin-700-normal.woff2",
    "revision": "a4681afb41621adb22d66bd8453cb8fd"
  }, {
    "url": "fonts/cormorant-garamond-latin-ext-500-italic.woff2",
    "revision": "fe27765ff9edf86f517325b1dd360a59"
  }, {
    "url": "fonts/cormorant-garamond-latin-ext-500-normal.woff2",
    "revision": "1902d536028eff745a3484254486f502"
  }, {
    "url": "fonts/cormorant-garamond-latin-ext-600-normal.woff2",
    "revision": "6e540c40bf1f54491119b616149291c9"
  }, {
    "url": "fonts/cormorant-garamond-latin-ext-700-normal.woff2",
    "revision": "6d2971cce228a4ded6ad5a5ce86469e5"
  }, {
    "url": "fonts/dm-sans-latin-ext-wght-italic.woff2",
    "revision": "66d82d97ad90606f9438e20f49a34dc6"
  }, {
    "url": "fonts/dm-sans-latin-ext-wght-normal.woff2",
    "revision": "b762eaf0c75087a52e308162a594113f"
  }, {
    "url": "fonts/dm-sans-latin-wght-italic.woff2",
    "revision": "7223604c7683c89a3c6286c61e6e82dd"
  }, {
    "url": "fonts/dm-sans-latin-wght-normal.woff2",
    "revision": "198ef9cf199688ab87e059c33116f75a"
  }, {
    "url": "fonts/fonts.css",
    "revision": "2d31bcbb783d2224450e25c7fef100e1"
  }, {
    "url": "fonts/jetbrains-mono-latin-400-normal.woff2",
    "revision": "b3bf0c22cffca6f74cb38bdfd94f595c"
  }, {
    "url": "fonts/jetbrains-mono-latin-500-normal.woff2",
    "revision": "47dd3c68ed532d10a31ad09f9a238f2f"
  }, {
    "url": "fonts/jetbrains-mono-latin-600-normal.woff2",
    "revision": "02e6b95db6748b4abd0c45fa0d06e9da"
  }, {
    "url": "fonts/jetbrains-mono-latin-700-normal.woff2",
    "revision": "673d5fb7787616ed12ec99fbb301b6a5"
  }, {
    "url": "fonts/jetbrains-mono-latin-ext-400-normal.woff2",
    "revision": "677aeb0e74cd1eab64acfb8b983d3fd5"
  }, {
    "url": "fonts/jetbrains-mono-latin-ext-500-normal.woff2",
    "revision": "f59512969d74e466807e587667b046ec"
  }, {
    "url": "fonts/jetbrains-mono-latin-ext-600-normal.woff2",
    "revision": "dc7d6ab6ee14d9e45528239d481f7b95"
  }, {
    "url": "fonts/jetbrains-mono-latin-ext-700-normal.woff2",
    "revision": "1d351a7b32a2812070592547629af676"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-500-normal.woff2",
    "revision": "5bc6fc03a5bac137617636cb5037c54d"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-600-normal.woff2",
    "revision": "0d0036a84f2612f3db12c3ca91d5f80c"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-700-normal.woff2",
    "revision": "156b2c1693e54ff445e988b84153d082"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-800-normal.woff2",
    "revision": "fe8f9fa03b0339674a3c852ffd426ba8"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-ext-500-normal.woff2",
    "revision": "4951091d3f00541b63bb22bf2bd6bfd0"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-ext-600-normal.woff2",
    "revision": "6452c876e5fbcb3587500eb7c042e56c"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-ext-700-normal.woff2",
    "revision": "be0d066a81b75324ff069acc4aab80be"
  }, {
    "url": "fonts/plus-jakarta-sans-latin-ext-800-normal.woff2",
    "revision": "f3506405925cd3187803f750a759383f"
  }, {
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "0cba3da96cc3ee028f8b4e718ccea939"
  }, {
    "url": "pwa-512x512.png",
    "revision": "55429d8846aa2f358c131c377d664066"
  }, {
    "url": "pwa-192x192.png",
    "revision": "c60f6fa2e7bf49b2bf734b83e22eae77"
  }, {
    "url": "index.html",
    "revision": "9bf5eca3e27cad9778dc1ff47ac45f52"
  }, {
    "url": "icon.svg",
    "revision": "2f0812799a2f7b48b7268b6b25f39807"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "543290efd1fab6b1a7768c1c92d3e395"
  }, {
    "url": "src/assets/images/wallpaper_velvet_espresso_1798637014620.jpg",
    "revision": "7267213642f3541b5f63ff0878c11d17"
  }, {
    "url": "src/assets/images/wallpaper_sage_mist_1798637015061.jpg",
    "revision": "c0c3eee0f20c1f40049ec89f500602e6"
  }, {
    "url": "src/assets/images/wallpaper_lavender_rose_1798637016846.jpg",
    "revision": "f2c1600a4475a5d12a521d55ab0533eb"
  }, {
    "url": "src/assets/images/wallpaper_champagne_silk_1798637015230.jpg",
    "revision": "e70aa4f2f2e332da6478342765e705c5"
  }, {
    "url": "assets/wallpaper_velvet_espresso_1798637014620-dO_TX3mU.jpg",
    "revision": null
  }, {
    "url": "assets/wallpaper_sage_mist_1798637015061-CuVZ8KVz.jpg",
    "revision": null
  }, {
    "url": "assets/wallpaper_lavender_rose_1798637016846-D37dtTjS.jpg",
    "revision": null
  }, {
    "url": "assets/wallpaper_champagne_silk_1798637015230-DFQO5Tia.jpg",
    "revision": null
  }, {
    "url": "assets/index-u2.js",
    "revision": null
  }, {
    "url": "assets/index-BfDtZRGD.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "543290efd1fab6b1a7768c1c92d3e395"
  }, {
    "url": "icon.svg",
    "revision": "2f0812799a2f7b48b7268b6b25f39807"
  }, {
    "url": "pwa-192x192.png",
    "revision": "c60f6fa2e7bf49b2bf734b83e22eae77"
  }, {
    "url": "pwa-512x512.png",
    "revision": "55429d8846aa2f358c131c377d664066"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "0cba3da96cc3ee028f8b4e718ccea939"
  }, {
    "url": "manifest.webmanifest",
    "revision": "1933fef220a62b7d5a715fdbb2f9d195"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {denylist: [/^\/auth\//]}));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));

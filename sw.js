// Serve o vídeo de demonstração como um arquivo .mp4 de verdade (URL real,
// same-origin, com suporte a Range/206), que é o que o Safari/iOS exige
// para autoplay mudo. Os bytes vêm do base64 em demo-video.js porque o
// push para o GitHub só aceita arquivos de texto (UTF-8).
var window = self; // demo-video.js grava em window.__DEMO_VIDEO__
importScripts("demo-video.js?v=20261212b");

var bytesPromise = null;
function videoBytes() {
  if (!bytesPromise) {
    bytesPromise = Promise.resolve().then(function () {
      var b64 = String(self.__DEMO_VIDEO__ || "").split(",")[1] || "";
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    });
  }
  return bytesPromise;
}

self.addEventListener("install", function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (!/\/demo\.mp4$/.test(url.pathname)) return;
  event.respondWith(
    videoBytes().then(function (bytes) {
      var size = bytes.length;
      var range = event.request.headers.get("range");
      var headers = {
        "Content-Type": "video/mp4",
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400"
      };
      if (range) {
        var m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
        if (m && (m[1] || m[2])) {
          var start, end;
          if (m[1] === "") {
            var suffix = parseInt(m[2], 10);
            start = Math.max(0, size - suffix);
            end = size - 1;
          } else {
            start = parseInt(m[1], 10);
            end = m[2] === "" ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
          }
          if (start > end || start >= size) {
            headers["Content-Range"] = "bytes */" + size;
            return new Response(null, { status: 416, headers: headers });
          }
          var slice = bytes.subarray(start, end + 1);
          headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
          headers["Content-Length"] = String(slice.length);
          return new Response(slice, { status: 206, statusText: "Partial Content", headers: headers });
        }
      }
      headers["Content-Length"] = String(size);
      return new Response(bytes, { status: 200, headers: headers });
    })
  );
});

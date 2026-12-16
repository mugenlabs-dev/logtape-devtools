// Serves apps/demo/dist the way vercel.json does: the same security headers on
// every response, then the same route list. Pull-request e2e loads this, so a
// header that blocks a script fails before the preview deploy.

import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const distRoot = fileURLToPath(new URL("../apps/demo/dist/", import.meta.url));
const vercel = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const securityRoute = vercel.routes.find((route) => route.headers?.["Content-Security-Policy"]);

if (securityRoute === undefined) {
  throw new Error("vercel.json has no Content-Security-Policy header");
}

const securityHeaders = Object.fromEntries(
  Object.entries(securityRoute.headers).map(([key, value]) => [key.toLowerCase(), value])
);

const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
};

const distPrefix = distRoot.endsWith(sep) ? distRoot : `${distRoot}${sep}`;

const fileInDist = (pathname) => {
  const relative = pathname.replace(/^\/+/, "");
  const file = normalize(join(distRoot, relative));
  if (file !== distRoot && !file.startsWith(distPrefix)) {
    return null;
  }
  if (!(existsSync(file) && statSync(file).isFile())) {
    return null;
  }
  return file;
};

const headerValue = (headers, key) => {
  const value = headers[key.toLowerCase()];
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  return value ?? "";
};

const routeMatches = (route, path, headers) => {
  if (typeof route.src !== "string" || !new RegExp(route.src).test(path)) {
    return false;
  }
  if (!Array.isArray(route.has)) {
    return true;
  }
  return route.has.every((condition) => {
    if (condition.type !== "header") {
      return false;
    }
    return new RegExp(condition.value).test(headerValue(headers, condition.key));
  });
};

const sendFile = (res, status, file, routeHeaders = {}) => {
  const headers = {
    ...securityHeaders,
    "content-type": types[extname(file)] ?? "application/octet-stream",
    ...Object.fromEntries(
      Object.entries(routeHeaders).map(([key, value]) => [key.toLowerCase(), value])
    ),
  };
  res.writeHead(status, headers);
  res.end(readFileSync(file));
};

const port = Number(process.env.PORT ?? 3001);
const server = createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;

  for (const route of vercel.routes) {
    if (route.handle === "filesystem") {
      const file = fileInDist(path);
      if (file) {
        sendFile(res, 200, file);
        return;
      }
      continue;
    }
    if (typeof route.dest !== "string" || route.dest.startsWith("http")) {
      continue;
    }
    if (!routeMatches(route, path, req.headers)) {
      continue;
    }
    const file = fileInDist(route.dest);
    if (!file) {
      continue;
    }
    sendFile(res, route.status ?? 200, file, route.headers ?? {});
    return;
  }

  res.writeHead(404, securityHeaders);
  res.end();
});

server.listen(port, "127.0.0.1", () => {
  console.log(`demo dist on http://127.0.0.1:${port}`);
});

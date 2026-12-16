/**
 * The one serverless function of the site. Static files cannot answer an
 * unknown /api/* path, or a method /api/v1/site does not support, with
 * application/problem+json and the right status, so vercel.json sends those
 * requests here.
 *
 * Edge runtime and a single default handler, as in msw-devtools, where this
 * exact setup is known to deploy.
 */
export const config = { runtime: "edge" };

const SITE = "https://logtape-devtools.mugenlabs.dev";
const ALLOW = "GET, HEAD, OPTIONS";

function problem(
  status: number,
  code: string,
  title: string,
  detail: string,
  instance: string,
  resolution: string
): Response {
  return new Response(
    JSON.stringify({
      code,
      detail,
      documentation_url: `${SITE}/openapi.json`,
      instance,
      resolution,
      status,
      title,
      type: `${SITE}/openapi.json#${code}`,
    }),
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        Allow: ALLOW,
        "Cache-Control": "no-store",
        "Content-Type": "application/problem+json; charset=utf-8",
        Link: '</openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json", </.well-known/api-catalog>; rel="api-catalog"',
      },
      status,
    }
  );
}

export default function handler(request: Request): Response {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Headers": "Accept, Content-Type",
        "Access-Control-Allow-Methods": ALLOW,
        "Access-Control-Allow-Origin": "*",
        Allow: ALLOW,
      },
      status: 204,
    });
  }

  const isSiteCatalog = url.pathname === "/api/v1/site" || url.pathname === "/api/v1/site/";
  const status = request.method === "GET" || request.method === "HEAD" ? 404 : 405;

  if (status === 404) {
    return problem(
      status,
      "not_found",
      "API route not found",
      `No API resource exists at ${url.pathname}.`,
      url.href,
      "Use GET /api/v1/site for the public site catalog, or read /openapi.json for the contract."
    );
  }

  return problem(
    status,
    "method_not_allowed",
    "Method not allowed",
    isSiteCatalog
      ? `This endpoint only supports GET and HEAD. Received ${request.method}.`
      : `Unsupported method ${request.method} for ${url.pathname}.`,
    url.href,
    isSiteCatalog
      ? "Retry with GET (or HEAD). See /openapi.json for the site catalog contract."
      : "Use GET /api/v1/site for the public site catalog, or read /openapi.json for the contract."
  );
}

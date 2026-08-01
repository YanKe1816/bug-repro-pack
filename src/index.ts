import { handleMcp } from "./mcp";
import { htmlResponse, jsonResponse } from "./response";
import homePage from "./pages/home.html";
import privacyPage from "./pages/privacy.html";
import termsPage from "./pages/terms.html";
import supportPage from "./pages/support.html";

interface Env {
  OPENAI_APPS_CHALLENGE?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return htmlResponse(homePage);
    }

    if (request.method === "GET" && url.pathname === "/privacy") {
      return htmlResponse(privacyPage);
    }

    if (request.method === "GET" && url.pathname === "/terms") {
      return htmlResponse(termsPage);
    }

    if (request.method === "GET" && url.pathname === "/support") {
      return htmlResponse(supportPage);
    }

    if (request.method === "GET" && url.pathname === "/.well-known/openai-apps-challenge") {
      if (!env.OPENAI_APPS_CHALLENGE) {
        return new Response("OPENAI_APPS_CHALLENGE is not configured", {
          status: 500,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }
      return new Response(env.OPENAI_APPS_CHALLENGE, {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return jsonResponse({
        status: "ok",
        app: "bug-repro-pack",
        version: "1.0.0",
      });
    }

    if (request.method === "POST" && url.pathname === "/mcp") {
      return handleMcp(request);
    }

    return jsonResponse({ status: "not_found" }, 404);
  },
};

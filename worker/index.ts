import {realtime} from "./realtime";
import {puck} from "./puck";
import {companion} from "./companion";
import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    if(new URL(request.url).pathname==="/api/realtime") return realtime(request,env as Cloudflare.Env & {OPENAI_API_KEY?:string;OPENAI_REALTIME_MODEL?:string;OPENAI_REALTIME_VOICE?:string});
    if(new URL(request.url).pathname==="/api/puck") return puck(request,env as Cloudflare.Env & {GEMINI_API_KEY?:string;GEMINI_TTS_MODEL?:string});
    if(new URL(request.url).pathname==="/api/companion") return companion(request,env as Cloudflare.Env & {OPENAI_API_KEY?:string;OPENAI_MODEL?:string});
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};

export default worker;

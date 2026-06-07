import type { AppLoadContext } from "react-router";
import type { CloudflareEnv } from "./types";

export function getLoadContext({
  context,
}: {
  request: Request;
  context: {
    cloudflare: {
      env: CloudflareEnv;
      ctx: ExecutionContext;
    };
  };
}): AppLoadContext {
  return {
    db: context.cloudflare.env.DB,
    env: context.cloudflare.env,
  };
}

declare module "react-router" {
  interface AppLoadContext extends ReturnType<typeof getLoadContext> {}
}

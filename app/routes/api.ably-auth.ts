import type { Route } from "./+types/api.ably-auth";
import Ably from "ably";
import { getCurrentUserId } from "~/lib/session";
import { getUserById } from "~/services/userService";
import { getAblyApiKey } from "~/lib/ably.server";

export async function loader({ request }: Route.LoaderArgs) {
  const userId = await getCurrentUserId(request);
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = getUserById(userId);
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  const client = new Ably.Rest(getAblyApiKey());
  const tokenRequest = await client.auth.createTokenRequest({
    clientId: String(user.id),
  });

  return Response.json(tokenRequest);
}

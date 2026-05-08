/**
 * DEV-ONLY PROTOTYPE: Live Presence Indicator
 *
 * Throwaway route for testing Ably presence before integrating into the lesson page.
 * Open multiple browser tabs (as different users via DevUI) to see presence in action.
 *
 * Reusable assets for the real implementation:
 * - api.ably-auth.ts — token auth endpoint (use as-is)
 * - PresencePill component — "Matt, Sarah, and 2 others are here" display
 * - PresenceIndicator component — usePresence + usePresenceListener pattern
 * - AblyProvider/ChannelProvider wiring pattern
 */

import { useEffect, useMemo, useState } from "react";
import type { Route } from "./+types/dev.presence";
import { getCurrentUserId } from "~/lib/session";
import { getUserById } from "~/services/userService";
import * as Ably from "ably";
import { AblyProvider, ChannelProvider } from "ably/react";

// --- Server: Loader ---

export async function loader({ request }: Route.LoaderArgs) {
  const userId = await getCurrentUserId(request);
  if (!userId) {
    throw new Response("Unauthorized", { status: 401 });
  }
  const user = getUserById(userId);
  if (!user) {
    throw new Response("User not found", { status: 404 });
  }
  return {
    user: { id: user.id, name: user.name },
  };
}

// --- Client: Presence Components ---

/**
 * Reusable: Displays "Matt, Sarah, and 2 others are here"
 * Extract this component for the real lesson page.
 */
function PresencePill({
  members,
}: {
  members: Array<{ clientId: string; data?: { name: string } }>;
}) {
  const MAX_NAMED = 2;
  const named = members
    .slice(0, MAX_NAMED)
    .map((m) => m.data?.name ?? "Someone");
  const remaining = members.length - named.length;

  let text: string;
  if (remaining === 0) {
    text =
      named.join(" and ") + (named.length === 1 ? " is" : " are") + " here";
  } else {
    text =
      named.join(", ") +
      ` and ${remaining} other${remaining === 1 ? "" : "s"} ${remaining === 1 ? "is" : "are"} here`;
  }

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
      {text}
    </div>
  );
}

/**
 * Reusable: Enters presence and listens for others.
 * For the real app, wrap this around the lesson content.
 */
function PresenceIndicator({
  channelName,
  currentUser,
}: {
  channelName: string;
  currentUser: { id: number; name: string };
}) {
  const [presenceMembers, setPresenceMembers] = useState<
    Array<{ clientId: string; data?: { name: string } }>
  >([]);

  // We use the Ably client directly instead of hooks for better control
  const [channel, setChannel] = useState<Ably.RealtimeChannel | null>(null);

  useEffect(() => {
    // Get the channel from the Ably client
    const ably = new Ably.Realtime({
      authUrl: "/api/ably-auth",
      clientId: String(currentUser.id),
      transportParams: { remainPresentFor: "5000" },
    });

    const ch = ably.channels.get(channelName);
    setChannel(ch);

    // Enter presence
    ch.presence.enter({ name: currentUser.name });

    // Subscribe to presence changes
    ch.presence.subscribe((msg) => {
      ch.presence.get().then((members) => {
        setPresenceMembers(
          members
            .filter((m) => m.clientId !== String(currentUser.id))
            .map((m) => ({
              clientId: m.clientId,
              data: m.data as { name: string },
            }))
        );
      });
    });

    // Get initial presence
    ch.presence.get().then((members) => {
      setPresenceMembers(
        members
          .filter((m) => m.clientId !== String(currentUser.id))
          .map((m) => ({
            clientId: m.clientId,
            data: m.data as { name: string },
          }))
      );
    });

    return () => {
      ch.presence.leave();
      ably.close();
    };
  }, [channelName, currentUser.id, currentUser.name]);

  return (
    <div>
      <PresencePill members={presenceMembers} />
      {presenceMembers.length === 0 && (
        <p className="text-xs text-muted-foreground mt-1">
          Open another tab (switch user with DevUI) to see presence
        </p>
      )}
    </div>
  );
}

// --- Client: Page Component ---

export default function DevPresencePage({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;

  // Simulated lesson ID for testing
  const testLessonId = 1;
  const channelName = `lesson:${testLessonId}`;

  return (
    <div className="max-w-2xl mx-auto p-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Presence Prototype</h1>
        <p className="text-muted-foreground">
          Dev-only route. Testing Ably presence for lesson pages.
        </p>
      </div>

      <div className="rounded-lg border p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-semibold">Current User</h2>
          <p className="text-sm text-muted-foreground">
            {user.name} (ID: {user.id})
          </p>
        </div>

        <div className="space-y-1">
          <h2 className="font-semibold">Channel</h2>
          <p className="text-sm text-muted-foreground font-mono">
            {channelName}
          </p>
        </div>

        <hr />

        <div className="space-y-1">
          <h2 className="font-semibold">Who's Here</h2>
          <PresenceIndicator channelName={channelName} currentUser={user} />
        </div>
      </div>

      <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground space-y-2">
        <h3 className="font-semibold text-foreground">How to test</h3>
        <ol className="list-decimal list-inside space-y-1">
          <li>Open this page in a second browser tab</li>
          <li>Use DevUI (bottom-right) to switch to a different user</li>
          <li>Both tabs should show each other in the presence list</li>
          <li>Close a tab — the other should update within 5 seconds</li>
        </ol>
      </div>
    </div>
  );
}

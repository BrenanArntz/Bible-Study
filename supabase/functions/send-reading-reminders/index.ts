import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

type PushSubscriptionRow = {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

type ReminderPayload = {
  title: string;
  body: string;
  url: string;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error.";
}

function statusCodeFrom(error: unknown) {
  if (typeof error !== "object" || error === null || !("statusCode" in error)) return null;
  const statusCode = (error as { statusCode?: unknown }).statusCode;
  return typeof statusCode === "number" ? statusCode : null;
}

function newYorkHour() {
  return Number(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "2-digit",
    hourCycle: "h23",
  }).format(new Date()));
}

function newYorkDateKey() {
  const values: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())) {
    values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

function configureWebPush() {
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT");
  if (!publicKey || !privateKey || !subject) {
    throw new Error("Web Push is not configured. Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT.");
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

async function getEnabledSubscriptions(client: ReturnType<typeof createClient>, userId?: string) {
  const pageSize = 1000;
  const subscriptions: PushSubscriptionRow[] = [];
  for (let offset = 0; ; offset += pageSize) {
    let query = client.from("push_subscriptions")
      .select("id,user_id,endpoint,p256dh,auth")
      .eq("enabled", true)
      .order("id")
      .range(offset, offset + pageSize - 1);
    if (userId) query = query.eq("user_id", userId);
    const { data, error } = await query;
    if (error) throw new Error(`Could not load push subscriptions: ${error.message}`);
    const rows = (data || []) as PushSubscriptionRow[];
    subscriptions.push(...rows);
    if (rows.length < pageSize) return subscriptions;
  }
}

async function sendNotifications(
  client: ReturnType<typeof createClient>,
  subscriptions: PushSubscriptionRow[],
  payload: ReminderPayload,
) {
  const results = { sent: 0, expired: 0, failed: 0 };
  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification({
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      }, JSON.stringify(payload));
      results.sent += 1;
    } catch (error) {
      const statusCode = statusCodeFrom(error);
      if (statusCode === 404 || statusCode === 410) {
        const { error: deleteError } = await client.from("push_subscriptions")
          .delete()
          .eq("id", subscription.id);
        if (deleteError) throw new Error(`Could not remove an expired push subscription: ${deleteError.message}`);
        results.expired += 1;
      } else {
        results.failed += 1;
        console.error("Web Push delivery failed.", statusCode || "unknown status");
      }
    }
  }
  return results;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") return jsonResponse({ error: "Use POST." }, 405);

  try {
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return jsonResponse({ error: "The request body must be a JSON object." }, 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: "The request body must be valid JSON." }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Supabase service credentials are not configured." }, 503);
    }
    const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const authorization = request.headers.get("authorization") || "";
    const bearerToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || "";

    if (body.test === true) {
      if (!bearerToken || bearerToken === serviceRoleKey) {
        return jsonResponse({ error: "A signed-in user's access token is required for test notifications." }, 401);
      }
      const { data, error } = await serviceClient.auth.getUser(bearerToken);
      if (error || !data.user) return jsonResponse({ error: "Your session could not be verified." }, 401);

      configureWebPush();
      const subscriptions = await getEnabledSubscriptions(serviceClient, data.user.id);
      const result = await sendNotifications(serviceClient, subscriptions, {
        title: "Scripture Study",
        body: "This is a test notification from Scripture Study.",
        url: "./index.html#today",
      });
      return jsonResponse({ mode: "test", ...result });
    }

    const cronSecret = Deno.env.get("CRON_SECRET");
    const isServiceRoleRequest = bearerToken === serviceRoleKey;
    const isCronSecretRequest = Boolean(cronSecret) && request.headers.get("x-cron-secret") === cronSecret;
    if (!isServiceRoleRequest && !isCronSecretRequest) {
      return jsonResponse({ error: "Not authorized to send scheduled reminders." }, 401);
    }

    if (body.force !== true && newYorkHour() !== 21) {
      return jsonResponse({ skipped: true, reason: "It is not 9:00 PM in America/New_York." });
    }

    configureWebPush();
    const todayKey = newYorkDateKey();
    const subscriptions = await getEnabledSubscriptions(serviceClient);
    const subscriptionsByUser = new Map<string, PushSubscriptionRow[]>();
    for (const subscription of subscriptions) {
      const userSubscriptions = subscriptionsByUser.get(subscription.user_id) || [];
      userSubscriptions.push(subscription);
      subscriptionsByUser.set(subscription.user_id, userSubscriptions);
    }

    let remindedUsers = 0;
    const totals = { sent: 0, expired: 0, failed: 0 };
    for (const [userId, userSubscriptions] of subscriptionsByUser) {
      const { count, error } = await serviceClient.from("reading_logs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("profile_id", null)
        .eq("read_date", todayKey);
      if (error) throw new Error(`Could not check today's readings: ${error.message}`);
      if (count !== 0) continue;

      remindedUsers += 1;
      const result = await sendNotifications(serviceClient, userSubscriptions, {
        title: "Scripture Study",
        body: "You haven't logged today's reading yet.",
        url: "./index.html#today",
      });
      totals.sent += result.sent;
      totals.expired += result.expired;
      totals.failed += result.failed;
    }
    return jsonResponse({ mode: "scheduled", date: todayKey, reminded_users: remindedUsers, ...totals });
  } catch (error) {
    console.error("Reading reminder request failed.", getErrorMessage(error));
    return jsonResponse({ error: getErrorMessage(error) }, 500);
  }
});

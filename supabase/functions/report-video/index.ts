import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "apikey, content-type, authorization, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const project = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(
    project,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    {
        auth: { persistSession: false, autoRefreshToken: false },
    },
);
const bucket = admin.storage.from("report-videos");
const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers });

Deno.serve(async (request) => {
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (request.method !== "POST") return reply({ error: "method" }, 405);
    try {
        const { key, op, file } = await request.json();
        if (
            typeof key !== "string" ||
            !/^[a-f0-9]{32}$/.test(key) ||
            typeof file !== "string" ||
            !/^[a-f0-9]{32}\.(mp4|webm)$/.test(file) ||
            !["upload", "read", "remove"].includes(op)
        )
            return reply({ error: "invalid" }, 400);

        // ba_load is granted to anon only. Use the built-in project anon key for this RPC.
        const client = createClient(
            project,
            Deno.env.get("SUPABASE_ANON_KEY")!,
            {
                auth: { persistSession: false, autoRefreshToken: false },
            },
        );
        const { data: doc, error } = await client.rpc("ba_load", {
            p_key: key,
        });
        if (error) throw error;
        if (!Array.isArray(doc?.data?.pairs))
            return reply({ error: "report" }, 404);
        const linked = doc.data.pairs.some(
            (p: { images?: unknown[] }) =>
                Array.isArray(p?.images) && p.images.includes("video:" + file),
        );
        // Never include the edit key in Storage URLs or access logs.
        const hash = await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(key),
        );
        const folder = Array.from(new Uint8Array(hash), (n) =>
            n.toString(16).padStart(2, "0"),
        ).join("");
        const path = folder + "/" + file;
        if (op === "read") {
            if (!linked) return reply({ error: "not linked" }, 404);
            const { data, error } = await bucket.createSignedUrl(path, 21600);
            if (error) throw error;
            return reply({ url: data.signedUrl });
        }
        if (linked) return reply({ error: "in use" }, 409);
        if (op === "upload") {
            const { data, error } = await bucket.createSignedUploadUrl(path, {
                upsert: false,
            });
            if (error) throw error;
            return reply({ url: data.signedUrl });
        }
        const { error: removeError } = await bucket.remove([path]);
        if (removeError) throw removeError;
        return reply({ removed: true });
    } catch {
        console.error("Video request failed");
        return reply({ error: "video storage unavailable" }, 500);
    }
});

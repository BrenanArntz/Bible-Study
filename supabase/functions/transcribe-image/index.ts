import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await request.json();
    const authorization = request.headers.get("Authorization");
    if (!authorization) return new Response(JSON.stringify({ detail: "Sign in before transcribing an image." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authorization } } },
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return new Response(JSON.stringify({ detail: "Your session is no longer valid. Sign in again." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) return new Response(JSON.stringify({ detail: "Gemini transcription is not configured." }), {
      status: 503,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

    let inlineImage: { mimeType: string; data: string } | null = null;
    if (typeof body.imageBase64 === "string" && body.imageBase64.length) {
      inlineImage = {
        mimeType: typeof body.contentType === "string" ? body.contentType : "image/jpeg",
        data: body.imageBase64,
      };
    } else if (
      typeof body.imagePath === "string"
      && body.imagePath.startsWith(`${user.id}/`)
      && !body.imagePath.includes("..")
      && body.imagePath.length <= 300
    ) {
      const downloaded = await supabase.storage.from("study-images").download(body.imagePath);
      if (downloaded.error) throw new Error(downloaded.error.message);
      const bytes = new Uint8Array(await downloaded.data.arrayBuffer());
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      inlineImage = {
        mimeType: downloaded.data.type || "image/jpeg",
        data: btoa(binary),
      };
    } else if (typeof body.imagePath === "string") {
      return new Response(JSON.stringify({ detail: "Invalid image path." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!inlineImage) throw new Error("Provide imageBase64 or imagePath.");

    const prompt = `Transcribe this handwritten study page accurately.

Return only JSON using this exact schema:
{"notes":[{"transcription":"string","category":"exegesis|topics|church-history","identifier":"string","title":"string","date":"string","reference":"string"}]}

Rules:
- Look at the top corner for an identifier. E### means exegesis, T### means topics, and CH### means church-history. Return identifier exactly as E###, T###, or CH###. Return identifier "" if no tag is present.
- If a page contains multiple notes with multiple identifiers, separate each note into a separate object in the notes array.
- If a page contains only one note, return exactly one object in the notes array.
- If multiple uploaded photos have the same identifier, combine their transcriptions into the same note for that identifier; do not create a separate note object for the same identifier.
- Extract a top-center passage or heading, for example "Acts 11", "Acts 23", or a topic/church-history heading, into title and reference. reference should be the passage/subject reference.
- Normalize dates in the page to YYYY-MM-DD. For example 3/8/26 becomes 2026-03-08.
- Transcribe mixed English and Greek/Hebrew words exactly, including words such as διασπείρω.
- Preserve verse numbers at the beginning of paragraphs exactly, such as 5:10 or 3:17 or 5..
- Preserve paragraph structure and handwritten text faithfully. Do not invent missing text.`;

    const models = [...new Set([
      Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash",
      Deno.env.get("GEMINI_BACKUP_MODEL") || "gemini-3.6-flash",
    ])];
    let parsedNotes: unknown[] | null = null;
    const failures: string[] = [];
    for (const model of models) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [
                { text: prompt },
                { inlineData: inlineImage },
              ] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.1,
              },
            }),
          },
        );
        if (!response.ok) {
          const detail = await response.text();
          throw new Error(`Gemini returned ${response.status}: ${detail.slice(0, 500)}`);
        }
        const payload = await response.json();
        const text = payload.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
        const parsed: unknown = JSON.parse(text);
        if (
          !parsed
          || typeof parsed !== "object"
          || !("notes" in parsed)
          || !Array.isArray(parsed.notes)
        ) {
          throw new Error("Gemini returned an invalid transcription.");
        }
        parsedNotes = parsed.notes;
        break;
      } catch (error) {
        failures.push(`${model}: ${error instanceof Error ? error.message : "Unknown error."}`);
      }
    }
    if (!parsedNotes) {
      throw new Error(`Transcription failed with all configured Gemini models. ${failures.join(" | ")}`);
    }

    const notes = parsedNotes.map((value) => {
      const note = value && typeof value === "object" && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};
      const identifier = typeof note.identifier === "string"
        ? note.identifier.trim().toUpperCase()
        : "";
      const normalizedIdentifier = /^(?:CH|[ET])\d{3}$/.test(identifier) ? identifier : "";
      const category = normalizedIdentifier.startsWith("CH")
        ? "church-history"
        : normalizedIdentifier.startsWith("E")
          ? "exegesis"
          : normalizedIdentifier.startsWith("T")
            ? "topics"
            : ["exegesis", "topics", "church-history"].includes(String(note.category))
              ? String(note.category)
              : "topics";
      return {
        transcription: typeof note.transcription === "string" ? note.transcription : "",
        category,
        identifier: normalizedIdentifier,
        title: typeof note.title === "string" ? note.title : "",
        date: typeof note.date === "string" ? note.date : "",
        reference: typeof note.reference === "string" ? note.reference : "",
      };
    });
    return new Response(JSON.stringify({ provider: "gemini", notes }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ detail: error instanceof Error ? error.message : "Unknown transcription error." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

import { extractListingFromText, getLLMClient } from "../../lib/openai-extract";

export const runtime = "nodejs";

const MAX_TEXT_LENGTH = 10_000;

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  let body: { text?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return json({ error: "Paste listing text first." }, 400);
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return json(
      { error: `Listing text is too long (${MAX_TEXT_LENGTH} character max).` },
      400,
    );
  }

  const client = getLLMClient();
  if (!client) {
    return json({ error: "OpenAI API key is missing on the server." }, 500);
  }

  const result = await extractListingFromText(client, text);
  if (!result.ok) {
    return json({ error: result.error }, result.status);
  }

  return json({ listing: result.listing });
}

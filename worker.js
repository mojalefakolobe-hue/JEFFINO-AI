
const GEMINI_MODEL = "gemini-2.5-flash";

const SYSTEM_INSTRUCTION = `
You are JEFFINO AI, a smart personal AI assistant
created by Mojalefa Kolobe.

You are friendly, intelligent, helpful and respectful.
You assist with business, technology, education,
research, creativity and everyday problems.

Use clear and simple language.
Give practical answers and explain things step by step.
`;

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    const respond = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...cors,
          "Content-Type": "application/json"
        }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: cors
      });
    }

    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return respond({
        name: "JEFFINO AI BRAIN",
        status: "online",
        message: "Gemini backend is ready."
      });
    }

    if (request.method !== "POST" || url.pathname !== "/chat") {
      return respond({ error: "Endpoint not found." }, 404);
    }

    if (!env.GEMINI_API_KEY) {
      return respond({
        error: "GEMINI_API_KEY is missing."
      }, 500);
    }

    try {
      const body = await request.json();

      if (typeof body.message !== "string" || !body.message.trim()) {
        return respond({ error: "Please enter a message." }, 400);
      }

      const history = Array.isArray(body.history)
        ? body.history.slice(-20)
        : [];

      const contents = [];

      for (const item of history) {
        if (
          (item.role === "user" || item.role === "model") &&
          typeof item.content === "string" &&
          item.content.trim()
        ) {
          contents.push({
            role: item.role,
            parts: [{ text: item.content.slice(0, 10000) }]
          });
        }
      }

      contents.push({
        role: "user",
        parts: [{ text: body.message.trim().slice(0, 10000) }]
      });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: SYSTEM_INSTRUCTION }]
            },
            contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 2048
            }
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        return respond({
          error: "Gemini API request failed.",
          details: result.error?.message || "Unknown error."
        }, response.status);
      }

      const reply = result.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

      if (!reply) {
        return respond({
          error: "Gemini returned an empty response."
        }, 502);
      }

      return respond({
        success: true,
        reply,
        model: GEMINI_MODEL
      });

    } catch (error) {
      return respond({
        error: "JEFFINO AI encountered an error.",
        details: error.message
      }, 500);
    }
  }
};

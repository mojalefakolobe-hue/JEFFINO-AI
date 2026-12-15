
export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: corsHeaders
      });
    }

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      });

    const url = new URL(request.url);

    if (url.pathname !== "/api/chat") {
      return json({ error: "JEFFINO AI is running." });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405);
    }

    if (!env.GEMINI_API_KEY) {
      return json({
        error: "Gemini API key is missing."
      }, 500);
    }

    try {
      const body = await request.json();
      const message = body.message;

      if (!message || typeof message !== "string") {
        return json({
          error: "Please enter a message."
        }, 400);
      }

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: "You are JEFFINO AI, a helpful, intelligent and friendly personal AI assistant created by Jeffino. Answer clearly, accurately and respectfully. Help with technology, business, education, creativity and everyday questions. Never invent facts."
              }]
            },
            contents: [{
              role: "user",
              parts: [{
                text: message
              }]
            }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 2048
            }
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        return json({
          error: result.error?.message || "Gemini request failed."
        }, response.status);
      }

      const reply =
        result.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("") || "I could not generate a response.";

      return json({ reply });

    } catch (error) {
      return json({
        error: "Something went wrong. Please try again."
      }, 500);
    }
  }
};

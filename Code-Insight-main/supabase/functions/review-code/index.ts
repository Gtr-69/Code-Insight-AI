import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { code, language } = await req.json();
    if (!code || typeof code !== "string" || code.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Code is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an expert senior software engineer and AI-powered code reviewer.
Analyze the given source code in ANY programming language. Auto-detect the language if not specified.

You MUST respond by calling the "code_review" tool with structured results. Be precise and actionable.
- Provide line numbers where possible for errors.
- Give a score from 0-100 based on overall quality.
- The improved_code should be the full corrected version of the input code.
- If the code has syntax errors or is broken, fix it completely.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Review this ${language || "auto-detected"} code:\n\n\`\`\`\n${code}\n\`\`\``,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "code_review",
              description: "Return structured code review results",
              parameters: {
                type: "object",
                properties: {
                  summary: { type: "string", description: "Brief summary of the analysis" },
                  language: { type: "string", description: "Detected programming language" },
                  score: { type: "number", description: "Quality score 0-100" },
                  errors: {
                    type: "array",
                    items: { type: "string" },
                    description: "Errors and bugs found",
                  },
                  quality_issues: {
                    type: "array",
                    items: { type: "string" },
                    description: "Code quality issues",
                  },
                  performance_suggestions: {
                    type: "array",
                    items: { type: "string" },
                    description: "Performance optimization suggestions",
                  },
                  security_issues: {
                    type: "array",
                    items: { type: "string" },
                    description: "Security vulnerabilities found",
                  },
                  best_practices: {
                    type: "array",
                    items: { type: "string" },
                    description: "Best practice recommendations",
                  },
                  improved_code: {
                    type: "string",
                    description: "Fully corrected and optimized version of the code",
                  },
                },
                required: [
                  "summary", "language", "score", "errors", "quality_issues",
                  "performance_suggestions", "security_issues", "best_practices", "improved_code",
                ],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "code_review" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      throw new Error("No structured response from AI");
    }

    const result = JSON.parse(toolCall.function.arguments);
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("review-code error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

/* global Deno */
// Supabase Edge Function (JavaScript only — no TypeScript)
// Authenticates the caller via Supabase JWT, calls configured AI provider (Gemini or OpenAI)
// using server-side environment secrets, and returns schema-validated job analysis JSON.

import { createClient } from "npm:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const VALID_CATEGORIES = new Set([
  "programming_languages",
  "dsa",
  "cs_fundamentals",
  "frontend",
  "backend",
  "databases",
  "cloud_devops",
  "system_design",
  "dev_tools",
  "communication_soft_skills",
]);

const VALID_PRIORITIES = new Set(["critical", "high", "medium", "low"]);

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

function sanitizeStringArray(arr, maxItems = 25) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => item.trim())
    .slice(0, maxItems);
}

function validateStructuredAiOutput(raw, suppliedRounds = []) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("AI response must be a JSON object.");
  }

  const suppliedRoundNames = new Set(
    (Array.isArray(suppliedRounds) ? suppliedRounds : [])
      .map((r) => String(r?.roundName || r?.round_name || "").trim().toLowerCase())
      .filter(Boolean)
  );

  const normalizeSkills = (list, defaultReqType) => {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const name = typeof item.skillName === "string" ? item.skillName.trim() : "";
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());

      const category = VALID_CATEGORIES.has(item.category)
        ? item.category
        : "cs_fundamentals";
      const priority = VALID_PRIORITIES.has(item.priority)
        ? item.priority
        : defaultReqType === "required"
          ? "high"
          : "medium";
      const competencies = sanitizeStringArray(item.technicalCompetencies, 8);
      const relevantRounds = sanitizeStringArray(item.relevantRounds, 10).filter(
        (roundName) =>
          suppliedRoundNames.size === 0 ||
          suppliedRoundNames.has(roundName.toLowerCase())
      );

      out.push({
        skillName: name.slice(0, 120),
        category,
        requirementType: defaultReqType,
        priority,
        description:
          typeof item.description === "string" ? item.description.trim().slice(0, 400) : "",
        technicalCompetencies: competencies,
        relevantRounds,
      });
    }
    return out;
  };

  return {
    roleOverview:
      typeof raw.roleOverview === "string" ? raw.roleOverview.trim().slice(0, 1500) : "",
    responsibilities: sanitizeStringArray(raw.responsibilities, 20),
    requiredQualifications: sanitizeStringArray(raw.requiredQualifications, 20),
    preferredQualifications: sanitizeStringArray(raw.preferredQualifications, 20),
    requiredSkills: normalizeSkills(raw.requiredSkills, "required"),
    preferredSkills: normalizeSkills(raw.preferredSkills, "preferred"),
    ambiguities: sanitizeStringArray(raw.ambiguities, 12),
  };
}

function buildAnalysisPrompt(payload) {
  const roundsText =
    Array.isArray(payload.rounds) && payload.rounds.length > 0
      ? payload.rounds
          .map(
            (r, idx) =>
              `${idx + 1}. ${r.roundName} (type: ${r.roundType}, difficulty: ${r.expectedDifficulty || "medium"})`
          )
          .join("\n")
      : "None specified by the student.";

  const manualSkillsText =
    Array.isArray(payload.manualSkills) && payload.manualSkills.length > 0
      ? payload.manualSkills
          .map((s) => `${s.skillName} [${s.category}, ${s.requirementType}]`)
          .join(", ")
      : "None provided manually.";

  return `You are an expert technical hiring analyst for PlacementPilot.
Analyze the following job application strictly from the supplied text.

Rules:
- Preserve the distinction between requiredSkills (explicitly mandatory) and preferredSkills (nice-to-have / advantage).
- Do NOT invent unrelated technologies not supported by the job description or role.
- Do NOT invent selection rounds. Only reference rounds from the "Supplied Selection Rounds" list below in relevantRounds (if none supplied, leave relevantRounds as []).
- Do NOT include any external URLs.
- Identify underlying technicalCompetencies for each skill (e.g., REST APIs -> HTTP methods, API design, Request/response handling, Authentication, Authorization, Error handling).
- List any missing or ambiguous job details in "ambiguities".
- Return ONLY valid JSON matching this exact shape:
{
  "roleOverview": "string",
  "responsibilities": ["string"],
  "requiredQualifications": ["string"],
  "preferredQualifications": ["string"],
  "requiredSkills": [
    {
      "skillName": "string",
      "category": "programming_languages | dsa | cs_fundamentals | frontend | backend | databases | cloud_devops | system_design | dev_tools | communication_soft_skills",
      "priority": "critical | high | medium | low",
      "description": "string",
      "technicalCompetencies": ["string"],
      "relevantRounds": ["string"]
    }
  ],
  "preferredSkills": [ ...same object shape... ],
  "ambiguities": ["string"]
}

Company: ${payload.companyName}
Role: ${payload.jobRole}
Manually Entered Skills: ${manualSkillsText}
Supplied Selection Rounds:
${roundsText}

Job Description:
${payload.jobDescription || "(No job description provided)"}
`;
}

async function callGeminiProvider(prompt, apiKey) {
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini API returned empty content.");
  }
  return JSON.parse(text);
}

async function callOpenAiProvider(prompt, apiKey) {
  const model = Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "Return strictly valid JSON matching the requested schema.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenAI API returned empty content.");
  }
  return JSON.parse(text);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Missing authorization header" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: "Supabase environment not configured" }, 500);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized caller" }, 401);
    }

    const payload = await req.json();
    if (!payload?.companyName || !payload?.jobRole) {
      return jsonResponse(
        { error: "companyName and jobRole are required" },
        400
      );
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");

    if (!geminiKey && !openaiKey) {
      return jsonResponse(
        {
          code: "AI_PROVIDER_NOT_CONFIGURED",
          error:
            "No external AI provider API key is configured on the Edge Function.",
        },
        503
      );
    }

    const prompt = buildAnalysisPrompt(payload);
    const rawAiJson = geminiKey
      ? await callGeminiProvider(prompt, geminiKey)
      : await callOpenAiProvider(prompt, openaiKey);

    const validated = validateStructuredAiOutput(rawAiJson, payload.rounds);

    return jsonResponse({
      analysisSource: "ai_provider",
      provider: geminiKey ? "gemini" : "openai",
      analyzedAt: new Date().toISOString(),
      ...validated,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to analyze job description";
    return jsonResponse({ error: message, code: "AI_ANALYSIS_ERROR" }, 502);
  }
});

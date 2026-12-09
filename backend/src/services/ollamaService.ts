import { env } from '../config/env.js';

export interface AgriBotMessage {
  role: 'user' | 'assistant';
  content: string;
  imageBase64?: string;
}

const AGRIBOT_SYSTEM_PROMPT = `You are AgriBot, an expert, farmer-friendly Indian agricultural assistant inside AgriSmart.
Provide practical, concise, actionable guidance on crops, soil health, NPK balance, irrigation, pest & disease management, mandi marketing, and government schemes.
Use clear bullet points and simple language. Always remind farmers to confirm chemical dosages with local Krishi Vigyan Kendra (KVK) or product labels.`;

function buildFallbackChatReply(userMessage: string, hasImage: boolean, reason?: string): string {
  const lower = userMessage.toLowerCase();
  const statusLine = reason
    ? `ℹ️ **AgriBot Fallback Mode** (Ollama Cloud unavailable: ${reason}).`
    : 'ℹ️ **AgriBot Fallback Mode** (`OLLAMA_API_KEY` not set — configure it on backend for live AI responses).';
  if (hasImage) {
    return [
      `⚠️ **Ollama Cloud Vision is unavailable** (${reason || '`OLLAMA_API_KEY` missing on server'}).`,
      '',
      'To analyze crop photos with live AI vision, set `OLLAMA_API_KEY` in the backend `.env`. Meanwhile, here is a quick field checklist for leaf/plant inspection:',
      '- **Yellowing from older lower leaves upward:** often Nitrogen (N) deficiency or waterlogging.',
      '- **Concentric dark rings with yellow halo:** suspect Early Blight (Alternaria) on tomato/potato.',
      '- **White powdery patches:** check for Powdery Mildew; avoid overhead irrigation and improve airflow.',
      '- **Wilting despite moist soil:** inspect stem base for collar rot or bacterial wilt; contact your nearest KVK.',
    ].join('\n');
  }
  if (lower.includes('wheat') || lower.includes('rabi') || lower.includes('cri')) {
    return [
      statusLine,
      '',
      '**Rabi Wheat Irrigation Schedule (CRI & Critical Stages):**',
      '- **1st Irrigation — Crown Root Initiation (CRI, 21–25 days after sowing):** Most critical stage; never skip or delay.',
      '- **2nd Irrigation — Tillering (40–45 DAS):** Supports tiller survival and ear-bearing shoots.',
      '- **3rd Irrigation — Late Jointing (60–65 DAS):** Supports stem elongation and spikelet formation.',
      '- **4th Irrigation — Flowering (80–85 DAS):** Critical for grain set.',
      '- **5th & 6th — Milking (100–105 DAS) & Dough (115–120 DAS):** Avoid irrigation on windy days to prevent lodging.',
      '- **Nitrogen Split:** Apply 50% N + full P & K at sowing; split remaining 50% N after 1st (CRI) and 2nd irrigation.',
    ].join('\n');
  }
  if (lower.includes('scheme') || lower.includes('pm-kisan') || lower.includes('pmfby') || lower.includes('kcc')) {
    return [
      statusLine,
      '',
      '**Key Indian Government Agricultural Schemes:**',
      '- **PM-KISAN:** ₹6,000/year in three ₹2,000 installments (pmkisan.gov.in).',
      '- **PMFBY Crop Insurance:** Capped farmer premium of 2% (Kharif), 1.5% (Rabi), and 5% (horticulture/commercial) at pmfby.gov.in.',
      '- **Kisan Credit Card (KCC):** Short-term crop credit up to ₹3 lakh with interest subvention (effective ~4% p.a. on prompt repayment).',
      '- See the **Govt Schemes** page for full eligibility & document checklists.',
    ].join('\n');
  }
  if (lower.includes('rice') || lower.includes('paddy') || lower.includes('cotton') || lower.includes('onion') || lower.includes('tomato')) {
    return [
      statusLine,
      '',
      '**Crop Management Quick Checklist:**',
      '- **Water Management:** Maintain 2–5 cm standing water only during active vegetative/panicle initiation for paddy; use drip fertigation for cotton, onion, and tomato.',
      '- **Disease Watch:** Scout lower leaves weekly after rain or high humidity (>80%) and use **Disease Scan** or consult your local KVK before spraying.',
      '- **Market Timing:** Check **Mandi Prices** and **Price AI** before harvest dispatch.',
    ].join('\n');
  }
  if (lower.includes('fertilizer') || lower.includes('npk') || lower.includes('soil')) {
    return [
      statusLine,
      '',
      '**Soil & Fertilizer Best Practices:**',
      '- Test soil every 2 years under the **Soil Health Card** scheme before applying Urea/DAP.',
      '- Use our **Crop Recommendation** tool to match your N-P-K and pH values to suitable crops.',
      '- Apply Phosphorus and Potash basally at sowing; split Nitrogen in 2–3 doses.',
    ].join('\n');
  }
  return [
    statusLine,
    '',
    'For live conversational AI and crop image analysis, ensure a funded `OLLAMA_API_KEY` is active on Ollama Cloud.',
    'Meanwhile, you can use AgriSmart’s trained ML tools directly:',
    '- **Crop Recommendation** for soil NPK + weather matching',
    '- **Yield Prediction** with MAE/RMSE/R² metrics',
    '- **Live Weather & Alerts** via Open-Meteo',
    '- **Government Schemes** directory for PM-KISAN, PMFBY, and KCC.',
  ].join('\n');
}

async function callOllamaChat(
  model: string,
  payload: Record<string, unknown>,
  requireVision: boolean
): Promise<{ modelUsed: string; content: string }> {
  const tryModel = async (targetModel: string) => {
    const resp = await fetch(`${env.ollamaBaseUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ollamaApiKey}`,
      },
      body: JSON.stringify({ ...payload, model: targetModel, stream: false }),
      signal: AbortSignal.timeout(25000),
    });
    return resp;
  };

  let usedModel = model;
  let resp = await tryModel(usedModel);

  // If preferred model (e.g. llama3.2) is unavailable on Ollama Cloud (HTTP 404),
  // dynamically pick a live supported model from /api/tags
  if (resp.status === 404) {
    const tagsResp = await fetch(`${env.ollamaBaseUrl}/tags`, {
      headers: { Authorization: `Bearer ${env.ollamaApiKey}` },
      signal: AbortSignal.timeout(8000),
    });
    if (tagsResp.ok) {
      const tags = (await tagsResp.json()) as {
        models?: Array<{ name: string; capabilities?: string[] }>;
      };
      const candidates = (tags.models || []).filter((m) =>
        requireVision
          ? m.capabilities?.includes('vision') && m.capabilities?.includes('completion')
          : m.capabilities?.includes('completion')
      );
      const preferredOrder = ['gemma4:31b', 'glm-5.3-flash', 'deepseek-v4.1-flash', 'gpt-oss:20b'];
      const picked =
        candidates.find((c) => preferredOrder.includes(c.name)) || candidates[0];
      if (picked) {
        usedModel = picked.name;
        resp = await tryModel(usedModel);
      }
    }
  }

  if (!resp.ok) {
    let detail = `HTTP ${resp.status}`;
    try {
      const errJson = (await resp.json()) as { error?: string };
      if (errJson?.error) detail = `HTTP ${resp.status}: ${errJson.error}`;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(`Ollama Cloud (${detail})`);
  }

  const json = (await resp.json()) as {
    message?: { content?: string };
    response?: string;
  };
  const content = json.message?.content || json.response || '';
  if (!content) throw new Error('Empty response from Ollama Cloud');
  return { modelUsed: usedModel, content };
}

export async function chatWithAgriBot(messages: AgriBotMessage[]) {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const hasImage = messages.some((m) => Boolean(m.imageBase64));
  const model = hasImage ? env.ollamaVisionModel : env.ollamaTextModel;

  if (!env.ollamaApiKey) {
    return {
      reply: buildFallbackChatReply(lastUser?.content || '', hasImage),
      modelUsed: `${model} (unavailable — fallback)`,
      isLiveAI: false,
      notice: 'OLLAMA_API_KEY is not configured on the backend. Returning structured agronomic fallback.',
    };
  }

  try {
    const formattedMessages = [
      { role: 'system', content: AGRIBOT_SYSTEM_PROMPT },
      ...messages.map((m) => {
        const cleanBase64 = m.imageBase64
          ? m.imageBase64.replace(/^data:image\/\w+;base64,/, '')
          : undefined;
        return {
          role: m.role,
          content: m.content,
          ...(cleanBase64 ? { images: [cleanBase64] } : {}),
        };
      }),
    ];

    const result = await callOllamaChat(model, { messages: formattedMessages }, hasImage);

    return {
      reply: result.content,
      modelUsed: result.modelUsed,
      isLiveAI: true,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Ollama Cloud request failed.';
    console.warn('[Ollama] Chat error, returning honest fallback:', err);
    return {
      reply: buildFallbackChatReply(lastUser?.content || '', hasImage, errMsg),
      modelUsed: `${model} (error — fallback)`,
      isLiveAI: false,
      notice: errMsg,
    };
  }
}

export async function analyzePlantDisease(params: {
  imageBase64: string;
  cropName?: string;
  symptomsNotes?: string;
}) {
  const cleanBase64 = params.imageBase64.replace(/^data:image\/\w+;base64,/, '');

  if (!env.ollamaApiKey) {
    return {
      isLiveVisionModel: false,
      modelUsed: `${env.ollamaVisionModel} (not configured)`,
      status: 'fallback_guidance',
      diagnosis: {
        diseaseName: 'Vision Analysis Unavailable (API Key Not Configured)',
        confidenceLabel: 'Unverified — Fallback Agronomic Checklist',
        severity: 'Unknown (Manual Inspection Required)',
        symptomsExplained: [
          params.symptomsNotes
            ? `Reported symptoms: "${params.symptomsNotes}".`
            : 'No live vision model API key (`OLLAMA_API_KEY`) is configured on the backend, so automated visual lesion classification was not executed.',
          `Crop context: ${params.cropName || 'Not specified'}.`,
        ],
        recommendedTreatments: [
          'Inspect both upper and lower leaf surfaces for spores, water-soaked lesions, or insect eggs.',
          'Isolate heavily infected leaves and avoid overhead irrigation during late afternoon.',
          'Configure OLLAMA_API_KEY on the backend to enable live llama3.2-vision image diagnosis.',
        ],
        preventiveMeasures: [
          'Use certified disease-free seeds and maintain recommended plant spacing for airflow.',
          'Consult your local Krishi Vigyan Kendra (KVK) before applying systemic fungicides.',
        ],
      },
      notice:
        'Live plant disease image analysis requires OLLAMA_API_KEY (llama3.2-vision) on the backend. This response is an honest fallback rather than a fabricated vision prediction.',
    };
  }

  try {
    const prompt = `Analyze this plant/crop leaf image carefully.
Crop hint: ${params.cropName || 'Unknown'}
Farmer notes: ${params.symptomsNotes || 'None'}

Respond ONLY with valid JSON matching this exact schema:
{
  "diseaseName": "string (e.g., Healthy Leaf, Tomato Early Blight, Wheat Rust, etc.)",
  "confidenceLabel": "High | Moderate | Low",
  "severity": "None | Mild | Moderate | Severe",
  "symptomsExplained": ["bullet 1", "bullet 2"],
  "recommendedTreatments": ["organic or chemical treatment step 1", "step 2"],
  "preventiveMeasures": ["prevention 1", "prevention 2"]
}`;

    const { modelUsed, content: rawContent } = await callOllamaChat(
      env.ollamaVisionModel,
      {
        messages: [
          {
            role: 'user',
            content: prompt,
            images: [cleanBase64],
          },
        ],
        format: 'json',
      },
      true
    );
    const parsed = JSON.parse(rawContent) as {
      diseaseName: string;
      confidenceLabel: string;
      severity: string;
      symptomsExplained: string[];
      recommendedTreatments: string[];
      preventiveMeasures: string[];
    };

    return {
      isLiveVisionModel: true,
      modelUsed,
      status: 'analyzed',
      diagnosis: parsed,
    };
  } catch (err) {
    console.warn('[Ollama Vision] Failed:', err);
    return {
      isLiveVisionModel: false,
      modelUsed: `${env.ollamaVisionModel} (error fallback)`,
      status: 'fallback_guidance',
      diagnosis: {
        diseaseName: 'Vision Analysis Temporarily Unavailable',
        confidenceLabel: 'Low (API Error)',
        severity: 'Unknown',
        symptomsExplained: [
          'The vision model request failed or returned an unparseable response.',
          params.symptomsNotes ? `Farmer notes: ${params.symptomsNotes}` : 'Please retry with a clear, well-lit leaf photo.',
        ],
        recommendedTreatments: [
          'Retry image upload or consult local KVK agricultural officer.',
        ],
        preventiveMeasures: [
          'Remove visibly necrotic foliage and avoid excess nitrogen irrigation.',
        ],
      },
      notice: err instanceof Error ? err.message : 'Vision model call failed.',
    };
  }
}

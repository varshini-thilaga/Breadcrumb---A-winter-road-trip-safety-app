import { NextRequest, NextResponse } from "next/server";
import { PacketSummary } from "@/lib/types";

interface SummaryRequestBody {
  driverName?: string;
  route?: string;
  locationLabel?: string;
  lat?: number;
  lng?: number;
  vehicle?: string;
  passengers?: number;
  medicalNeeds?: string[];
  fuelLevel?: number;
  survivalHours?: number;
  temperatureC?: number;
  lastCheckIn?: string;
  emergencyContactName?: string;
}

const MEDICAL_TIPS: Record<string, string> = {
  asthma: "Keep asthma inhalers warm inside a coat pocket so the spray works properly in cold air.",
  heart: "Avoid shoveling heavy snow or walking in the cold; stay seated inside and rest.",
  infant: "Keep the baby's head covered and hold them close for shared body warmth.",
  elderly: "Check hands and feet often for numbness and layer blankets over shoulders and legs.",
  diabetic: "Keep insulin from freezing and eat small snacks with water to keep blood sugar steady.",
};

function buildTemplateSummary(body: SummaryRequestBody): PacketSummary {
  const driver = body.driverName || "The driver";
  const pax = body.passengers ?? 1;
  const otherCount = Math.max(0, pax - 1);
  const needs = body.medicalNeeds || [];
  const needsText =
    needs.length > 0 ? ` Medical notes: ${needs.join(", ")}.` : "";
  const loc = body.locationLabel || "their planned route";
  const coords =
    typeof body.lat === "number" && typeof body.lng === "number"
      ? ` (${body.lat.toFixed(4)}, ${body.lng.toFixed(4)})`
      : "";
  const temp =
    typeof body.temperatureC === "number" ? `${Math.round(body.temperatureC)}°C` : "cold conditions";
  const survival = body.survivalHours ?? 10;

  const responderSummary = `${driver}${
    otherCount > 0 ? ` and ${otherCount} passenger(s)` : ""
  } in a ${body.vehicle || "vehicle"} missed a safety check-in near ${loc}${coords} along ${
    body.route || "the planned route"
  }.${needsText} Fuel/battery is at ${
    body.fuelLevel ?? 50
  }% with ~${survival} hours of estimated cabin warmth in ${temp}.`;

  const familySummary = `${driver} missed their scheduled safety check-in near ${loc}. They are traveling in ${
    body.vehicle || "their car"
  } with ${pax} ${
    pax === 1 ? "person" : "people"
  } and have about ${survival} hours of warmth left. Responders have their exact GPS location and route details.`;

  const adviceLines = needs
    .map((n) => MEDICAL_TIPS[n.toLowerCase()])
    .filter(Boolean);
  const medicalAdvice =
    adviceLines.length > 0
      ? adviceLines.join(" ")
      : "Stay inside the vehicle, clear the tailpipe of snow before running the heater 10 minutes per hour, and keep everyone bundled in dry layers.";

  return {
    responderSummary,
    familySummary,
    medicalAdvice,
    generatedBy: "template",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body: SummaryRequestBody = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey.trim().length === 0) {
      return NextResponse.json(buildTemplateSummary(body));
    }

    const prompt = `You are a calm emergency dispatch assistant for a winter road-trip safety app called Breadcrumb.
Given this Rescue Packet JSON, return ONLY valid JSON with three keys:
1. "responderSummary": A calm, plain-language 3-sentence summary for emergency responders (who, how many people, medical needs, exact location/route, fuel & survival hours).
2. "familySummary": A gentle, reassuring 2-3 sentence version in very simple words for the family emergency contact (no jargon).
3. "medicalAdvice": Short, practical, plain-language stranded advice tailored to the passengers' medical needs (${(
      body.medicalNeeds || []
    ).join(", ") || "general winter safety"}).

Packet data:
${JSON.stringify(body, null, 2)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
          },
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!res.ok) {
      return NextResponse.json(buildTemplateSummary(body));
    }

    const data = await res.json();
    const rawText: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(buildTemplateSummary(body));
    }

    const parsed = JSON.parse(rawText);
    if (
      typeof parsed?.responderSummary === "string" &&
      typeof parsed?.familySummary === "string" &&
      typeof parsed?.medicalAdvice === "string"
    ) {
      const summary: PacketSummary = {
        responderSummary: parsed.responderSummary,
        familySummary: parsed.familySummary,
        medicalAdvice: parsed.medicalAdvice,
        generatedBy: "gemini",
      };
      return NextResponse.json(summary);
    }

    return NextResponse.json(buildTemplateSummary(body));
  } catch {
    return NextResponse.json(
      buildTemplateSummary({
        driverName: "The driver",
        passengers: 1,
      })
    );
  }
}

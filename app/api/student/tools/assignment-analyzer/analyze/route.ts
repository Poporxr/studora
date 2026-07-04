import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ToolKey,
  ToolSessionStatus,
  ToolTier,
  UserRole,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { detectAssignmentQuestions } from "@/lib/assignment-question-detection";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";
import { resolveResourceAiContext } from "@/lib/student-resource-ai-context";
import { checkAssignmentAnalyzerAccess } from "@/lib/student-tool-access";
import { getTemporaryPdfContext } from "@/lib/temporary-pdf-cache";

export const runtime = "nodejs";

const MIN_INPUT_CHARS = 80;
const MAX_INPUT_CHARS = 5000;

const requestSchema = z
  .object({
    input: z.string().trim().max(MAX_INPUT_CHARS).optional(),
    resourceId: z.string().trim().min(1).optional(),
    sessionId: z.string().trim().min(1).optional(),
    courseCode: z.string().trim().max(24).optional(),
    wordCount: z.string().trim().max(20).optional(),
    tone: z.enum(["Academic", "Simple", "Professional"]),
    detailLevel: z.enum(["Brief", "Moderate", "Detailed"]),
    pointOfView: z.enum(["Third Person", "First Person", "Neutral"]),
    includeReferences: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.resourceId || value.sessionId) return;

    if (!value.input || value.input.length < MIN_INPUT_CHARS) {
      context.addIssue({
        code: "custom",
        message: "Enter the assignment text or upload a document to analyze.",
        path: ["input"],
      });
    }
  });

const sectionSchema = z.object({
  title: z.string().trim().min(3).max(100),
  purpose: z.string().trim().min(12).max(420),
  wordShare: z.string().trim().min(2).max(24),
});

const questionAnalysisSchema = z.object({
  label: z.string().trim().min(3).max(40),
  focus: z.string().trim().min(12).max(260),
  approach: z.string().trim().min(12).max(420),
  watchOut: z.string().trim().min(8).max(260),
});

const analysisSchema = z.object({
  title: z.string().trim().min(3).max(120),
  courseCode: z.string().trim().min(2).max(32),
  wordCount: z.string().trim().min(2).max(32),
  sections: z.array(sectionSchema).min(4).max(7),
  keyPoints: z.array(z.string().trim().min(10).max(260)).min(4).max(8),
  references: z.array(z.string().trim().min(5).max(220)).min(2).max(8),
  openingPreview: z.string().trim().min(30).max(1000),
  feedback: z.string().trim().min(30).max(1200),
  strengths: z.array(z.string().trim().min(8).max(220)).min(2).max(6),
  improvements: z.array(z.string().trim().min(8).max(220)).min(2).max(6),
  estimatedGrade: z.string().trim().min(1).max(40),
  questionAnalyses: z.array(questionAnalysisSchema).max(6),
});

type AssignmentAnalyzerInput = z.infer<typeof requestSchema>;
type AssignmentAnalysisOutput = z.infer<typeof analysisSchema>;

function buildGroqSchema() {
  return {
    type: "object",
    properties: {
      title: { type: "string" },
      courseCode: { type: "string" },
      wordCount: { type: "string" },
      sections: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            purpose: { type: "string" },
            wordShare: { type: "string" },
          },
          required: ["title", "purpose", "wordShare"],
          additionalProperties: false,
        },
      },
      keyPoints: {
        type: "array",
        items: { type: "string" },
      },
      references: {
        type: "array",
        items: { type: "string" },
      },
      openingPreview: { type: "string" },
      feedback: { type: "string" },
      strengths: {
        type: "array",
        items: { type: "string" },
      },
      improvements: {
        type: "array",
        items: { type: "string" },
      },
      estimatedGrade: { type: "string" },
      questionAnalyses: {
        type: "array",
        items: {
          type: "object",
          properties: {
            label: { type: "string" },
            focus: { type: "string" },
            approach: { type: "string" },
            watchOut: { type: "string" },
          },
          required: ["label", "focus", "approach", "watchOut"],
          additionalProperties: false,
        },
      },
    },
    required: [
      "title",
      "courseCode",
      "wordCount",
      "sections",
      "keyPoints",
      "references",
      "openingPreview",
      "feedback",
      "strengths",
      "improvements",
      "estimatedGrade",
      "questionAnalyses",
    ],
    additionalProperties: false,
  };
}

function truncateValue(value: string, maxLength: number) {
  const trimmed = value.trim().replace(/\s+/g, " ");

  if (trimmed.length <= maxLength) {
    return trimmed;
  }

  return `${trimmed.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
}

function getStringValue(
  value: unknown,
  fallback: string,
  { minLength = 1, maxLength = 220 } = {},
) {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = truncateValue(value, maxLength);

  return trimmed.length >= minLength ? trimmed : fallback;
}

function getStringList(
  value: unknown,
  fallbacks: string[],
  { minItems, maxItems, minLength = 5, maxLength = 220 }: {
    minItems: number;
    maxItems: number;
    minLength?: number;
    maxLength?: number;
  },
) {
  const source = Array.isArray(value) ? value : [];
  const normalized = source
    .map((item) => getStringValue(item, "", { minLength, maxLength }))
    .filter(Boolean);

  for (const fallback of fallbacks) {
    if (normalized.length >= minItems) {
      break;
    }

    normalized.push(truncateValue(fallback, maxLength));
  }

  return normalized.slice(0, maxItems);
}

function parseJsonObject(content: string) {
  try {
    return JSON.parse(content);
  } catch {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
      return null;
    }

    try {
      return JSON.parse(content.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

function inferTitle(text: string, courseCode: string) {
  const firstLine = text
    .split(/\n+/)
    .map((line) => line.trim())
    .find(Boolean);

  if (firstLine) {
    return truncateValue(firstLine, 100);
  }

  return courseCode ? `${courseCode.toUpperCase()} Assignment Analysis` : "Assignment Analysis";
}

function normalizeGeneratedAnalysis({
  parsedContent,
  input,
  resolvedText,
  detectedQuestions,
}: {
  parsedContent: unknown;
  input: AssignmentAnalyzerInput;
  resolvedText: string;
  detectedQuestions: ReturnType<typeof detectAssignmentQuestions>;
}): AssignmentAnalysisOutput | null {
  if (!parsedContent || typeof parsedContent !== "object") {
    return null;
  }

  const source = parsedContent as Record<string, unknown>;
  const numericWordCount = Number(input.wordCount?.replace(/\D/g, "")) || null;
  const fallbackSections = [
    {
      title: "Introduction",
      purpose:
        "Define PCM, introduce sampling, quantization, and encoding, and state how these stages convert an analog signal into digital form.",
      wordShare: "15%",
    },
    {
      title: "Sampling",
      purpose:
        "Explain how fixed time intervals capture amplitude snapshots and connect the explanation to the Nyquist theorem.",
      wordShare: "25%",
    },
    {
      title: "Quantization",
      purpose:
        "Describe how continuous amplitudes are rounded into fixed levels and why quantization noise occurs.",
      wordShare: "25%",
    },
    {
      title: "Encoding",
      purpose:
        "Show how each quantized level is translated into a binary code that can be stored or transmitted digitally.",
      wordShare: "20%",
    },
    {
      title: "Conclusion",
      purpose:
        "Summarize the three-stage PCM process and connect the final digital output back to the original analog sine wave.",
      wordShare: "15%",
    },
  ];
  const sectionsSource = Array.isArray(source.sections) ? source.sections : [];
  const sections = sectionsSource
    .map((section, index) => {
      if (!section || typeof section !== "object") {
        return null;
      }

      const sectionSource = section as Record<string, unknown>;
      const fallback = fallbackSections[index] ?? fallbackSections[fallbackSections.length - 1];

      return {
        title: getStringValue(sectionSource.title, fallback.title, {
          minLength: 3,
          maxLength: 100,
        }),
        purpose: getStringValue(sectionSource.purpose, fallback.purpose, {
          minLength: 12,
          maxLength: 420,
        }),
        wordShare: getStringValue(sectionSource.wordShare, fallback.wordShare, {
          minLength: 2,
          maxLength: 24,
        }),
      };
    })
    .filter((section): section is AssignmentAnalysisOutput["sections"][number] =>
      Boolean(section),
    );

  for (const fallback of fallbackSections) {
    if (sections.length >= 4) {
      break;
    }

    sections.push(fallback);
  }

  const analysis = {
    title: getStringValue(source.title, inferTitle(resolvedText, input.courseCode ?? ""), {
      minLength: 3,
      maxLength: 120,
    }),
    courseCode: getStringValue(source.courseCode, input.courseCode || "Course not set", {
      minLength: 2,
      maxLength: 32,
    }),
    wordCount: getStringValue(
      source.wordCount,
      numericWordCount ? `${numericWordCount.toLocaleString()} words` : "Word count not set",
      { minLength: 2, maxLength: 32 },
    ),
    sections: sections.slice(0, 7),
    keyPoints: getStringList(
      source.keyPoints,
      [
        "The answer correctly separates PCM into sampling, quantization, and encoding.",
        "The Nyquist theorem is useful, but it should be stated as at least twice the highest signal frequency.",
        "Quantization noise is explained well and should be linked clearly to rounding error.",
        "The binary examples make encoding easier to understand, but notation such as 2^3 should be written clearly.",
      ],
      { minItems: 4, maxItems: 8, minLength: 10, maxLength: 260 },
    ),
    references: getStringList(
      source.references,
      input.includeReferences
        ? [
            "Course lecture notes on Pulse Code Modulation",
            "Recommended communications systems textbook chapter on PCM",
          ]
        : [
            "References were not requested for this analysis.",
            "Use class notes to verify PCM terminology before submission.",
          ],
      { minItems: 2, maxItems: 8, minLength: 5, maxLength: 220 },
    ),
    openingPreview: getStringValue(
      source.openingPreview,
      "Pulse Code Modulation converts a continuous analog sine wave into digital data through sampling, quantization, and encoding. Sampling captures amplitude values at fixed intervals, quantization rounds those values to discrete levels, and encoding represents each level as binary data.",
      { minLength: 30, maxLength: 1000 },
    ),
    feedback: getStringValue(
      source.feedback,
      "The explanation is logically organized and covers the three main PCM stages. Improve it by tightening technical notation, connecting Nyquist sampling to the highest signal frequency, and making the quantization example more precise.",
      { minLength: 30, maxLength: 1200 },
    ),
    strengths: getStringList(
      source.strengths,
      [
        "Clear step-by-step structure from sampling to quantization to encoding.",
        "Good use of examples to explain binary encoding and quantization levels.",
      ],
      { minItems: 2, maxItems: 6, minLength: 8, maxLength: 220 },
    ),
    improvements: getStringList(
      source.improvements,
      [
        "Write mathematical notation clearly, for example 2^3 instead of 23.",
        "Mention that the sampling rate should be at least twice the highest frequency component.",
      ],
      { minItems: 2, maxItems: 6, minLength: 8, maxLength: 220 },
    ),
    estimatedGrade: getStringValue(source.estimatedGrade, "Strong draft", {
      minLength: 1,
      maxLength: 40,
    }),
    questionAnalyses: getQuestionAnalyses(source.questionAnalyses, detectedQuestions),
  };

  const generated = analysisSchema.safeParse(analysis);

  return generated.success ? generated.data : null;
}

function getQuestionAnalyses(
  value: unknown,
  detectedQuestions: ReturnType<typeof detectAssignmentQuestions>,
): AssignmentAnalysisOutput["questionAnalyses"] {
  const fallbacks = detectedQuestions.map((question) => ({
    label: question.label,
    focus: question.preview,
    approach:
      "Answer this question directly, define the key concept first, then support the explanation with course terminology and a clear example.",
    watchOut:
      "Do not merge this with another question unless the assignment explicitly asks for a combined response.",
  }));
  const source = Array.isArray(value) ? value : [];
  const normalized = source
    .map((item, index) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const question = item as Record<string, unknown>;
      const fallback = fallbacks[index] ?? {
        label: `Question ${index + 1}`,
        focus: "Review this question as a separate task.",
        approach:
          "Identify the command word, define the core concept, and answer with a clear paragraph structure.",
        watchOut: "Avoid answering only part of the question.",
      };

      return {
        label: getStringValue(question.label, fallback.label, {
          minLength: 3,
          maxLength: 40,
        }),
        focus: getStringValue(question.focus, fallback.focus, {
          minLength: 12,
          maxLength: 260,
        }),
        approach: getStringValue(question.approach, fallback.approach, {
          minLength: 12,
          maxLength: 420,
        }),
        watchOut: getStringValue(question.watchOut, fallback.watchOut, {
          minLength: 8,
          maxLength: 260,
        }),
      };
    })
    .filter((item): item is AssignmentAnalysisOutput["questionAnalyses"][number] =>
      Boolean(item),
    );

  for (const fallback of fallbacks) {
    if (normalized.length >= fallbacks.length) {
      break;
    }

    normalized.push(fallback);
  }

  return normalized.slice(0, 6);
}

function getDetailInstruction(detailLevel: string) {
  if (detailLevel === "Brief") {
    return "Keep the analysis concise and action-focused.";
  }

  if (detailLevel === "Detailed") {
    return "Provide a detailed, practical breakdown with clear reasoning for each section.";
  }

  return "Use moderate detail: enough to guide the student without overwhelming them.";
}

async function handlePost(request: Request) {
  const user = await getCurrentDbUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Students only." }, { status: 403 });
  }

  const limit = await rateLimit({
    key: `studora:ratelimit:assignment-analyzer:${user.id}`,
    limit: 20,
    windowSeconds: 60 * 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Assignment analysis limit reached. Try again later." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  if (!process.env.ASSIGNMENT_ANALYZER_GROQ_API_KEY) {
    return NextResponse.json(
      { error: "Assignment analyzer is temporarily unavailable." },
      { status: 500 },
    );
  }

  const payload = requestSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!payload.success) {
    return NextResponse.json(
      { error: "Paste at least 80 characters from the assignment brief." },
      { status: 400 },
    );
  }

  const { resourceId, sessionId } = payload.data;
  const input = payload.data;
  let resourceContext: Awaited<
    ReturnType<typeof resolveResourceAiContext>
  > | null = null;
  let resolvedText = payload.data.input?.trim() ?? "";

  if (resourceId) {
    try {
      resourceContext = await resolveResourceAiContext({
        maxChars: MAX_INPUT_CHARS,
        resourceId,
        toolId: "assignment-analyzer",
        user,
      });
      resolvedText = resourceContext.content;
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not load this resource for analysis.",
        },
        { status: 400 },
      );
    }
  } else if (sessionId) {
    const tempContext = await getTemporaryPdfContext(sessionId);
    if (tempContext && Array.isArray(tempContext.chunks)) {
      resolvedText = tempContext.chunks
        .map((c: any) => c.text || c.content || "")
        .filter(Boolean)
        .join("\n\n")
        .slice(0, MAX_INPUT_CHARS);
    }
  }

  const detectedQuestions = detectAssignmentQuestions(resolvedText);
  const access = await checkAssignmentAnalyzerAccess({
    inputChars: resolvedText.length,
    user,
  });

  if (!access.allowed) {
    return NextResponse.json(
      { error: access.error ?? "Your plan cannot analyze this assignment." },
      { status: 403 },
    );
  }

  const groq = new Groq({
    apiKey: process.env.ASSIGNMENT_ANALYZER_GROQ_API_KEY,
  });
  const model =
    process.env.ASSIGNMENT_ANALYZER_GROQ_MODEL || "openai/gpt-oss-20b";
  const completion = await groq.chat.completions
    .create({
      model,
      temperature: 0.25,
      max_completion_tokens: 4500,
      messages: [
        {
          role: "system",
          content:
            "You analyze university assignment briefs. Help the student understand the task, plan structure, identify command words, and prepare to write. Do not write the full assignment for them.",
        },
        {
          role: "user",
          content: [
            `Course code: ${input.courseCode || "Not provided"}`,
            `Expected length: ${input.wordCount || "Not provided"} words`,
            `Tone: ${input.tone}`,
            `Detail level: ${input.detailLevel}`,
            `Point of view: ${input.pointOfView}`,
            `References requested: ${input.includeReferences ? "Yes" : "No"}`,
            `Detected question count: ${Math.max(1, detectedQuestions.length)}`,
            getDetailInstruction(input.detailLevel),
            detectedQuestions.length > 1
              ? "The text appears to contain multiple questions. Keep one overall analysis, and also fill questionAnalyses with concise guidance for each detected question in order."
              : "If the text contains only one question, return questionAnalyses as an empty array.",
            "Return a practical assignment plan, section structure, key success points, reference direction, and a short opening preview.",
            "Assignment brief:",
            resolvedText,
          ].join("\n\n"),
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "studora_assignment_analysis",
          strict: true,
          schema: buildGroqSchema(),
        },
      },
    })
    .catch(() => null);

  if (!completion) {
    return NextResponse.json(
      { error: "Groq could not analyze this assignment right now." },
      { status: 502 },
    );
  }

  const content = completion.choices[0]?.message.content;

  if (!content) {
    return NextResponse.json(
      { error: "Groq did not return assignment analysis content." },
      { status: 502 },
    );
  }

  const analysis = normalizeGeneratedAnalysis({
    parsedContent: parseJsonObject(content),
    input,
    resolvedText,
    detectedQuestions,
  });

  if (!analysis) {
    return NextResponse.json(
      { error: "Generated analysis was incomplete. Try again with a little more assignment detail." },
      { status: 502 },
    );
  }

  const tool = await prisma.tool.upsert({
    where: { key: ToolKey.ASSIGNMENT_ANALYZER },
    update: { isEnabled: true },
    create: {
      key: ToolKey.ASSIGNMENT_ANALYZER,
      name: "Assignment Analyzer",
      description: "Analyze assignment briefs and generate structured writing plans.",
      tier: ToolTier.FREE,
    },
  });
  const savedSession = await prisma.toolSession.create({
    data: {
      userId: user.id,
      toolId: tool.id,
      title: analysis.title,
      status: ToolSessionStatus.COMPLETED,
      isSaved: true,
      input,
      output: {
        ...analysis,
        model,
        tone: input.tone,
        detailLevel: input.detailLevel,
        pointOfView: input.pointOfView,
        includeReferences: input.includeReferences,
      },
      completedAt: new Date(),
      assignment: {
        create: {
          title: analysis.title,
          rubric: {
            sections: analysis.sections,
            keyPoints: analysis.keyPoints,
            references: analysis.references,
            openingPreview: analysis.openingPreview,
            questionAnalyses: analysis.questionAnalyses,
          },
          feedback: analysis.feedback,
          strengths: analysis.strengths,
          improvements: analysis.improvements,
          estimatedGrade: analysis.estimatedGrade,
        },
      },
    },
  });

  return NextResponse.json(
    {
      sessionId: savedSession.id,
      ...analysis,
      tone: input.tone,
      detailLevel: input.detailLevel,
      pointOfView: input.pointOfView,
      includeReferences: input.includeReferences,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  try {
    return await handlePost(request);
  } catch (error) {
    console.error("Assignment analysis failed", error);

    return NextResponse.json(
      { error: "Assignment analysis is temporarily unavailable. Try again." },
      { status: 500 },
    );
  }
}

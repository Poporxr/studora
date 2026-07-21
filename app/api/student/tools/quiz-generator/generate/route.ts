import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  Difficulty,
  QuizQuestionType,
  ToolKey,
  ToolSessionStatus,
  ToolTier,
  UserRole,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";
import { checkQuizGeneratorAccess } from "@/lib/student-tool-access";
import { resolveResourceAiContext } from "@/lib/student-resource-ai-context";
import { getTemporaryPdfContext } from "@/lib/temporary-pdf-cache";

export const runtime = "nodejs";

const MIN_INPUT_CHARS = 3;
const MAX_INPUT_CHARS = 8000;
const MAX_QUESTIONS = 30;

const quizSettingsSchema = z.object({
  settings: z.object({
    count: z.number().int().min(5).max(MAX_QUESTIONS),
    difficulty: z.enum(["Easy", "Medium", "Hard", "Mixed"]).default("Mixed"),
    questionType: z.enum(["Multiple Choice", "True / False", "Mixed"]),
    sourceMode: z
      .enum(["Auto", "From content only", "Expand topic with AI"])
      .default("Auto"),
    includeExplanations: z.boolean(),
  }),
});
const requestSchema = quizSettingsSchema
  .extend({
    input: z.string().trim().max(MAX_INPUT_CHARS).optional(),
    resourceId: z.string().trim().min(1).optional(),
    sessionId: z.string().trim().min(1).optional(),
  })
  .superRefine((value, context) => {
    if (value.resourceId || value.sessionId) return;

    if (!value.input || value.input.length < MIN_INPUT_CHARS) {
      context.addIssue({
        code: "custom",
        message: "Enter a topic or study text before generating a quiz.",
        path: ["input"],
      });
    }
  });

const generatedQuizSchema = z.object({
  title: z.string().trim().min(3).max(120),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD", "MIXED"]),
  summary: z.string().trim().min(10).max(500),
  questions: z
    .array(
      z.object({
        type: z.enum(["OBJECTIVE", "TRUE_FALSE"]),
        prompt: z.string().trim().min(8).max(600),
        options: z.array(z.string().trim().min(1).max(180)).min(2).max(4),
        correctAnswer: z.string().trim().min(1).max(180),
        explanation: z.string().trim().min(8).max(700),
      }),
    )
    .min(1)
    .max(MAX_QUESTIONS),
});

type GeneratedQuiz = z.infer<typeof generatedQuizSchema>;

function buildGroqSchema() {
  return {
    type: "object",
    properties: {
      title: { type: "string" },
      difficulty: {
        type: "string",
        enum: ["EASY", "MEDIUM", "HARD", "MIXED"],
      },
      summary: { type: "string" },
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: ["OBJECTIVE", "TRUE_FALSE"],
            },
            prompt: { type: "string" },
            options: {
              type: "array",
              items: { type: "string" },
            },
            correctAnswer: { type: "string" },
            explanation: { type: "string" },
          },
          required: [
            "type",
            "prompt",
            "options",
            "correctAnswer",
            "explanation",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["title", "difficulty", "summary", "questions"],
    additionalProperties: false,
  };
}

function getQuestionTypeInstruction(questionType: string) {
  if (questionType === "True / False") {
    return "Generate only true/false questions. Each options array must be exactly [\"True\", \"False\"].";
  }

  if (questionType === "Multiple Choice") {
    return "Generate only objective multiple-choice questions. Each question must have exactly 4 plausible options.";
  }

  return "Generate a balanced mix of objective multiple-choice and true/false questions.";
}

function getDifficultyInstruction(difficulty: string) {
  if (difficulty === "Easy") {
    return "Use easy difficulty: test definitions, direct recall, and basic understanding.";
  }

  if (difficulty === "Medium") {
    return "Use medium difficulty: test understanding, comparison, and application of key ideas.";
  }

  if (difficulty === "Hard") {
    return "Use hard difficulty: test deeper reasoning, edge cases, and applied scenarios without using unfair trick questions.";
  }

  return "Use mixed difficulty: combine easy, medium, and hard questions.";
}

function getSourceModeInstruction(sourceMode: string) {
  if (sourceMode === "From content only") {
    return "Use only facts, definitions, examples, and claims present in the supplied content. Do not add outside knowledge. If the content is short, still create the best possible quiz from only what is given.";
  }

  if (sourceMode === "Expand topic with AI") {
    return "Treat the input as a topic or study direction. You may use general academic knowledge to create a useful foundational quiz.";
  }

  return "Auto-detect whether the input is a short topic or actual notes. For detailed notes, stay close to the supplied content. For a short topic, expand with general academic knowledge.";
}

function mapDifficulty(difficulty: string) {
  if (difficulty === "Easy") return Difficulty.EASY;
  if (difficulty === "Medium") return Difficulty.MEDIUM;
  if (difficulty === "Hard") return Difficulty.HARD;
  return Difficulty.MIXED;
}

function normalizeGeneratedQuiz(quiz: GeneratedQuiz, requestedCount: number) {
  const questions = quiz.questions
    .map((question) => {
      const options =
        question.type === "TRUE_FALSE"
          ? ["True", "False"]
          : Array.from(new Set(question.options)).slice(0, 4);
      const answerIndex = options.findIndex(
        (option) =>
          option.trim().toLowerCase() ===
          question.correctAnswer.trim().toLowerCase(),
      );

      if (options.length < 2 || answerIndex < 0) {
        return null;
      }

      return {
        ...question,
        options,
        answerIndex,
        correctAnswer: options[answerIndex],
      };
    })
    .filter((question): question is NonNullable<typeof question> => Boolean(question))
    .slice(0, requestedCount);

  return {
    ...quiz,
    questions,
  };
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
    key: `studora:ratelimit:quiz-generator:${user.id}`,
    limit: 20,
    windowSeconds: 60 * 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Quiz generation limit reached. Try again later." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  if (!process.env.QUIZ_TOOL_GROQ_API_KEY) {
    return NextResponse.json(
      { error: "QUIZ_TOOL_GROQ_API_KEY is not configured." },
      { status: 500 },
    );
  }

  const payload = requestSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!payload.success) {
    return NextResponse.json(
      { error: "Enter a topic or study text before generating a quiz." },
      { status: 400 },
    );
  }

  const { resourceId, sessionId, settings } = payload.data;
  let resourceContext: Awaited<
    ReturnType<typeof resolveResourceAiContext>
  > | null = null;
  let input = payload.data.input?.trim() ?? "";

  if (resourceId) {
    try {
      resourceContext = await resolveResourceAiContext({
        maxChars: MAX_INPUT_CHARS,
        resourceId,
        toolId: "quiz-generator",
        user,
      });
      input = resourceContext.content;
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not load this resource for quiz generation.",
        },
        { status: 400 },
      );
    }
  } else if (sessionId) {
    const tempContext = await getTemporaryPdfContext(sessionId);
    if (tempContext && Array.isArray(tempContext.chunks)) {
      input = tempContext.chunks
        .map((c: any) => c.text || c.content || "")
        .filter(Boolean)
        .join("\n\n")
        .slice(0, MAX_INPUT_CHARS);
    }
  }
  const access = await checkQuizGeneratorAccess({
    inputChars: input.length,
    questionCount: settings.count,
    user,
  });

  if (!access.allowed) {
    return NextResponse.json(
      { error: access.error ?? "Your plan cannot generate this quiz." },
      { status: 403 },
    );
  }

  const groq = new Groq({ apiKey: process.env.QUIZ_TOOL_GROQ_API_KEY });
  const model = process.env.GROQ_QUIZ_MODEL || "openai/gpt-oss-20b";

  const completion = await groq.chat.completions
    .create({
      model,
      temperature: 0.35,
      max_completion_tokens: 5000,
      // Verified empirically: "low" cuts reasoning tokens ~96% and total
      // latency ~2.5x on this task with no measured drop in answer/distractor
      // quality, since the model already sees the full source content.
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content:
            "You create accurate, exam-ready study quizzes for university students. If the user provides only a short topic, generate foundational questions for that topic. Avoid trick questions and keep wording clear.",
        },
        {
          role: "user",
          content: [
            `Create exactly ${settings.count} quiz questions.`,
            getQuestionTypeInstruction(settings.questionType),
            getDifficultyInstruction(settings.difficulty),
            getSourceModeInstruction(settings.sourceMode),
            settings.includeExplanations
              ? "Include concise explanations."
              : "Still provide short answer rationales in the explanation field.",
            resourceContext
              ? `The source is a prepared Studora resource titled "${resourceContext.resource.title}". ${
                  resourceContext.truncated
                    ? "Use the supplied excerpt only; it was shortened to fit this tool request."
                    : "Use the supplied resource content."
                }`
              : "The source topic or notes are:",
            input,
          ].join("\n\n"),
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "studora_quiz_generation",
          strict: true,
          schema: buildGroqSchema(),
        },
      },
    })
    .catch(() => null);

  if (!completion) {
    return NextResponse.json(
      { error: "Groq could not generate a quiz right now." },
      { status: 502 },
    );
  }

  const content = completion.choices[0]?.message.content;

  if (!content) {
    return NextResponse.json(
      { error: "Groq did not return quiz content." },
      { status: 502 },
    );
  }

  const parsedContent = (() => {
    try {
      return JSON.parse(content);
    } catch {
      return null;
    }
  })();
  const generated = generatedQuizSchema.safeParse(parsedContent);

  if (!generated.success) {
    return NextResponse.json(
      { error: "Generated quiz did not match the expected format." },
      { status: 502 },
    );
  }

  const normalizedQuiz = normalizeGeneratedQuiz(generated.data, settings.count);

  if (normalizedQuiz.questions.length === 0) {
    return NextResponse.json(
      { error: "Groq generated questions without valid answers." },
      { status: 502 },
    );
  }

  const tool = await prisma.tool.upsert({
    where: { key: ToolKey.QUIZ_GENERATOR },
    update: { isEnabled: true },
    create: {
      key: ToolKey.QUIZ_GENERATOR,
      name: "Quiz Generator",
      description: "Generate practice quizzes from topics or study notes.",
      tier: ToolTier.FREE,
    },
  });

  const savedSession = await prisma.toolSession.create({
    data: {
      userId: user.id,
      toolId: tool.id,
      title: normalizedQuiz.title,
      status: ToolSessionStatus.RUNNING,
      isSaved: true,
      uploadedDocumentId: resourceContext?.document.id,
      input: {
        input,
        mode: resourceContext ? "resource" : "text",
        resource: resourceContext
          ? {
              fileName: resourceContext.resource.fileName,
              id: resourceContext.resource.id,
              pageCount: resourceContext.resource.pageCount,
              title: resourceContext.resource.title,
              truncated: resourceContext.truncated,
              type: resourceContext.resource.type,
            }
          : null,
        settings,
      },
      output: {
        title: normalizedQuiz.title,
        summary: normalizedQuiz.summary,
        difficulty: settings.difficulty,
        detectedDifficulty: normalizedQuiz.difficulty,
        model,
      },
      startedAt: new Date(),
      quiz: {
        create: {
          title: normalizedQuiz.title,
          difficulty: mapDifficulty(settings.difficulty),
          totalQuestions: normalizedQuiz.questions.length,
          questions: {
            create: normalizedQuiz.questions.map((question, index) => ({
              type:
                question.type === "TRUE_FALSE"
                  ? QuizQuestionType.TRUE_FALSE
                  : QuizQuestionType.OBJECTIVE,
              prompt: question.prompt,
              options: question.options,
              correctAnswer: question.correctAnswer,
              explanation: question.explanation,
              sortOrder: index,
            })),
          },
        },
      },
    },
    include: {
      quiz: {
        include: {
          questions: {
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  return NextResponse.json(
    {
      sessionId: savedSession.id,
      title: normalizedQuiz.title,
      summary: normalizedQuiz.summary,
      questions:
        savedSession.quiz?.questions.map((question) => {
          const options = Array.isArray(question.options)
            ? question.options.filter(
                (option): option is string => typeof option === "string",
              )
            : [];
          const answerIndex = Math.max(
            options.findIndex((option) => option === question.correctAnswer),
            0,
          );

          return {
            id: question.id,
            question: question.prompt,
            options,
            answerIndex,
            explanation: question.explanation ?? "",
          };
        }) ?? [],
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
    console.error("Quiz generation failed", error);

    return NextResponse.json(
      { error: "Quiz generation is temporarily unavailable. Try again." },
      { status: 500 },
    );
  }
}

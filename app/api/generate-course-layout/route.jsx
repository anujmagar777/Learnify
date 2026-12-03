import { coursesTable } from '@/config/schema';
import { db } from '@/config/db';
import { eq, and, ilike, sql } from 'drizzle-orm';
import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { getUserEmailFromRequestAsync } from '@/lib/authServer';

// Turn a title into a URL-friendly slug.
const toSlug = (value = '') =>
  value
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 120);

// Prompt template sent to the AI model for course layout generation.
const PROMPT = `Generate Learning Course depends on following details. In which Make sure to add Course Name Description (max 2 lines), Chapter Name+ Image Prompt (Create a modern, flat-style 2D digital illustration representing user Topic. Include UI/UX elements such as mockup screens, text blocks, icons, buttons, and creative workspace tools. Add symbolic elements related to user Course, like sticky notes, design components, and visual aids. Use a vibrant color palette (blues, purples, oranges) with a clean, professional look. The illustration should feel creative, tech-savvy, and educational, ideal for visualizing concepts in user Course) for Course Banner in 3d format, Topic under each chapters , Duration for each chapters etc, in JSON format only.
Schema:{
"course": {
"name": "string",
"description": "string",
"category": "string",
"level": "string",
"includeVideo": "boolean",
"noOfChapters": "number",
"chapters": [
{
"chapterName": "string",
"duration": "string",
"topics": [
"string"
],
"imagePrompt": "string"
}
]
}
}
, User Input:`;

export async function POST(req) {
  try {
    // Read form data and ensure the user is authenticated.
    const { courseId, ...formData } = await req.json();
    const userEmail = await getUserEmailFromRequestAsync(req);
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check for duplicate VERIFIED course with same name & category.
    const courseName = (formData?.name || '').trim();
    const courseCategory = (formData?.category || '').trim();
    if (courseName && courseCategory) {
      const verifiedDuplicates = await db
        .select()
        .from(coursesTable)
        .where(
          and(
            ilike(coursesTable.name, courseName),
            ilike(coursesTable.category, courseCategory),
            eq(coursesTable.reviewStatus, 'verified'),
            sql`${coursesTable.courseContent}::jsonb != '{}'::jsonb`,
          ),
        )
        .limit(1);

      if (verifiedDuplicates?.[0]) {
        return NextResponse.json(
          {
            error: 'This course is already available',
            availableCourseId: verifiedDuplicates[0].cid,
            courseName: verifiedDuplicates[0].name,
          },
          { status: 409 },
        );
      }
    }

    // Google AI content generation.
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const config = {
      thinkingConfig: { thinkingBudget: -1 },
      imageConfig: { imageSize: '1K' },
    };
    const model = 'gemini-3.5-flash-lite';
    const contents = [
      { role: 'user', parts: [{ text: PROMPT + JSON.stringify(formData) }] },
    ];

    const response = await ai.models.generateContent({ model, contents });
    const rawResp = response?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Safe JSON parsing.
    let JSONResp;
    try {
      const rawJson = rawResp
        .replace(/```json/i, '')
        .replace(/```/g, '')
        .trim();
      JSONResp = JSON.parse(rawJson);
    } catch (err) {
      console.error('AI returned invalid JSON:', rawResp);
      return NextResponse.json(
        { error: 'AI returned invalid JSON', rawResp },
        { status: 500 },
      );
    }

    if (!JSONResp?.course) {
      return NextResponse.json(
        { error: 'AI response missing course data', rawResp },
        { status: 500 },
      );
    }

    // Generate course banner image.
    const bannerPrompt =
      typeof JSONResp.course?.imagePrompt === 'string' &&
      JSONResp.course.imagePrompt.trim()
        ? JSONResp.course.imagePrompt.trim()
        : typeof JSONResp.course?.chapters?.[0]?.imagePrompt === 'string' &&
            JSONResp.course.chapters[0].imagePrompt.trim()
          ? JSONResp.course.chapters[0].imagePrompt.trim()
          : `Create a modern course banner illustration for: ${JSONResp.course?.name ?? 'an online course'}`;

    const bannerImageUrl = await GenerateImage(
      bannerPrompt,
      JSONResp.course?.name || formData.name,
    );

    const domainSource =
      formData.courseDomain ||
      JSONResp.course?.name ||
      formData.name ||
      courseId;
    const courseDomain = toSlug(domainSource) || courseId;

    // Save course to database.
    await db.insert(coursesTable).values({
      ...formData,
      courseJson: JSONResp,
      userEmail,
      cid: courseId,
      courseDomain,
      noOfChapters: JSONResp.course.noOfChapters || 1,
      bannerImageUrl,
    });

    return NextResponse.json({ courseId });
  } catch (error) {
    console.error('Generate course error:', error);
    return NextResponse.json(
      { error: 'Failed to generate course', message: error.message },
      { status: 500 },
    );
  }
}

// Build a prompt-to-image URL, then warm it so viewers get the provider's cached copy.
const GenerateImage = async (imagePrompt, fallbackText = '') => {
  const promptText =
    typeof imagePrompt === 'string' && imagePrompt.trim()
      ? imagePrompt.trim()
      : fallbackText || 'online course';
  // Keep the prompt short enough for proxies.
  const prompt = encodeURIComponent(promptText.slice(0, 900));
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${prompt}?width=1024&height=576&nologo=true&seed=${seed}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (res.ok) return url;
    console.error('Banner image generation failed:', res.status);
  } catch (error) {
    console.error('Banner image generation failed:', error?.message ?? error);
  }
  // Free image generation is rate limited; fall back to a branded placeholder.
  const label = encodeURIComponent(
    (fallbackText || 'Learnify Course').slice(0, 40),
  );
  return `https://placehold.co/1024x576/312e81/ffffff.png?text=${label}`;
};

import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";
import { loadEnv } from "../config/env.js";
import { supabaseAdmin } from "../config/supabaseClient.js";
import { PROMPT_PRESETS } from "../config/promptPresets.js";
import { OpenAiImageService } from "../services/ai/openAiImageService.js";

const env = loadEnv();
const imageService = new OpenAiImageService({ apiKey: env.OPENAI_API_KEY });

export const imagesRouter = Router();

// POST /api/images/originals
// Body (JSON): { imageBase64: string; mimeType?: string; fileName?: string }
// Stores an "original" image in Supabase Storage + image_assets for the
// authenticated user.
imagesRouter.post("/originals", requireAuth(), async (req, res, next) => {
  try {
    const { imageBase64, mimeType, fileName } = req.body || {};

    if (!imageBase64) {
      return res.status(400).json({ error: "imageBase64 is required" });
    }

    const userId = req.user.id;

    const buffer = Buffer.from(imageBase64, "base64");
    const safeMime = mimeType || "image/png";
    const bucket = "originals";

    // Build a reasonably unique, per-user path.
    const timestamp = Date.now();
    const baseName = (fileName || "original").replace(/[^a-zA-Z0-9_.-]/g, "_");
    const extFromMime = safeMime.split("/")[1] || "png";
    const hasExt = baseName.includes(".");
    const finalName = hasExt ? baseName : `${baseName}.${extFromMime}`;
    const objectPath = `${userId}/${timestamp}-${finalName}`;

    const { data: storageResult, error: storageError } =
      await supabaseAdmin.storage
        .from(bucket)
        .upload(objectPath, buffer, { contentType: safeMime });

    if (storageError) {
      throw storageError;
    }

    const path = storageResult?.path || objectPath;

    const { data: inserted, error: dbError } = await supabaseAdmin
      .from("image_assets")
      .insert({
        user_id: userId,
        type: "original",
        bucket,
        path,
        file_name: finalName,
      })
      .select()
      .single();

    if (dbError) {
      throw dbError;
    }

    return res.status(201).json({ asset: inserted });
  } catch (err) {
    return next(err);
  }
});

// GET /api/images/originals
// Returns all "original" images for the authenticated user, newest first.
imagesRouter.get("/originals", requireAuth(), async (req, res, next) => {
  try {
    const userId = req.user.id;

    const { data, error } = await supabaseAdmin
      .from("image_assets")
      .select("*")
      .eq("user_id", userId)
      .eq("type", "original")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return res.json({ items: data || [] });
  } catch (err) {
    return next(err);
  }
});

// POST /api/images/edit
// Body (JSON): {
//   imageBase64: string;
//   prompt: string;        // user-visible custom instructions only
//   presetId?: string;     // server-side style preset (no template text on client)
//   maskBase64?: string;
// }
// Uses the AI provider, stores the generated image as a `generated` asset in
// Supabase Storage + image_assets, and returns both the stored asset metadata
// and a base64 representation for immediate preview.
imagesRouter.post("/edit", requireAuth(), async (req, res, next) => {
  try {
    const { imageBase64, prompt, presetId, maskBase64 } = req.body || {};

    if (!imageBase64) {
      return res.status(400).json({ error: "imageBase64 is required" });
    }

    const userPromptRaw = typeof prompt === "string" ? prompt : "";
    const userPrompt = userPromptRaw.trim();
    const presetKey = typeof presetId === "string" ? presetId : undefined;

    if (!userPrompt && !presetKey) {
      return res
        .status(400)
        .json({ error: "Either prompt or presetId must be provided" });
    }

    let finalPrompt = "";
    if (presetKey) {
      const template = PROMPT_PRESETS[presetKey];
      if (!template) {
        return res.status(400).json({ error: "Invalid presetId" });
      }
      finalPrompt = template;
    }

    if (userPrompt) {
      finalPrompt = finalPrompt
        ? `${finalPrompt}\n\nAdditional instructions from user: ${userPrompt}`
        : userPrompt;
    }

    const userId = req.user.id;
    const inputBuffer = Buffer.from(imageBase64, "base64");
    const maskBuffer = maskBase64
      ? Buffer.from(maskBase64, "base64")
      : undefined;

    const result = await imageService.editImage({
      imageBuffer: inputBuffer,
      prompt: finalPrompt,
      maskBuffer,
    });

    const outputBase64 = result?.imageBase64;
    if (!outputBase64) {
      throw new Error("AI provider did not return imageBase64");
    }

    const outputBuffer = Buffer.from(outputBase64, "base64");
    const bucket = "generated";
    const safeMime = "image/png";
    const timestamp = Date.now();
    const generatedFileName = `generated-${timestamp}.png`;
    const objectPath = `${userId}/${generatedFileName}`;

    const { data: storageResult, error: storageError } =
      await supabaseAdmin.storage
        .from(bucket)
        .upload(objectPath, outputBuffer, { contentType: safeMime });

    if (storageError) {
      throw storageError;
    }

    const path = storageResult?.path || objectPath;

    const { data: inserted, error: dbError } = await supabaseAdmin
      .from("image_assets")
      .insert({
        user_id: userId,
        type: "generated",
        bucket,
        path,
        // Store only the user-visible text so presets remain server-side.
        prompt: userPrompt || null,
        file_name: generatedFileName,
      })
      .select()
      .single();

    if (dbError) {
      throw dbError;
    }

    return res.status(201).json({ asset: inserted, imageBase64: outputBase64 });
  } catch (err) {
    return next(err);
  }
});

// GET /api/images/generated
// Returns all generated images for the authenticated user, newest first.
imagesRouter.get("/generated", requireAuth(), async (req, res, next) => {
  try {
    const userId = req.user.id;

    const { data, error } = await supabaseAdmin
      .from("image_assets")
      .select("*")
      .eq("user_id", userId)
      .eq("type", "generated")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return res.json({ items: data || [] });
  } catch (err) {
    return next(err);
  }
});

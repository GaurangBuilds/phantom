import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1080;
const QUALITY = 80;
const AVIF_QUALITY = 50;
const WEBP_QUALITY = 75;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const bucket = formData.get("bucket") as string || "avatars";
    const path = formData.get("path") as string || `${user.id}/${crypto.randomUUID()}`;
    const options = formData.get("options") ? JSON.parse(formData.get("options") as string) : {};

    if (!file) {
      return new Response(JSON.stringify({ error: "No file provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (!allowedTypes.includes(file.type)) {
      return new Response(JSON.stringify({ error: "Invalid file type" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: "File too large" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Process image
    const imageBitmap = await createImageBitmap(file);
    const { width, height } = imageBitmap;

    // Calculate new dimensions
    let newWidth = width;
    let newHeight = height;

    if (width > MAX_WIDTH || height > MAX_HEIGHT) {
      const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
      newWidth = Math.round(width * ratio);
      newHeight = Math.round(height * ratio);
    }

    // Create canvas for resizing
    const canvas = new OffscreenCanvas(newWidth, newHeight);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(imageBitmap, 0, 0, newWidth, newHeight);

    // Generate multiple formats
    const results: Record<string, string> = {};

    // Original format (WebP for modern browsers)
    const webpBlob = await canvas.convertToBlob({
      type: "image/webp",
      quality: WEBP_QUALITY / 100,
    });
    const webpPath = `${path}.webp`;
    await uploadBlob(bucket, webpPath, webpBlob, "image/webp");
    results.webp = webpPath;

    // AVIF for supported browsers
    try {
      const avifBlob = await canvas.convertToBlob({
        type: "image/avif",
        quality: AVIF_QUALITY / 100,
      });
      const avifPath = `${path}.avif`;
      await uploadBlob(bucket, avifPath, avifBlob, "image/avif");
      results.avif = avifPath;
    } catch {
      // AVIF not supported, skip
    }

    // JPEG fallback
    const jpegBlob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: QUALITY / 100,
    });
    const jpegPath = `${path}.jpg`;
    await uploadBlob(bucket, jpegPath, jpegBlob, "image/jpeg");
    results.jpeg = jpegPath;

    // Generate thumbnail (200x200)
    const thumbSize = 200;
    const thumbCanvas = new OffscreenCanvas(thumbSize, thumbSize);
    const thumbCtx = thumbCanvas.getContext("2d")!;
    const thumbRatio = Math.min(thumbSize / width, thumbSize / height);
    const thumbWidth = Math.round(width * thumbRatio);
    const thumbHeight = Math.round(height * thumbRatio);
    thumbCtx.drawImage(
      imageBitmap,
      0, 0, width, height,
      (thumbSize - thumbWidth) / 2,
      (thumbSize - thumbHeight) / 2,
      thumbWidth,
      thumbHeight
    );
    const thumbBlob = await thumbCanvas.convertToBlob({
      type: "image/webp",
      quality: 60 / 100,
    });
    const thumbPath = `${path}_thumb.webp`;
    await uploadBlob(bucket, thumbPath, thumbBlob, "image/webp");
    results.thumbnail = thumbPath;

    // Get public URLs
    const urls: Record<string, string> = {};
    for (const [format, filePath] of Object.entries(results)) {
      const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
      urls[format] = data.publicUrl;
    }

    return new Response(JSON.stringify({
      success: true,
      urls,
      dimensions: { width: newWidth, height: newHeight },
      originalDimensions: { width, height },
      size: webpBlob.size,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function uploadBlob(bucket: string, path: string, blob: Blob, contentType: string) {
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType,
    upsert: true,
  });
  if (error) throw error;
}
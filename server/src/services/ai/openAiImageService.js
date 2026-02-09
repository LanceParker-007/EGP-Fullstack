import { AiProvider } from "./aiProvider.js";

export class OpenAiImageService extends AiProvider {
  constructor({ apiKey }) {
    super();

    // For real image editing we require a non-empty API key. This class uses
    // the official OpenAI Images edit endpoint under the hood.
    if (!apiKey) {
      throw new Error("OpenAI API key is required for image editing");
    }

    this.apiKey = apiKey;
  }

  // Real image editing against OpenAI Images API.
  // Sends both the user's image (and optional mask) plus the prompt, and
  // returns a `{ imageBase64 }` payload suitable for the rest of the
  // pipeline.
  async editImage({ imageBuffer, prompt, maskBuffer }) {
    if (!imageBuffer || !prompt) {
      throw new Error("imageBuffer and prompt are required");
    }

    // Node 20+ provides global fetch / FormData / Blob.
    const form = new FormData();
    // Use GPT image model; this deployment expects gpt-image-1 for edits.
    form.append("model", "gpt-image-1");
    form.append("prompt", prompt);
    form.append("size", "1024x1024");

    // The image we want to edit. Explicitly mark as PNG so OpenAI sees a
    // supported image mimetype instead of application/octet-stream.
    form.append(
      "image",
      new Blob([imageBuffer], { type: "image/png" }),
      "input.png",
    );

    // Optional mask if provided (also PNG-typed).
    if (maskBuffer) {
      form.append(
        "mask",
        new Blob([maskBuffer], { type: "image/png" }),
        "mask.png",
      );
    }

    const response = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: form,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `OpenAI image edit failed: ${response.status} ${response.statusText} - ${text}`,
      );
    }

    const data = await response.json();
    // Newer OpenAI deployments may not support `response_format` and will
    // return only `url`. We support both shapes:
    //   - { data: [{ b64_json: string }] }
    //   - { data: [{ url: string }] }
    let imageBase64 = data?.data?.[0]?.b64_json;
    if (!imageBase64) {
      const imageUrl = data?.data?.[0]?.url;
      if (!imageUrl) {
        throw new Error(
          "OpenAI did not return image data (no b64_json or url)",
        );
      }
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        const text = await imageResponse.text();
        throw new Error(
          `Failed to download image from OpenAI URL: ${imageResponse.status} ${imageResponse.statusText} - ${text}`,
        );
      }
      const arrayBuffer = await imageResponse.arrayBuffer();
      imageBase64 = Buffer.from(arrayBuffer).toString("base64");
    }

    return { imageBase64 };
  }
}

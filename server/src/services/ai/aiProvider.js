// Simple interface definition for pluggable AI providers.
// Concrete implementations (e.g., OpenAIImageService) should implement
// a function `editImage({ imageBuffer, prompt, maskBuffer? })`.

export class AiProvider {
  // eslint-disable-next-line class-methods-use-this, no-unused-vars
  async editImage({ imageBuffer, prompt, maskBuffer }) {
    throw new Error('editImage() not implemented');
  }
}

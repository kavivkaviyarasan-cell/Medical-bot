import { GoogleGenAI, Type, Chat } from "@google/genai";

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const presentationSchema = {
  type: Type.OBJECT,
  properties: {
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "The title of the slide. Should be concise and relevant."
          },
          content: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "An array of strings, where each string is a key bullet point for the slide. Aim for 3-5 bullet points."
          },
          image_prompt: {
            type: Type.STRING,
            description: "A descriptive, detailed prompt for generating a medically accurate and relevant image for this slide. If no image is suitable, this should be an empty string."
          }
        },
        required: ["title", "content", "image_prompt"]
      }
    }
  },
  required: ["slides"]
};

interface SlideData {
  title: string;
  content: string[];
  image_prompt: string;
  imageUrl?: string;
}

export async function generatePresentation(
  topic: string,
  numSlides: number,
  onProgress: (message: string) => void
): Promise<SlideData[]> {
  onProgress("Generating presentation structure and content...");
  
  const prompt = `Create a medical presentation about "${topic}". The presentation should have approximately ${numSlides} slides.
  
  For each slide, provide a title, 3-5 key bullet points, and a detailed prompt for generating a relevant, medically accurate image.
  The presentation should be structured logically: start with an introduction, cover key aspects of the topic in the body, and end with a conclusion or summary.
  If a slide (like the title slide or a conclusion slide) doesn't need an image, provide an empty string for the image_prompt.
  Ensure the content is accurate, educational, and professional.
  `;

  const contentResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: presentationSchema,
    },
  });

  const presentationJson = JSON.parse(contentResponse.text);
  let slides: SlideData[] = presentationJson.slides;

  if (!slides || slides.length === 0) {
    throw new Error("Failed to generate presentation content.");
  }

  slides = slides.slice(0, numSlides);

  onProgress("Generating images for slides...");

  const imageGenerationPromises = slides.map(async (slide, index) => {
    if (slide.image_prompt && slide.image_prompt.trim() !== "") {
      onProgress(`Generating image for slide ${index + 1}: ${slide.title}`);
      try {
        const imageResponse = await ai.models.generateImages({
          model: 'imagen-4.0-generate-001',
          prompt: `Anatomically correct, detailed medical illustration related to: ${slide.image_prompt}. Clean background, textbook style. Topic: ${topic}`,
          config: {
            numberOfImages: 1,
            outputMimeType: 'image/png',
            aspectRatio: '16:9',
          },
        });

        if (imageResponse.generatedImages && imageResponse.generatedImages.length > 0) {
          const base64ImageBytes = imageResponse.generatedImages[0].image.imageBytes;
          return `data:image/png;base64,${base64ImageBytes}`;
        }
      } catch (error) {
        console.error(`Failed to generate image for slide ${index + 1}:`, error);
        return undefined;
      }
    }
    return undefined;
  });

  const generatedImageUrls = await Promise.all(imageGenerationPromises);

  slides.forEach((slide, index) => {
    slide.imageUrl = generatedImageUrls[index];
  });
  
  onProgress("Presentation generated successfully!");
  return slides;
}

// MODIFIED: Accept a systemInstruction parameter to make it reusable
export function createChatSession(systemInstruction: string): Chat {
  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction, // Use the provided instruction
    },
  });
  return chat;
}

// FIX: Add generateMedicalImage function for the image generator component.
export async function generateMedicalImage(prompt: string): Promise<string> {
  try {
    const imageResponse = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: `Anatomically correct, detailed medical illustration of: ${prompt}. Clean background, textbook style.`,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/png',
        aspectRatio: '1:1',
      },
    });

    if (imageResponse.generatedImages && imageResponse.generatedImages.length > 0) {
      const base64ImageBytes = imageResponse.generatedImages[0].image.imageBytes;
      return `data:image/png;base64,${base64ImageBytes}`;
    } else {
      throw new Error("No image was generated.");
    }
  } catch (error) {
    console.error(`Failed to generate medical image for prompt "${prompt}":`, error);
    throw new Error("Failed to generate image. The model may have refused the request due to safety policies. Please try a different prompt.");
  }
}
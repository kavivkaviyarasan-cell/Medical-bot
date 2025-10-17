export interface Slide {
  title: string;
  content: string[]; // Array of bullet points
  image_prompt: string; // The prompt to generate an image
  imageUrl?: string; // The base64 URL of the generated image
}

// FIX: Add Role enum and Message interface for chatbot components.
export enum Role {
  USER = 'user',
  MODEL = 'model',
}

export interface Message {
  role: Role;
  text: string;
  feedback?: 'good' | 'bad' | null; // For reinforcement learning feedback
  imageUrl?: string; // For user-uploaded images
}
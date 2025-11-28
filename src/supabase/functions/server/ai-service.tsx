// AI Service - Handles multiple AI providers (Hugging Face direct and Groq inference)
import { OpenAI } from "npm:openai";

export interface AIModel {
  id: string;
  name: string;
  provider: 'huggingface' | 'groq';
  capabilities?: string[];
  description?: string;
}

export const AI_MODELS: AIModel[] = [
  // Groq-hosted models via OpenAI API
  {
    id: 'moonshotai/kimi-k2-instruct-0905',
    name: 'Moonshot Kimi K2',
    provider: 'groq',
    description: 'Advanced multilingual model with strong reasoning'
  },
  {
    id: 'openai/gpt-oss-120b',
    name: 'GPT OSS 120B',
    provider: 'groq',
    description: 'Large open-source GPT model'
  },
  {
    id: 'openai/gpt-oss-safeguard-20b',
    name: 'GPT OSS Safeguard 20B',
    provider: 'groq',
    description: 'Safety-focused GPT model'
  },
  {
    id: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B Versatile',
    provider: 'groq',
    description: 'Meta\'s versatile large language model'
  },
  {
    id: 'meta-llama/llama-4-scout-17b-16e-instruct',
    name: 'Llama 4 Scout 17B',
    provider: 'groq',
    capabilities: ['vision'],
    description: 'Vision-capable Llama model'
  },
  {
    id: 'qwen/qwen3-32b',
    name: 'Qwen 3 32B',
    provider: 'groq',
    description: 'Alibaba\'s powerful language model'
  },
  {
    id: 'meta-llama/llama-guard-4-12b',
    name: 'Llama Guard 4 12B',
    provider: 'groq',
    capabilities: ['vision', 'safety'],
    description: 'Safety and moderation model with vision'
  },
  {
    id: 'meta-llama/llama-4-maverick-17b-128e-instruct',
    name: 'Llama 4 Maverick 17B',
    provider: 'groq',
    capabilities: ['vision'],
    description: 'Vision-capable Llama model with extended context'
  },
  // Hugging Face direct
  {
    id: 'mistralai/Mixtral-8x7B-Instruct-v0.1',
    name: 'Mixtral 8x7B',
    provider: 'huggingface',
    description: 'Mistral\'s mixture of experts model'
  },
];

export interface AICallOptions {
  model: string;
  messages: Array<{ role: string; content: string | any }>;
  temperature?: number;
  maxTokens?: number;
}

export async function callAI(options: AICallOptions): Promise<string> {
  const model = AI_MODELS.find(m => m.id === options.model);
  
  if (!model) {
    throw new Error(`Model ${options.model} not found`);
  }

  if (model.provider === 'groq') {
    return await callGroqModel(options);
  } else if (model.provider === 'huggingface') {
    return await callHuggingFaceModel(options);
  }
  
  throw new Error(`Unsupported provider: ${model.provider}`);
}

async function callGroqModel(options: AICallOptions): Promise<string> {
  const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY');
  
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not configured');
  }

  try {
    const client = new OpenAI({
      baseURL: "https://api.groq.com/openai/v1",
      apiKey: GROQ_API_KEY,
    });

    const chatCompletion = await client.chat.completions.create({
      model: options.model,
      messages: options.messages as any,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 1000,
    });

    return chatCompletion.choices[0]?.message?.content || "No response generated";
  } catch (error) {
    console.error('Groq API error:', error);
    throw new Error(`Groq API error: ${error.message || 'Unknown error'}`);
  }
}

async function callHuggingFaceModel(options: AICallOptions): Promise<string> {
  const HF_API_KEY = Deno.env.get('HUGGINGFACE_API_KEY');
  
  if (!HF_API_KEY) {
    throw new Error('HUGGINGFACE_API_KEY is not configured');
  }

  try {
    // Convert messages to prompt format for Hugging Face
    const prompt = options.messages
      .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n\n') + '\n\nAssistant:';

    const response = await fetch(
      `https://api-inference.huggingface.co/models/${options.model}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: options.maxTokens || 800,
            temperature: options.temperature || 0.7,
            top_p: 0.95,
            return_full_text: false,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Hugging Face API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    if (Array.isArray(data) && data[0]?.generated_text) {
      return data[0].generated_text;
    } else if (data.generated_text) {
      return data.generated_text;
    } else {
      throw new Error('Unexpected response format from Hugging Face');
    }
  } catch (error) {
    console.error('Hugging Face API error:', error);
    throw new Error(`Hugging Face API error: ${error.message || 'Unknown error'}`);
  }
}

// Get default model
export function getDefaultModel(): string {
  return 'llama-3.3-70b-versatile';
}

// Get model by ID
export function getModel(modelId: string): AIModel | undefined {
  return AI_MODELS.find(m => m.id === modelId);
}

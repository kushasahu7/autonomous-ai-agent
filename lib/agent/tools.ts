import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import { ToolResult } from '@/lib/types';

const TAVILY_API_KEY = process.env.TAVILY_API_KEY;

export interface Tool {
  name: string;
  description: string;
  execute: (input: any) => Promise<ToolResult>;
}

export const webSearchTool: Tool = {
  name: 'web_search',
  description: 'Search the web for information',
  execute: async (input: { value: string }): Promise<ToolResult> => {
    try {
      if (!TAVILY_API_KEY) {
        throw new Error('Missing Tavily API key. Set TAVILY_API_KEY in your environment.');
      }

      const query = input.value?.trim();
      if (!query) {
        throw new Error('Missing search query');
      }

      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: TAVILY_API_KEY,
          query,
          search_depth: 'advanced',
          max_results: 5,
          include_answer: true,
          include_images: false,
          include_raw_content: false,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Tavily API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();

      return {
        success: true,
        data,
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  },
};

export const calculatorTool: Tool = {
  name: 'calculator',
  description: 'Perform mathematical calculations and data processing',
  execute: async (input: { value: string }): Promise<ToolResult> => {
    try {
      const sanitized = input.value.replace(/[^0-9+\-*/().%\s]/g, '');
      const hasNumber = /\d/.test(sanitized);
      const hasOp = /[+\-*/]/.test(sanitized);
      if (!hasNumber || !hasOp) {
        throw new Error(`Invalid expression after substitution: "${sanitized}"`);
      }
      const result = Function(`"use strict"; return (${sanitized});`)();

      return {
        success: true,
        data: { expression: input.value, result },
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  },
};

export const apiFetchTool: Tool = {
  name: 'api_fetch',
  description: 'Fetch data from APIs or web scraping',
  execute: async (input: { url: string; method?: string; value: string }): Promise<ToolResult> => {
    try {
      const response = await fetch(input.url, {
        method: input.method || 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      return {
        success: true,
        data,
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  },
};

export const otherTool: Tool = {
  name: 'other',
  description: 'Handle conversational or descriptive responses that do not require tools',
  execute: async (input: { value: string }): Promise<ToolResult> => {
    try {
      if (!input.value?.trim()) {
        throw new Error('Missing message to respond to');
      }

      const result = await generateText({
        model: google('gemini-2.5-flash'),
        prompt: `You are a helpful assistant responding directly to the user.
         Reply succinctly and conversationally if the user is asking a question.
         If the user is asking for a summary, just return the summary.
         If the user is asking for a list, just return the list.
         If the user is asking for a table, just return the table.
         If the user is asking for a chart, just return the chart.
         If the user is asking for a image, just return the image.
         If the user is asking for a video, just return the video.
         If the user is asking for a audio, just return the audio.
         If the user is asking for a file, just return the file.
         If the user is asking for a link, just return the link.
         If the user is asking for a url, just return the url.
         If the user is asking for a email, just return the email.
         If the user is asking for a phone number, just return the phone number.
         If the user is asking for a address, just return the address.
         If the user is asking for a zip code, just return the zip code.
         If the user is asking for a date, just return the date.
         If the user is asking for a time, just return the time.
         If the user is asking for a number, just return the number.
         If the user is asking for a currency, just return the currency.
         If the user is asking for a percentage, just return the percentage.
         If the user is asking for a decimal, just return the decimal.
         If the user is asking for a integer, just return the integer.
         If the user is asking for a boolean, just return the boolean.
         \n\nUser message: "${input.value}".
        Reply in simple text, no markdowns`,
      });

      return {
        success: true,
        data: { value: result.text },
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  },
};

export const tools: Record<string, Tool> = {
  web_search: webSearchTool,
  calculator: calculatorTool,
  api_fetch: apiFetchTool,
  other: otherTool,
};

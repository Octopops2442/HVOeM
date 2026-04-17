import { generateText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

const google = createGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY
});
const model = google('gemini-2.5-flash');

export async function replaceData(str: string, data: any) {
    let result = str;
    
    while (/{([^{}]*?\|[^{}]*?)}/.test(result)) {
        result = result.replace(/{([^{}]*?\|[^{}]*?)}/g, (match, options) => {
            const choices = options.split('|');
            return choices[Math.floor(Math.random() * choices.length)];
        });
    }

    result = result.replace(/{{#if (.*?)}}([\s\S]*?){{\/if}}/g, (match, key, content) => {
        return data[key.trim()] ? content : "";
    });

    result = result.replace(/{{(.*?)}}/g, (match, rawKey) => {
        const [key, fallback] = rawKey.split('|').map((s: string) => s.trim());
        const value = data[key];

        return value !== undefined ? value : (fallback !== undefined ? fallback : match);
    });

    result = result.replace(/{{(.*?)}}/g, (match, rawKey) => {
        if (rawKey.startsWith('ai:')) return match; 
        const [key, fallback] = rawKey.split('|').map((s: string) => s.trim());
        const value = data[key];
        return value !== undefined ? value : (fallback !== undefined ? fallback : match);
    });

    const aiRegex = /\[\[ai:([\s\S]*?)\]\]/g;
    const matches = [...result.matchAll(aiRegex)];

    for (const match of matches) {
        const fullTag = match[0];
        const aiPrompt = match[1].trim();

        console.log("This is the AI Prompt: ", aiPrompt)

        try {
            const { text } = await generateText({
                model: model,
                prompt: aiPrompt
            });
            
            result = result.replace(fullTag, () => text.trim());
            console.log("This is the body: ", result);
        } catch (e) {
            console.error("AI failed:", e);
            result = result.replace(fullTag, "");
        }
    }

    return result;
}
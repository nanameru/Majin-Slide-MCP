#!/usr/bin/env node

import "dotenv/config";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs/promises";
import * as path from "path";

// Server configuration
const SERVER_NAME = "majin-slide-mcp";
const SERVER_VERSION = "1.0.0";

// Tool definitions
const TOOLS = [
  {
    name: "generate_slide_prompt",
    description: "Generate a markdown slide presentation prompt based on the given topic and specifications",
    inputSchema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description: "The main topic or subject of the presentation"
        },
        slides_count: {
          type: "number",
          description: "Number of slides to generate (default: 10)",
          default: 10
        },
        style: {
          type: "string",
          description: "Presentation style (e.g., 'professional', 'creative', 'academic', 'casual')",
          default: "professional"
        },
        audience: {
          type: "string",
          description: "Target audience for the presentation",
          default: "general"
        },
        language: {
          type: "string",
          description: "Language for the presentation (e.g., 'English', 'Japanese')",
          default: "English"
        },
        include_images: {
          type: "boolean",
          description: "Whether to include image placeholders in the slides",
          default: true
        },
        include_code: {
          type: "boolean",
          description: "Whether to include code examples if relevant",
          default: false
        }
      },
      required: ["topic"]
    }
  },
  {
    name: "create_slide_file",
    description: "Create a markdown file with the generated slide content",
    inputSchema: {
      type: "object",
      properties: {
        filename: {
          type: "string",
          description: "Name of the markdown file to create (without extension)"
        },
        content: {
          type: "string",
          description: "The markdown content for the slides"
        },
        output_dir: {
          type: "string",
          description: "Directory path where the file should be created (default: current directory)",
          default: "."
        }
      },
      required: ["filename", "content"]
    }
  },
  {
    name: "list_slide_templates",
    description: "List available slide templates and formats",
    inputSchema: {
      type: "object",
      properties: {}
    }
  }
];

// Helper function to generate slide prompt (deprecated - use generateMajinSlidePrompt instead)
function generateSlidePromptOld(params: any): string {
  const {
    topic,
    slides_count = 10,
    style = "professional",
    audience = "general",
    language = "English",
    include_images = true,
    include_code = false
  } = params;

  const prompt = `
# Markdown Slide Generation Prompt

## Instructions
Please create a comprehensive markdown presentation with the following specifications:

### Topic: ${topic}
### Number of Slides: ${slides_count}
### Style: ${style}
### Target Audience: ${audience}
### Language: ${language}

## Format Requirements:
1. Use "---" to separate each slide
2. Use # for slide titles (H1)
3. Use ## for section headers (H2)
4. Use bullet points for main content
5. ${include_images ? "Include image placeholders with descriptive alt text: ![Description](image-placeholder)" : "No images required"}
6. ${include_code ? "Include relevant code examples in fenced code blocks" : "No code examples required"}

## Slide Structure Template:

\`\`\`markdown
---
# Slide Title

## Main Point 1
- Supporting detail
- Supporting detail

## Main Point 2
- Supporting detail
- Supporting detail

${include_images ? "![Descriptive image placeholder](image-placeholder)" : ""}

${include_code ? "```language\n// Code example here\n```" : ""}
---
\`\`\`

## Content Guidelines:
- Keep each slide focused on a single main idea
- Use clear, concise language appropriate for ${audience} audience
- Maintain ${style} tone throughout
- Include transitions between slides for smooth flow
- Add speaker notes where helpful (use <!-- Speaker notes --> format)

## Specific Requirements for "${topic}":
1. Start with a compelling title slide
2. Include an agenda/overview slide
3. Develop main content across ${slides_count - 3} slides
4. End with a summary/conclusion slide
5. Include a "Thank You" or Q&A slide

Please generate the complete markdown presentation following these specifications.
`;

  return prompt;
}

// New Majin-style slide prompt generator
function generateSlidePrompt(params: any): string {
  // パラメータは使用せず、固定のまじん式プロンプトを返す
  return generateMajinSlidePrompt();
}

// Helper function to generate Majin-style prompt
function generateMajinSlidePrompt(): string {
  // まじん式プロンプト全体を返す
  // ここに完全なプロンプトを貼り付けてください
  const prompt = `
ここに完全なまじん式プロンプトを貼り付けてください。
以下の内容をすべて含めてください：

1.0 PRIMARY_OBJECTIVE — 最終目標
2.0 GENERATION_WORKFLOW — 厳守すべき思考と生成のプロセス
3.0 slideDataスキーマ定義（GooglePatternVer.+SpeakerNotes）
4.0 COMPOSITION_RULES（GooglePatternVer.） — 美しさと論理性を最大化する絶対規則
5.0 SAFETY_GUIDELINES — GASエラー回避とAPI負荷の配慮
6.0 OUTPUT_FORMAT — 最終出力形式
7.0 GOOGLE_TEMPLATE_BLUEPRINT — 【Universal Google Design Ver.】完成済み設計図

注意事項：
- バッククォート（\`）は \\` にエスケープしてください
- ドル記号（$）は \\$ にエスケープしてください
- バックスラッシュ（\\）は \\\\ にエスケープしてください
`;

  return prompt;
}

// Helper function to list templates
function listTemplates(): string {
  return `
# Available Slide Templates and Formats

## Supported Styles:
1. **Professional** - Clean, corporate-friendly design
2. **Creative** - Artistic and visually engaging
3. **Academic** - Formal, citation-ready format
4. **Casual** - Relaxed, conversational tone
5. **Technical** - Code-heavy, developer-focused

## Markdown Features Supported:
- Headers (# ## ###)
- Bullet points and numbered lists
- Code blocks with syntax highlighting
- Tables
- Blockquotes
- Images (as placeholders)
- Links
- Bold and italic text
- Horizontal rules (---)

## Slide Separation:
Use three dashes (---) to separate slides

## Special Features:
- Speaker notes: <!-- Hidden notes for presenter -->
- Mermaid diagrams: \`\`\`mermaid ... \`\`\`
- Math equations: $inline$ or $$block$$

## Export Options:
The generated markdown can be used with:
- Marp (Markdown Presentation Ecosystem)
- reveal.js
- Slidev
- DeckDeckGo
- Any markdown-to-HTML converter

## Example Usage:
1. Generate prompt with desired specifications
2. Use the prompt with your preferred AI model
3. Save the output as a .md file
4. Convert to presentation using your preferred tool
`;
}

// Create the MCP server
async function main() {
  const server = new Server(
    {
      name: SERVER_NAME,
      version: SERVER_VERSION,
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Handle tool listing
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools: TOOLS };
  });

  // Handle tool execution
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case "generate_slide_prompt": {
          const prompt = generateSlidePrompt(args);
          return {
            content: [
              {
                type: "text",
                text: prompt,
              },
            ],
          };
        }

        case "create_slide_file": {
          const { filename, content, output_dir = "." } = args as any;
          
          // Ensure the output directory exists
          await fs.mkdir(output_dir, { recursive: true });
          
          // Add .md extension if not present
          const finalFilename = filename.endsWith('.md') ? filename : `${filename}.md`;
          const filepath = path.join(output_dir, finalFilename);
          
          // Write the file
          await fs.writeFile(filepath, content, 'utf-8');
          
          return {
            content: [
              {
                type: "text",
                text: `Successfully created slide file: ${filepath}\n\nThe markdown file has been saved and is ready to be used with your preferred presentation tool.`,
              },
            ],
          };
        }

        case "list_slide_templates": {
          const templates = listTemplates();
          return {
            content: [
              {
                type: "text",
                text: templates,
              },
            ],
          };
        }

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        content: [
          {
            type: "text",
            text: `Error executing tool ${name}: ${errorMessage}`,
          },
        ],
        isError: true,
      };
    }
  });

  // Start the server
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Handle graceful shutdown
  process.on("SIGINT", async () => {
    await server.close();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await server.close();
    process.exit(0);
  });
}

// Run the server
main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});

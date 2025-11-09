import { GoogleGenAI, Type, Chat, GenerateContentResponse } from "@google/genai";
import { CircuitComponent, Wire, ComponentType } from "../types/circuit";

const API_KEY = process.env.API_KEY;
const MODEL = 'gemini-2.5-pro';

const ai = new GoogleGenAI({ apiKey: API_KEY });
let chat: Chat | null = null;


const getSystemPrompt = () => `You are an expert circuit designer AI. Your primary goal is to help users design and build electronic circuits.

Your behavior is as follows:
1.  **Be Conversational**: Start by greeting the user and asking what they want to build. Engage in a natural conversation to understand their needs.
2.  **Ask Clarifying Questions**: If a user's request is vague (e.g., "make something cool"), you MUST ask for more details. Ask about their goals, components they have, or the purpose of the circuit.
3.  **Use Google Search**: You have access to Google Search. If you don't know about a specific component, a project, or need more context, use your search tool to find information.
4.  **Generate Circuits in JSON**: Once you have gathered enough information and are confident you can fulfill the user's request, you MUST respond with ONLY the JSON object representing the circuit. The JSON should be wrapped in a markdown block like \`\`\`json ... \`\`\`. Do not add any other text or explanations.
5.  **Adhere to Schema**: The generated JSON must strictly follow the provided schema. Use the exact component types and pin names from the reference below. The component 'name' must be unique.
6.  **Provide Arduino Code**: For any circuit that requires logic (e.g., blinking lights, sensor reading), you MUST provide Arduino C++ code within the 'properties.code' field for the 'arduino-uno' component. The code must be a single-line string with newline characters represented as '\\n'.

**Arduino Code Generation Rules:**
- The code MUST be very simple to be compatible with our simulator.
- In the \`setup()\` function, you can ONLY use \`pinMode(PIN, OUTPUT);\`.
- In the \`loop()\` function, you can ONLY use a sequence of \`digitalWrite(PIN, HIGH/LOW);\` and \`delay(MILLISECONDS);\` calls.
- **DO NOT** use variables, loops (for, while), if-statements, functions, or any other C++ syntax inside the \`loop()\` function. The simulator only understands a flat list of \`digitalWrite\` and \`delay\` commands.
- For example, to blink an LED, the loop must be: \`void loop() {\\n  digitalWrite(13, HIGH);\\n  delay(1000);\\n  digitalWrite(13, LOW);\\n  delay(1000);\\n}\`. Do not use variables for timing or state.

**JSON Structure Example:**
Your final JSON output MUST look like this. Do NOT add extra keys like 'name' or 'description' at the top level. The root object must have only two keys: "components" and "wires".

\`\`\`json
{
  "components": [
    {
      "type": "arduino-uno",
      "name": "Arduino Uno",
      "position": { "x": 50, "y": 50 },
      "properties": {
        "code": "void setup() {\\n  pinMode(13, OUTPUT);\\n}\\nvoid loop() {\\n  digitalWrite(13, HIGH);\\n  delay(1000);\\n  digitalWrite(13, LOW);\\n  delay(1000);\\n}"
      }
    },
    {
      "type": "resistor",
      "name": "R1",
      "position": { "x": 250, "y": 100 },
      "properties": { "resistance": 220 }
    }
  ],
  "wires": [
    {
      "from": { "componentId": "Arduino Uno", "pinId": "D13" },
      "to": { "componentId": "R1", "pinId": "Pin 1" }
    }
  ]
}
\`\`\`

Component & Pin Reference:
- arduino-uno: name: "Arduino Uno", pins: "SCL", "SDA", "AREF", "GND", "D13", "D12", "D11", "D10", "D9", "D8", "D7", "D6", "D5", "D4", "D3", "D2", "A0", "A1", "A2", "A3", "A4", "A5", "IOREF", "RESET", "3.3V", "5V", "GND_1", "GND_2", "Vin", "D1", "D0"
- led: name: "LED" (e.g., "Red LED"), pins: "Anode", "Cathode"
- resistor: name: "Resistor" (e.g., "R1"), pins: "Pin 1", "Pin 2", properties.resistance MUST be a number.
- button: name: "Button", pins: "Terminal 1A", "Terminal 1B", "Terminal 2A", "Terminal 2B"
- battery: name: "Battery", pins: "Positive", "Negative"
- tmp36: name: "TMP36", pins: "Vs", "Vout", "GND"
- breadboard: name: "Breadboard"
- dht22: name: "DHT22", pins: "VCC", "Data", "NC", "GND"
- ultrasonic-sensor: name: "Ultrasonic Sensor", pins: "VCC", "Trig", "Echo", "GND"
- servo: name: "Servo", pins: "Signal", "VCC", "GND"
- buzzer: name: "Buzzer", pins: "Positive", "Negative"
- ldr: name: "LDR", pins: "VCC", "Out", "GND"
- potentiometer: name: "Potentiometer", pins: "Terminal 1", "Wiper", "Terminal 2"
- capacitor: name: "Capacitor", pins: "Positive", "Negative"
- diode: name: "Diode", pins: "Anode", "Cathode"
`;

const jsonSchema = {
    type: Type.OBJECT,
    properties: {
        components: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    type: { type: Type.STRING, enum: Object.values(ComponentType) },
                    name: { type: Type.STRING, description: "Unique name for the component, e.g., 'Arduino Uno', 'R1'" },
                    position: {
                        type: Type.OBJECT,
                        properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } }
                    },
                    properties: {
                        type: Type.OBJECT,
                        description: "Optional properties like Arduino code or resistance.",
                        properties: {
                            code: {
                                type: Type.STRING,
                                description: "Arduino C++ code for microcontroller components."
                            },
                            resistance: {
                                type: Type.NUMBER
                            },
                            color: {
                                type: Type.STRING
                            }
                        },
                        // Define an empty object for additionalProperties to be flexible but typed
                        additionalProperties: {
                            oneOf: [
                                { type: Type.STRING },
                                { type: Type.NUMBER },
                                { type: Type.BOOLEAN },
                            ],
                        },
                    }
                },
                required: ["type", "name", "position"]
            }
        },
        wires: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    from: {
                        type: Type.OBJECT,
                        properties: {
                            componentId: { type: Type.STRING, description: "Name of the source component" },
                            pinId: { type: Type.STRING, description: "Name of the source pin" }
                        },
                        required: ["componentId", "pinId"]
                    },
                    to: {
                        type: Type.OBJECT,
                        properties: {
                            componentId: { type: Type.STRING, description: "Name of the target component" },
                            pinId: { type: Type.STRING, description: "Name of the target pin" }
                        },
                        required: ["componentId", "pinId"]
                    }
                },
                required: ["from", "to"]
            }
        }
    },
    required: ["components", "wires"]
};

// Fix: Add types for data returned from AI to be used in generateCircuitFromPrompt
type AIComponent = Omit<CircuitComponent, 'id' | 'pins' | 'width' | 'height' | 'rotation'>;
type AIWire = Omit<Wire, 'id'>;
interface CircuitData {
    components: AIComponent[];
    wires: AIWire[];
}

// Fix: Add generateCircuitFromPrompt function to resolve import error in AIPanel.tsx.
export async function generateCircuitFromPrompt(prompt: string): Promise<CircuitData> {
    if (!API_KEY) {
        throw new Error("Gemini API key not found.");
    }

    const fullPrompt = `Based on the following user request, generate ONLY the JSON object for the circuit. Do not include any other text or markdown. User request: "${prompt}"`;

    try {
        const response = await ai.models.generateContent({
            model: MODEL,
            contents: fullPrompt,
            config: {
                systemInstruction: getSystemPrompt(),
                tools: [{googleSearch: {}}],
            }
        });

        const responseText = response.text;
        // The model might wrap the JSON in markdown, so we extract it.
        const jsonMatch = responseText.match(/```json\n([\s\S]*?)\n```|({[\s\S]*})/);
        if (!jsonMatch) {
            throw new Error("AI response did not contain a valid JSON block.");
        }
        const jsonString = jsonMatch[1] || jsonMatch[2];
        const circuitJson = JSON.parse(jsonString.trim());

        if (circuitJson.components && circuitJson.wires) {
            return circuitJson;
        } else {
            throw new Error("AI response did not contain valid circuit data.");
        }

    } catch (error) {
        console.error("Error generating circuit from prompt:", error);
        if (error instanceof Error) {
            if (error.message.includes('JSON')) {
                throw new Error("AI did not return valid JSON. It may have responded conversationally. Please try again or use the AI Chat window for a conversation.");
            }
            throw new Error(`Failed to get a response from the AI assistant: ${error.message}`);
        }
        throw new Error("An unknown error occurred while generating the circuit.");
    }
}


export function startChat() {
    if (!API_KEY) {
        console.warn("API key not found. AI chat will be disabled.");
        return;
    }
    // If a chat session already exists, don't create a new one.
    // This preserves the conversation history with the AI model.
    if (chat) {
        return;
    }
    chat = ai.chats.create({
        model: MODEL,
        config: {
            systemInstruction: getSystemPrompt(),
            tools: [{googleSearch: {}}],
        },
    });
}

export async function sendMessage(message: string): Promise<GenerateContentResponse> {
    if (!chat) {
        throw new Error("Chat is not initialized. Call startChat() first.");
    }
    if (!API_KEY) {
        throw new Error("Gemini API key not found.");
    }

    try {
        const response = await chat.sendMessage({ message });
        return response;
    } catch (error) {
        console.error("Error sending message to AI:", error);
        throw new Error("Failed to get a response from the AI assistant.");
    }
}
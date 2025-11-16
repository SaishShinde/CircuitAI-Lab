# CircuitAI Lab ⚡️

**Design, prototype, and simulate complex electronic circuits with the power of generative AI. From concept to simulation in seconds.**

CircuitAI Lab is an interactive, web-based circuit simulation environment inspired by Tinkercad Circuits. It leverages the Google Gemini API to allow users to generate entire circuit layouts and Arduino code from simple text prompts, providing a seamless bridge between idea and execution.

---

## 🎥 Demo Video

Watch a quick walkthrough of CircuitAI Lab's features in action:

[<img src="https://img.youtube.com/vi/tflto06ROac/maxresdefault.jpg" width="100%">](https://www.youtube.com/watch?v=tflto06ROac "CircuitAI Lab Demo")

---

## ✨ Key Features

*   **🤖 AI-Powered Circuit Generation**: Describe a circuit in plain English (e.g., "a blinking LED on pin 13" or "a traffic light system"), and watch the AI build it for you.
*   **🔌 Interactive Canvas**: A drag-and-drop interface for adding, moving, and wiring components.
*   **⚡ Real-Time Simulation**: Click "Simulate" to see your circuit in action with visual feedback, like glowing LEDs and running Arduino code.
*   **📚 Component Library**: A rich library of common electronic components, including Arduino Uno, LEDs, resistors, sensors, and more.
*   **📝 Integrated Code Editor**: Edit the Arduino code for your microcontroller components directly in the app, with changes reflected instantly in the simulation.
*   **💬 Conversational AI Assistant**: Chat with an AI expert to refine your ideas, ask for modifications, or learn about electronics.

---

## 🚀 How It Works

This application combines a modern frontend stack with the powerful capabilities of the Google Gemini API.

*   **Frontend**: Built with **React** and **TypeScript**. The interactive canvas is powered by **Konva.js**, and global state is managed efficiently with **Zustand**.
*   **AI Integration**: The **Google Gemini API** (`gemini-2.5-pro`) is used for both generating structured JSON circuit data from prompts and for powering the conversational chat assistant. A detailed system prompt guides the model to produce valid circuit schemas and simplified Arduino code.
*   **Simulation Engine**: A custom simulation engine, written in TypeScript, interprets the circuit diagram. It propagates voltages across wires and components and executes a parsed, simplified version of the Arduino code to simulate the behavior of microcontrollers.

---

## 🕹️ Usage Guide

1.  **Start Designing**: From the landing page, click "Get Started" to launch the workspace.
2.  **Talk to the AI**: The AI Assistant window will open. Describe the circuit you want to build.
    *   **Simple**: "Make a circuit to light up an LED with a 9V battery and a resistor."
    *   **Complex**: "Create a traffic light system using an Arduino and three LEDs."
3.  **Generate & Load**: The AI will generate the circuit. If you already have components on your canvas, you can choose to **Add** the new components or **Replace** your existing work.
4.  **Interact with the Canvas**:
    *   Drag components from the library on the left.
    *   Click and drag components on the canvas to move them.
    *   Click on a component's pin to start a wire, and click on another pin to complete the connection.
5.  **Inspect & Modify**:
    *   Select a component to view and edit its properties (like resistance) in the right-hand panel.
    *   If you select an Arduino, switch to the "Code" tab to view and modify its firmware.
6.  **Simulate**:
    *   Click the **Simulate** button in the top toolbar to start the simulation.
    *   Watch your circuit come to life!
    *   Adjust the simulation speed with the slider.
    *   Click **Stop** to return to edit mode.

---

## 📁 Project Structure

The codebase is organized into the following main directories:

```
/
├── components/      # All React components (Canvas, Panels, Library, etc.)
├── services/        # Core logic (aiService, simulationEngine, code parsers)
├── store/           # Zustand stores for circuit and simulation state
├── types/           # TypeScript type definitions for circuit elements
├── App.tsx          # Main application component and layout
└── index.tsx        # Application entry point
```

---

## ⚖️ License

This project is licensed under the MIT License.

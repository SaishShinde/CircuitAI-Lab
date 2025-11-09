import { ParsedCode, ParsedInstruction } from './arduinoCodeParser';

export class ArduinoCodeExecutor {
    private loopInstructions: ParsedInstruction[];
    private pinStates = new Map<number, boolean>(); // pinNumber -> state (true=HIGH)
    private instructionPointer = 0;
    private delayTimer = 0; // in milliseconds

    constructor(parsedCode: ParsedCode) {
        this.loopInstructions = parsedCode.loop;
        // Note: pinModes are not used by this simple executor but would be in a more complex one
        // that handles inputs. We just initialize all potential output pins to LOW.
    }

    public executeStep(dt: number): Map<number, boolean> {
        // dt is in seconds, convert to milliseconds for timer
        this.delayTimer -= dt * 1000;

        // If we are in a delay, do nothing but wait.
        if (this.delayTimer > 0) {
            return this.pinStates;
        }
        
        // Reset timer from any leftover time
        this.delayTimer = 0;
        
        // If there are no instructions, there's nothing to do.
        if (this.loopInstructions.length === 0) {
            return this.pinStates;
        }

        // Process the current instruction
        const instruction = this.loopInstructions[this.instructionPointer];

        if (instruction.type === 'digitalWrite') {
            if (instruction.pin !== undefined && instruction.value !== undefined) {
                this.pinStates.set(instruction.pin, instruction.value === 'HIGH');
            }
        } else if (instruction.type === 'delay') {
            if (instruction.duration !== undefined) {
                this.delayTimer = instruction.duration;
            }
        }

        // Advance to the next instruction, wrapping around at the end of the loop
        this.instructionPointer = (this.instructionPointer + 1) % this.loopInstructions.length;

        return new Map(this.pinStates);
    }
}
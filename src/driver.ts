import { createListenable, Emitter } from "./emitters.js";

const default_interval_fps = 60;
const backup_fps = 0.33;

export const createIntervalDriver = (targetFps: number = default_interval_fps) => {
    const timeProvider = performance ?? Date;
    const {emit, listen} = createListenable<number>(
        () => {
            let lastTime = timeProvider.now();
            const intervalId = setInterval(() => {
                const now = timeProvider.now();
                emit(now - lastTime);
                lastTime = now;
            }, 1000 / targetFps);
            return () => clearInterval(intervalId);
        },
    );
    return new Emitter(listen);
};

const useAnimationFrames = () => {
    const {emit, listen} = createListenable<number>(
        () => {
            let rafId: ReturnType<typeof requestAnimationFrame> | null = null;
            let intervalId: ReturnType<typeof setInterval> | null = null;
            let lastTime: number | null = null;
            
            const frame = (now: number) => {
                rafId = requestAnimationFrame(frame);
                const elapsed = now - (lastTime ?? now);
                lastTime = now;
                emit(elapsed);
            };

            rafId = requestAnimationFrame(frame);

			// backup driver for when RAF is suspended by browser
            intervalId = setInterval(() => {
				const now = performance.now();
                const elapsed = now - (lastTime ?? now);
				if (elapsed < 1000 / backup_fps) return;
                lastTime = now;
                emit(elapsed);
            }, 1000 / backup_fps);
            
            return () => {
                if (rafId !== null) cancelAnimationFrame(rafId);
                if (intervalId !== null) clearInterval(intervalId);
            };
        }
    );
    return new Emitter(listen);
};

export const masterDriver = "requestAnimationFrame" in globalThis
	? useAnimationFrames()
	: createIntervalDriver();

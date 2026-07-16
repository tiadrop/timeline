import { createListenable, Emitter } from "./emitters.js";

const default_interval_fps = 60;
const backup_fps = 0.5; // Very low FPS for background updates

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
            
            const update = (currentTime: number) => {
                const elapsed = currentTime - (lastTime ?? currentTime);
                lastTime = currentTime;
                emit(elapsed);
            };
            
            const frame = (time: number) => {
                rafId = requestAnimationFrame(frame);
                update(time);
            };

            rafId = requestAnimationFrame(frame);

			// keep time flowing while off-screen
            intervalId = setInterval(() => {
                update((performance ?? Date).now());
            }, 1000 / backup_fps);
            
            return () => {
                if (rafId) cancelAnimationFrame(rafId);
                if (intervalId) clearInterval(intervalId);
            };
        }
    );
    return new Emitter(listen);
};

export const masterDriver = "requestAnimationFrame" in globalThis
	? useAnimationFrames()
	: createIntervalDriver();

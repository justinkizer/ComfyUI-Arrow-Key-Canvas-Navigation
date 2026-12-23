import { app } from '../../../scripts/app.js';

const CANVAS_BLOCKING_UI_WINDOW_CLASSES = '.comfy-modal, .p-dialog, .pysssss-lightbox';

app.registerExtension({
    name: 'codecringebinge.arrow.key.canvas.navigation',
    async setup() {
        const panSpeedSettingName = 'codecringebinge.Arrow Key Canvas Navigation';
        const defaultPanSpeed = 12;

        app.ui.settings.addSetting({
            id: panSpeedSettingName,
            name: 'Pan Speed (px/frame)',
            type: 'number',
            defaultValue: defaultPanSpeed,
        });

        const keys = new Set();
        let vel = 0;
        const maxVel = 30;
        const accel = 2;

        const isCanvasBlocked = () => {
            const uiWindows = Array.from(document.querySelectorAll(CANVAS_BLOCKING_UI_WINDOW_CLASSES));
            return !!uiWindows.filter((uiw) =>
                window.getComputedStyle(uiw).getPropertyValue('display') !== 'none'
            ).length;
        };

        const isInputFocused = (event) => {
            return ['INPUT', 'TEXTAREA'].includes(event.composedPath()[0]?.tagName);
        };

        window.addEventListener('keydown', (event) => {
            if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(event.code)) {
                if (event.altKey || event.metaKey || isInputFocused(event) || isCanvasBlocked()) return;
                keys.add(event.code);
                event.preventDefault();
            }
        }, true);

        window.addEventListener('keyup', (event) => {
            if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(event.code)) {
                keys.delete(event.code);
            }
        }, true);

        // Clear keys on blur so you don't get stuck panning after alt-tab
        window.addEventListener('blur', () => keys.clear());

        function pan() {
            const held = keys.size > 0;
            if (held) {
                vel = Math.min(vel + accel, maxVel);
            } else {
                vel = 0;
            }

            if (vel > 0 && !isCanvasBlocked()) {
                const offset = app.canvas.ds.offset;
                let dx = 0, dy = 0;

                if (keys.has('KeyA')) dx += vel;
                if (keys.has('KeyD')) dx -= vel;
                if (keys.has('KeyW')) dy += vel;
                if (keys.has('KeyS')) dy -= vel;

                // Left/right guard: don't pan if an image carousel node is selected
                if (dx !== 0) {
                    const { current_node } = app.canvas;
                    const isSelected = current_node && current_node.is_selected;
                    const hasImgs = current_node && (current_node.imgs || []).length > 1;
                    const hasImgWidgets = current_node && (current_node.widgets || []).filter((w) => w.name === 'image').length > 1;
                    const hasImageCarousel = current_node && (hasImgs || hasImgWidgets);
                    if (hasImageCarousel && isSelected) {
                        dx = 0;
                    }
                }

                if (dx || dy) {
                    offset[0] += dx;
                    offset[1] += dy;
                }
            }

            requestAnimationFrame(pan);
        }
        requestAnimationFrame(pan);
    },
});   
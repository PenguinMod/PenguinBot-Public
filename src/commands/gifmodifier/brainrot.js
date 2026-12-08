const fs = require('fs/promises');
const path = require('path');

const Canvas = require('skia-canvas');
const GIFEncoder = require("gif-encoder-2");

const { resizeBox } = require("../../util/resize-png.js");

const GifSingleCommand = require('../../classes/gif-single.js');

// frameSet should align with subwaysurfer_sheet.png
const frameSet = [
    { x: 0, y: 0, },
    { x: 1, y: 0, },
    { x: 2, y: 0, },
    { x: 3, y: 0, },
    { x: 4, y: 0, },
    { x: 5, y: 0, },
    { x: 6, y: 0, },
    { x: 7, y: 0, },
    { x: 8, y: 0, },
    { x: 9, y: 0, },
    { x: 0, y: 1, },
    { x: 1, y: 1, },
    { x: 2, y: 1, },
    { x: 3, y: 1, },
    { x: 4, y: 1, },
    { x: 5, y: 1, },
    { x: 6, y: 1, },
    { x: 7, y: 1, },
    { x: 8, y: 1, },
    { x: 9, y: 1, },
    { x: 0, y: 2, },
    { x: 1, y: 2, },
    { x: 2, y: 2, },
    { x: 3, y: 2, },
    { x: 4, y: 2, },
    { x: 5, y: 2, },
    { x: 6, y: 2, },
    { x: 7, y: 2, },
    { x: 8, y: 2, },
    { x: 9, y: 2, },
    { x: 0, y: 3, },
    { x: 1, y: 3, },
    { x: 2, y: 3, },
    { x: 3, y: 3, },
    { x: 4, y: 3, },
    { x: 5, y: 3, },
    { x: 6, y: 3, },
    { x: 7, y: 3, },
    { x: 8, y: 3, },
    { x: 9, y: 3, },
    { x: 0, y: 4, },
    { x: 1, y: 4, },
    { x: 2, y: 4, },
    { x: 3, y: 4, },
    { x: 4, y: 4, },
];

class Command extends GifSingleCommand {
    constructor() {
        super();
        this.name = "brainrot";
        this.description = "Adds a subway surfers gif to the side of an image, or yourself.";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.commandScript = path.join(__dirname, "./brainrot.js");
    }

    async execute() {
        const { input } = await this.loadImage();
        const resizedBox = resizeBox(input, 256 * 256);
        const frameSheetImage = await Canvas.loadImage('./assets/subwaysurfer_sheet.png');

        // NOTE: We want to add a 128x128 slice of the surfers clip to the right
        const fullWidth = resizedBox.width + 128;
        const canvas = new Canvas.Canvas(fullWidth, resizedBox.height);
        const ctx = canvas.getContext("2d");

        const encoder = new GIFEncoder(canvas.width, canvas.height);
        encoder.start();
        encoder.setRepeat(0); // 0 means "to repeat"
        encoder.setDelay(Math.round(1000 / 12)); // 12 FPS?

        ctx.drawImage(input, 0, 0, resizedBox.width, resizedBox.height);
        for (const frame of frameSet) {
            const xMult = 64; // width of each frame
            const yMult = 128; // height of each frame
            ctx.drawImage(frameSheetImage, frame.x * xMult, frame.y * yMult, xMult, yMult, resizedBox.width, 0, 128, resizedBox.height);
            encoder.addFrame(ctx);
        }
        
        return await this.render(encoder);
    }
}

module.exports = Command;
const fs = require('fs/promises');
const path = require('path');

const Canvas = require('skia-canvas');
const GIFEncoder = require("gif-encoder-2");

const { resizeBox } = require("../../util/resize-png.js");

const GifSingleCommand = require('../../classes/gif-single.js');

// frameSet should align with tomato-sheet.png
const frameSet = [
    { x: 0, y: 0, },
    { x: 1, y: 0, },
    { x: 2, y: 0, },
    { x: 3, y: 0, },
    { x: 4, y: 0, },
    { x: 5, y: 0, },
    { x: 6, y: 0, },
    { x: 7, y: 0, },
    { x: 0, y: 1, },
    { x: 1, y: 1, },
    { x: 2, y: 1, },
    { x: 3, y: 1, },
    { x: 4, y: 1, },
    { x: 5, y: 1, },
    { x: 6, y: 1, },
    { x: 7, y: 1, },
    { x: 0, y: 2, },
    { x: 1, y: 2, },
    { x: 2, y: 2, },
    { x: 3, y: 2, },
    { x: 4, y: 2, },
    { x: 5, y: 2, },
    { x: 6, y: 2, },
    { x: 7, y: 2, },
    { x: 0, y: 3, },
    { x: 1, y: 3, },
    { x: 2, y: 3, },
    { x: 3, y: 3, },
    { x: 4, y: 3, },
    { x: 5, y: 3, },
    { x: 6, y: 3, },
    { x: 7, y: 3, },
    { x: 0, y: 4, },
    { x: 1, y: 4, },
    { x: 2, y: 4, },
    { x: 3, y: 4, },
    { x: 4, y: 4, },
    { x: 5, y: 4, },
    { x: 6, y: 4, },
    { x: 7, y: 4, },
    { x: 0, y: 5, },
    { x: 1, y: 5, },
    { x: 2, y: 5, },
    { x: 3, y: 5, },
    { x: 4, y: 5, },
    { x: 5, y: 5, },
    { x: 6, y: 5, },
    { x: 7, y: 5, },
    { x: 0, y: 6, },
    { x: 1, y: 6, },
    { x: 2, y: 6, },
    { x: 3, y: 6, },
    { x: 4, y: 6, },
    { x: 5, y: 6, },
    { x: 6, y: 6, },
    { x: 7, y: 6, },
    { x: 0, y: 7, },
    { x: 1, y: 7, },
    { x: 2, y: 7, },
    { x: 3, y: 7, },
    { x: 4, y: 7, },
    { x: 5, y: 7, },
    { x: 6, y: 7, },
    { x: 7, y: 7, },
    { x: 0, y: 8, },
    { x: 1, y: 8, },
    { x: 2, y: 8, },
    { x: 3, y: 8, },
    { x: 4, y: 8, },
    { x: 5, y: 8, },
    { x: 6, y: 8, },
    { x: 7, y: 8, },
];

class Command extends GifSingleCommand {
    constructor() {
        super();
        this.name = "tomato";
        this.description = "Throws tomatos at an image you provide.";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.alias = ["tomatoes", "tomatos"];

        this.commandScript = path.join(__dirname, "./tomato.js");
    }

    async execute() {
        const { input } = await this.loadImage();
        const resizedBox = resizeBox(input, 320 * 320);
        const frameSheetImage = await Canvas.loadImage('./assets/tomato-sheet.png');

        const canvas = new Canvas.Canvas(resizedBox.width, resizedBox.height);
        const ctx = canvas.getContext("2d");

        const encoder = new GIFEncoder(canvas.width, canvas.height);
        encoder.start();
        encoder.setRepeat(0); // 0 means "to repeat"
        encoder.setDelay(Math.round(1000 / 20)); // 20 FPS?

        for (const frame of frameSet) {
            const xMult = 240; // width of each frame
            const yMult = 180; // height of each frame
            ctx.clearRect(0, 0, resizedBox.width, resizedBox.height);
            ctx.drawImage(input, 0, 0, resizedBox.width, resizedBox.height);
            ctx.drawImage(frameSheetImage, frame.x * xMult, frame.y * yMult, xMult, yMult, 0, 0, resizedBox.width, resizedBox.height);
            encoder.addFrame(ctx);
        }
        
        return await this.render(encoder);
    }
}

module.exports = Command;
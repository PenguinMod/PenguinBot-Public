const path = require("path");

const sharp = require("sharp");
const Canvas = require("skia-canvas");
const GIFEncoder = require("gif-encoder-2");

const { resizeBox } = require("../../util/resize-png.js");

// DISCLOSURE: 11/9/2026, ported with ai from GifModifierCommand to GifSingleCommand
const GifSingleCommand = require('../../classes/gif-single.js');

// DISCLOSURE: ai like do you Really expect me to make kernel matrices myself man im not that smart
const motionBlur = (intensity) => {
    // 1. Force the matrix to use an odd size for proper alignment
    let size = Math.max(2, Math.round(intensity));
    if (size % 2 === 0) size += 1;

    // 2. Initialize a complete 2D flat array initialized to zero
    const totalElements = size * size;
    const flatMatrix = new Array(totalElements).fill(0);

    // 3. Populate only the middle vertical column with 1s
    const middleColumnIndex = Math.floor(size / 2);

    for (let r = 0; r < size; r++) {
        // Calculate the flat array index for the center of each row
        const targetIndex = (r * size) + middleColumnIndex;
        flatMatrix[targetIndex] = 1;
    }

    // 4. Return the valid square structure to the engine
    return {
        width: size,
        height: size,
        kernel: flatMatrix,
        scale: size, // Divides by the active elements to normalize colors
        offset: 0
    };
};

class Command extends GifSingleCommand {
    constructor() {
        super();
        this.name = "tuff";
        this.description = "Creates a dramatic grayscale \"drop\" effect on the image.";
        this.attributes = {
            permission: 0,
            lockedToCommands: true,
        };

        this.commandScript = path.join(__dirname, "./tuff.js");
        this.supportsGif = true;
    }

    async execute() {
        const { input, isGif } = await this.loadImage();
        const { width, height } = resizeBox(isGif ? input.frames[0] : input, 400 * 400);

        const canvas = new Canvas.Canvas(width, height);
        const ctx = canvas.getContext("2d");
        const vignetteImage = await Canvas.loadImage(path.join(__dirname, "../../../assets/vignette.png"));

        const encoder = new GIFEncoder(width, height);
        encoder.start();
        encoder.setRepeat(0); // 0 means "to repeat"

        let lastGifFrame = null;
        if (isGif) {
            // let the gif play out
            for (let i = 0; i < input.frames.length; i++) {
                if (i > 191) break; // if the gif is 192+ frames, just dont render more than 192 frames

                const frame = input.frames[i];
                const frameInfo = input.reader.frameInfo(i);
                lastGifFrame = frame;
                encoder.setDelay(frameInfo.delay * 10);

                // draw the frame
                ctx.fillStyle = "black";
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(frame, 0, 0, width, height);
                encoder.addFrame(ctx);
            }
        }

        // draw the last frame so we can use it for the dramatic end
        const finalFrame = lastGifFrame ? lastGifFrame : input;
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(finalFrame, 0, 0, width, height);

        // do our dramatic end
        // make motion blur frames for 16 blurs (which we draw in grayscale)
        const blurImages = [];
        const finalFrameBuffer = await canvas.toBuffer("image/png");
        for (let i = 32; i > 2; i--) {
            const kernel = motionBlur(i);
            const brightness = 1 + ((i / 32) / 4);
            const imageBuffer = await sharp(finalFrameBuffer)
                .convolve(kernel)
                .grayscale()
                .modulate({ brightness: brightness })
                .linear(brightness, 0)
                .toBuffer();
            const canvasImage = await Canvas.loadImage(imageBuffer);
            blurImages.push(canvasImage);
        }

        // just a version in gray with no blur
        const grayImageBuffer = await sharp(finalFrameBuffer)
            .grayscale()
            .toBuffer();
        const grayCanvasImage = await Canvas.loadImage(grayImageBuffer);

        // draw these blurs with effects
        // offset the vignette so it's not so obvious. pos controls xy, size is pos but * 2 so it centers
        const vignetteBufferPos = 1.15;
        const vignetteBufferSize = 1.3;
        encoder.setDelay(Math.round(1000 / 30)); // 30 FPS?
        for (let i = 0; i < blurImages.length; i++) {
            const image = blurImages[i];
            const revI = (blurImages.length - 1) - i;
            const powI = ((revI / 2) ** 3) / 8;
            const flipper = Math.sin(powI * Math.PI / 180);
            ctx.drawImage(image, -powI, (-powI) + flipper * powI, width + (powI * 2), height + (powI * 2));
            ctx.drawImage(vignetteImage, -((width * vignetteBufferPos) - width), -((height * vignetteBufferPos) - height), width * vignetteBufferSize, height * vignetteBufferSize);
            encoder.addFrame(ctx);
        }

        // second of delay for the last frame
        ctx.drawImage(grayCanvasImage, 0, 0, width, height);
        ctx.drawImage(vignetteImage, -((width * vignetteBufferPos) - width), -((height * vignetteBufferPos) - height), width * vignetteBufferSize, height * vignetteBufferSize);
        encoder.setDelay(1000);
        encoder.addFrame(ctx);

        return await this.render(encoder);
    }
}

module.exports = Command;

const fs = require("fs/promises");
const path = require("path");

const sharp = require("sharp");

const isGif = require("../../util/is-gif.js");

const MediaModifierCommand = require("../../classes/media-modifier.js");

// TODO: This command would likely benefit from a switch in MediaModifierCommand to disable multi-threading
class Command extends MediaModifierCommand {
    constructor() {
        super();
        this.name = "speechbubblegif";
        this.description = "Carves a speech bubble into the image/GIF, and outputs as a GIF.";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.alias = ["speechgif", "bubblegif"];

        this.commandScript = path.join(__dirname, "./speechbubblegif.js");
        this.supportsGif = true;
    }

    /**
     * @param {import("../util/utility-command.js")} util
     * @returns {Promise<object|false>|object|false}
     */
    async prepare(message, args, util) {
        const [imageBuffer] = await util.getInputImagesForCommand(1, true);
        if (!imageBuffer) return false;
        return {
            imageBuffer,
            usingGif: isGif(imageBuffer),
        };
    }
    /**
     * @param {MediaModifierNativeBridgeData} bridgeData
     * @param {object} preparedData `this.prepare`
     * @returns {Promise<object>|object}
     */
    async createBridge(_, __, ___, bridgeData, preparedData) {
        const imagePath = path.join(bridgeData.tempDir, "input.bin");
        await fs.writeFile(imagePath, preparedData.imageBuffer);
        return {
            imagePath,
            usingGif: preparedData.usingGif,
        };
    }
    
    async execute() {
        // figure out what the resized image size should be
        const buffer = await fs.readFile(this.serializableData.imagePath);
        const gifResized = await sharp(buffer, { animated: false })
            .resize({ width: 420, height: 420, fit: "inside", withoutEnlargement: true })
            .toBuffer();
        const resizedMeta = await sharp(gifResized)
            .metadata();

        // resize the mask so we can composite it
        const speechBubbleMask = await sharp(path.join(__dirname, "../../../assets/speechbubble_alpha.png"))
            .resize({ width: resizedMeta.width, height: resizedMeta.height, fit: "fill" })
            .toBuffer();
        const outputBuffer = await sharp(buffer, { animated: true })
            .resize({ width: resizedMeta.width, height: resizedMeta.height, fit: "fill" })
            .composite([{ input: speechBubbleMask, blend: 'dest-in', tile: true, gravity: sharp.gravity.north }])
            .gif()
            .toBuffer();

        const outputPath = path.join(this.bridgeData.tempDir, "speechbubble.gif");
        await fs.writeFile(outputPath, outputBuffer);
        return { files: [outputPath] };
    }
}

module.exports = Command;

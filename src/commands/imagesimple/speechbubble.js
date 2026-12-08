const discord = require("discord.js");

const { Jimp, JimpMime } = require('jimp');

const isGif = require("../../util/is-gif.js");
const { resizePng } = require("../../util/resize-png.js");
const CommandRegistry = require("../../util/command-registry.js");

const BaseCommand = require("../../classes/base-command.js");

class Command extends BaseCommand {
    constructor() {
        super();
        this.name = "speechbubble";
        this.description = "Carves a speech bubble into the image.";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.alias = ["speech", "bubble"];
    }

    async invoke(message, args, util) {
        // NOTE: This actually doesnt support gifs but we allow getInputImagesForCommand to grab them so we can redirect them to speechbubblegif
        const [imageBuffer] = await util.getInputImagesForCommand(1, true);
        if (!imageBuffer) return;
        if (isGif(imageBuffer)) {
            const speechGifCommand = CommandRegistry.commands.get("speechbubblegif");
            if (!speechGifCommand)
                throw new Error("No speechbubblegif command found");
            return speechGifCommand.invoke(message, args, util);
        }

        const resizedBuffer = await resizePng(imageBuffer, 500 * 500);
        const userImage = await Jimp.fromBuffer(resizedBuffer);
        const speechBubbleMask = await Jimp.read('assets/speechbubble.png');
        speechBubbleMask.resize({ w: userImage.width, h: userImage.height });
        userImage.mask(speechBubbleMask, 0, 0);
        
        // Convert the canvas to a Discord attachment
        const attachment = new discord.MessageAttachment(await userImage.getBuffer(JimpMime.png), 'speechbubble.png');

        // Send the license image as a reply
        message.reply({ files: [attachment] });
    }
}

module.exports = Command;

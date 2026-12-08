const fs = require("fs/promises");
const path = require("path");

const discord = require("discord.js");

const BaseResponse = require("../classes/base-response.js");

class Response extends BaseResponse {
    static rules = [
        // NOTE: Rule 13 is the rule against AI generated slop
        /\b(i hate|i dislike) rule( |)13\b/,
        /\b(remove|delete|kill|fuck|nuke|obliterate) rule( |)13\b/,
        /\b(shitty|shit|fuck|dumb|dumbass|stupid|horrible|terrible|idiotic|annoying|disgusting|abhorrent)( |)(ass|) rule( |)13\b/,
        /\bai (slop|art|imagery|video|videos|images|picture|pictures) (is |)(very|so|will be|extremely|stupidly|)( |)(funny|awesome|beautiful|hilarious|comedy|comedic)\b/,
        /\brule( |)13 (is |is fucking |is so fucking |)(sucks|sucked|horrible|stupid|terrible|bad|dumb|idiotic|annoying|disgusting|abhorrent)\b/,
        /\bwhy do we (have|need) rule( |)13\b/,
        /\bwhy does rule( |)13 (need to |have to |)(exist|be a thing)\b/,
    ];

    /**
     * MessageAttachments of people saying they dislike rule 13 in a mocking manner
     * @type {import("discord.js").MessageAttachment[]}
     */
    static voiceAttachments = [];

    /**
     * Runs on creation
     * @returns {Promise<void>|void}
     */
    static async initialize() {
        const voiceClipsFolder = path.join(__dirname, `../../assets/rule13`);
        const voiceClips = await fs.readdir(voiceClipsFolder);
        for (const fileName of voiceClips) {
            const buffer = await fs.readFile(path.join(voiceClipsFolder, fileName));
            const attachment = new discord.MessageAttachment(buffer, "lalala-i-love-ai-slop.ogg");
            this.voiceAttachments.push(attachment);
        }
    }
    /**
     * Runs when the response is activated
     * @returns {import("discord.js").MessageOptions}
     */
    static invoke() {
        return {
            files: [this.voiceAttachments[Math.floor(Math.random() * this.voiceAttachments.length)]],
        };
    }
}

module.exports = Response;

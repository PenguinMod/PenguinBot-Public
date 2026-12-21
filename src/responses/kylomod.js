const BaseResponse = require("../classes/base-response.js");

class Response extends BaseResponse {
    static rules = [
        /\b(where('?s|\s+is|\s+did)|what\s+happened\s+to|did)\s+(penguin\s*mod|pm|pang)\b.*\b(go|went|gone|disappear|delete|hack|replace|take\s*over|rebrand|change)?\b/i,
        /\b(who|what|wtf|tf|wth)('?s|\s+is|\s+are)?\s+(this\s+)?(kylo(\s*mod)?|kylo\s*mask)\b/i,
        /\bwhy\s+(is|did|does)\s+(it|this|the\s+site|penguin\s*mod|pm)\s+(called|turn|change|become|rebrand|now|kylo(\s*mod)?)\b/i,
    ];

    /**
     * Runs when the response is activated
     * @returns {import("discord.js").MessageOptions}
     */
    static invoke() {
        return {
            content: "KyloMod is a temporary branding event change for PenguinMod, not a permanent change."
                + "\n" + "You can learn more about it at https://www.youtube.com/watch?v=3CN-4dC4F4k",
        };
    }
}

module.exports = Response;

// DISCLOSURE: ai because this is just a util
const sharp = require("sharp");

const hasTransparency = async (input) => {
    const { hasAlpha, channels } = await sharp(input).metadata();
    if (!hasAlpha)
        return false;

    const { data } = await sharp(input)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

    // [r,g,b,a] so idx 3 is the alpha channel
    for (let i = 3; i < data.length; i += channels + 1)
        if (data[i] < 255)
            return true;
    return false;
};

module.exports = hasTransparency;
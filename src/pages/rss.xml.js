import {getDefaultLocale} from "../utils/i18n";
import {createRssResponse} from "../utils/rss";

export async function GET(context) {
    return createRssResponse(context, getDefaultLocale());
}

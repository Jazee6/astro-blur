import {getNonDefaultLocales} from "../../utils/i18n";
import {createRssResponse} from "../../utils/rss";

export function getStaticPaths() {
    return getNonDefaultLocales().map(locale => ({
        params: {lang: locale},
    }));
}

export async function GET(context) {
    return createRssResponse(context, context.params.lang);
}

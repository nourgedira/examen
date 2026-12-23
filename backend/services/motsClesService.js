const MOTS_VIDES = new Set((
    "avec dans pour sans sous entre vers chez cette ces des les une aux sur par " +
    "que qui quoi dont mais donc plus moins très tout tous toute toutes être avoir " +
    "sont été peut peuvent fait ainsi comme aussi leur leurs elle elles ils nous vous " +
    "son ses est pas lors après avant " +
    "the and for with that this from are was were have has not but can may which"
).split(" "));

export function extraireMotsCles(pages, limite = 15) {
    const mots = new Map();

    for (const page of pages) {
        for (const mot of page.text.toLowerCase().match(/\p{L}{3,}/gu) ?? []) {
            if (MOTS_VIDES.has(mot)) continue;
            const info = mots.get(mot) ?? { count: 0, pages: new Set() };
            info.count++;
            info.pages.add(page.num);
            mots.set(mot, info);
        }
    }

    return [...mots]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, limite)
        .map(([keyword, info]) => ({ keyword, count: info.count, pages: [...info.pages] }));
}
import { Category, ProductNameTranslations } from "@/types";

export function pickTranslation(translations: ProductNameTranslations[] | Category[]): string {
    const translation = translations.find(t => t.locale === 'ro');
    if (translation)
        return translation.name;

    if (translations[0])
        return translations[0].name;

    return 'Fara nume';
}

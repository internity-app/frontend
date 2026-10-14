type Translate = (key: string) => string;
type HasTranslation = (key: string) => boolean;

/**
 * Backend mengirim `day` berupa singkatan hari bahasa Inggris (Mon..Sun); nilai tak dikenal ditampilkan apa adanya.
 */
export const trendDayLabel = (day: string, t: Translate, te: HasTranslation): string => {
  const key = `dashboard.days.${day}`;
  return te(key) ? t(key) : day;
};

/** Tabler icon used for each activity (Lahasa), by event slug. */
export const ACTIVITY_ICONS: Record<string, string> = {
  'fiofanana': 'ti-school',
  'hetsika-iraisam-pirenena': 'ti-world',
  'lasy-sy-an-tsaha': 'ti-tent',
  'sahafanilo': 'ti-plant-2',
  'traikefa-mampitombo-talenta': 'ti-sparkles',
};

export function activityIcon(slug: string | undefined): string {
  return (slug && ACTIVITY_ICONS[slug]) || 'ti-flame';
}

/** Event content is stored as an array of cards (sometimes as a JSON string). */
export interface ActivityCard {
  title: string;
  image?: string;
  content: string;
}

export function parseCards(content: unknown): ActivityCard[] {
  if (Array.isArray(content)) return content as ActivityCard[];
  if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

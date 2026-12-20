export type Category = {
  id: string;
  slug: string;
  name_en: string;
  name_ru: string;
  name_kk: string;
  icon_name: string;
};

export type Provider = {
  id: string;
  slug: string;
  name: string;
  photo_url: string;
  location: string;
  bio_en: string;
  bio_ru: string;
  bio_kk: string;
  rating_avg: number;
  review_count: number;
  response_time: string;
  is_verified: boolean;
  availability: string;
};

export type Service = {
  id: string;
  provider_id: string;
  category_id: string;
  slug: string;
  title_en: string;
  title_ru: string;
  title_kk: string;
  description_en: string;
  description_ru: string;
  description_kk: string;
  price: number;
  duration_minutes: number;
};

export type Review = {
  id: string;
  provider_id: string;
  reviewer_name: string;
  rating: number;
  comment_en: string;
  comment_ru: string;
  comment_kk: string;
  created_at: string;
};

export const fallbackCategories: Category[] = [
  { id: 'c1', slug: 'plumbing', name_en: 'Plumbing', name_ru: 'Сантехника', name_kk: 'Сантехника', icon_name: 'droplets' },
  { id: 'c2', slug: 'electrical', name_en: 'Electrical', name_ru: 'Электрика', name_kk: 'Электрика', icon_name: 'zap' },
  { id: 'c3', slug: 'cleaning', name_en: 'Home cleaning', name_ru: 'Уборка дома', name_kk: 'Үй тазалау', icon_name: 'sparkles' },
  { id: 'c4', slug: 'internet', name_en: 'Internet & Wi-Fi', name_ru: 'Интернет и Wi-Fi', name_kk: 'Интернет және Wi-Fi', icon_name: 'wifi' },
  { id: 'c5', slug: 'assembly', name_en: 'Furniture assembly', name_ru: 'Сборка мебели', name_kk: 'Жиһаз құрастыру', icon_name: 'armchair' },
  { id: 'c6', slug: 'appliances', name_en: 'Appliance repair', name_ru: 'Ремонт техники', name_kk: 'Техника жөндеу', icon_name: 'settings' },
  { id: 'c7', slug: 'maintenance', name_en: 'Other maintenance', name_ru: 'Другие работы', name_kk: 'Басқа жұмыстар', icon_name: 'wrench' },
];

const fallbackPhotos = [
  'https://images.pexels.com/photos/6197118/pexels-photo-6197118.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/6196694/pexels-photo-6196694.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/34734504/pexels-photo-34734504.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/9462636/pexels-photo-9462636.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/16552844/pexels-photo-16552844.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'https://images.pexels.com/photos/6196685/pexels-photo-6196685.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
];

const names = ['Alex Morgan', 'Sophia Lee', 'Daniel Ortiz', 'Maria Petrova', 'Ethan Brooks', 'Olivia Chen'];

export const fallbackProviders: Provider[] = names.map((name, index) => ({
  id: `p${index + 1}`,
  slug: name.toLowerCase().replace(' ', '-'),
  name,
  photo_url: fallbackPhotos[index],
  location: index % 2 === 0 ? 'Almaty' : 'Astana',
  bio_en: 'A trusted local professional ready to help make your home feel easier and more comfortable.',
  bio_ru: 'Надежный местный специалист, который поможет сделать ваш дом комфортнее.',
  bio_kk: 'Үйіңізді жайлы етуге көмектесетін сенімді жергілікті маман.',
  rating_avg: [4.9, 5, 4.8, 4.9, 4.7, 4.8][index],
  review_count: [128, 94, 67, 112, 83, 76][index],
  response_time: ['Usually replies in 10 min', 'Usually replies in 25 min', 'Usually replies in 1 hr', 'Usually replies in 40 min', 'Usually replies in 2 hrs', 'Usually replies in 30 min'][index],
  is_verified: index !== 3,
  availability: index % 3 === 0 ? 'Available today' : 'Available this week',
}));

export const fallbackServices: Service[] = fallbackProviders.flatMap((provider, index) => {
  const category = fallbackCategories[index % fallbackCategories.length];
  return [{
    id: `s${index + 1}`,
    provider_id: provider.id,
    category_id: category.id,
    slug: `${provider.slug}-service`,
    title_en: `${category.name_en} visit`,
    title_ru: `${category.name_ru} — визит`,
    title_kk: `${category.name_kk} қызметі`,
    description_en: 'A thoughtful service visit with clear pricing and a tidy finish.',
    description_ru: 'Профессиональный визит с понятной ценой и аккуратным результатом.',
    description_kk: 'Ашық бағасы және ұқыпты нәтижесі бар кәсіби қызмет.',
    price: 7000 + index * 2200,
    duration_minutes: 60 + (index % 3) * 30,
  }];
});

export const fallbackReviews: Review[] = fallbackProviders.map((provider, index) => ({
  id: `r${index + 1}`,
  provider_id: provider.id,
  reviewer_name: ['Amina K.', 'Dina S.', 'Timur R.', 'Sofia M.', 'Nurlan A.', 'Mira T.'][index],
  rating: index === 4 ? 4 : 5,
  comment_en: 'Reliable, thoughtful, and easy to coordinate with. I would happily book again.',
  comment_ru: 'Надежно, внимательно и легко договориться. Обращусь снова.',
  comment_kk: 'Сенімді, ұқыпты және келісу оңай. Қайта шақырамын.',
  created_at: new Date(Date.now() - index * 86400000 * 3).toISOString(),
}));

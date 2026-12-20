/*
# Create HomeCareHub public catalog

1. New tables
- `categories`: the seven service categories shown throughout the marketplace, with English, Russian, and Kazakh labels.
- `providers`: public provider profiles, verification state, rating summary, response time, and location.
- `services`: provider offerings connected to a category, with translated names/descriptions, price, and duration.
- `reviews`: public customer feedback linked to providers.

2. Security
- Row Level Security is enabled on every table.
- The catalog is intentionally public so visitors can browse before signing in.
- Anonymous and authenticated visitors can read catalog records.
- Write policies are explicitly denied for the browser; provider and admin write flows will be added with authenticated role checks in a later step.
- Only SELECT is granted to browser roles, following least privilege.

3. Seed data
- Seven categories, ten provider profiles, twenty-one services, and ten reviews are included so the first pages feel complete.
- Seeded identifiers are stable UUIDs so this migration is safe to replay on a fresh database.

4. Important notes
- This migration does not create customer accounts, provider logins, bookings, or payments yet.
- Those private flows will be added together with authentication and ownership policies when their screens are requested.
*/

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_ru text NOT NULL,
  name_kk text NOT NULL,
  icon_name text NOT NULL DEFAULT 'wrench',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  photo_url text NOT NULL,
  location text NOT NULL,
  bio_en text NOT NULL,
  bio_ru text NOT NULL,
  bio_kk text NOT NULL,
  rating_avg numeric(2,1) NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  response_time text NOT NULL DEFAULT 'Within a day',
  is_verified boolean NOT NULL DEFAULT false,
  availability text NOT NULL DEFAULT 'Available this week',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE,
  title_en text NOT NULL,
  title_ru text NOT NULL,
  title_kk text NOT NULL,
  description_en text NOT NULL,
  description_ru text NOT NULL,
  description_kk text NOT NULL,
  price numeric(10,2) NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 60,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  reviewer_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment_en text NOT NULL,
  comment_ru text NOT NULL,
  comment_kk text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS services_provider_id_idx ON public.services(provider_id);
CREATE INDEX IF NOT EXISTS services_category_id_idx ON public.services(category_id);
CREATE INDEX IF NOT EXISTS reviews_provider_id_idx ON public.reviews(provider_id);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.categories, public.providers, public.services, public.reviews TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
CREATE POLICY "Public can read categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Browser cannot create categories" ON public.categories;
CREATE POLICY "Browser cannot create categories" ON public.categories FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot edit categories" ON public.categories;
CREATE POLICY "Browser cannot edit categories" ON public.categories FOR UPDATE TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot delete categories" ON public.categories;
CREATE POLICY "Browser cannot delete categories" ON public.categories FOR DELETE TO anon, authenticated USING (false);

DROP POLICY IF EXISTS "Public can read providers" ON public.providers;
CREATE POLICY "Public can read providers" ON public.providers FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Browser cannot create providers" ON public.providers;
CREATE POLICY "Browser cannot create providers" ON public.providers FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot edit providers" ON public.providers;
CREATE POLICY "Browser cannot edit providers" ON public.providers FOR UPDATE TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot delete providers" ON public.providers;
CREATE POLICY "Browser cannot delete providers" ON public.providers FOR DELETE TO anon, authenticated USING (false);

DROP POLICY IF EXISTS "Public can read services" ON public.services;
CREATE POLICY "Public can read services" ON public.services FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Browser cannot create services" ON public.services;
CREATE POLICY "Browser cannot create services" ON public.services FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot edit services" ON public.services;
CREATE POLICY "Browser cannot edit services" ON public.services FOR UPDATE TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot delete services" ON public.services;
CREATE POLICY "Browser cannot delete services" ON public.services FOR DELETE TO anon, authenticated USING (false);

DROP POLICY IF EXISTS "Public can read reviews" ON public.reviews;
CREATE POLICY "Public can read reviews" ON public.reviews FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Browser cannot create reviews" ON public.reviews;
CREATE POLICY "Browser cannot create reviews" ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot edit reviews" ON public.reviews;
CREATE POLICY "Browser cannot edit reviews" ON public.reviews FOR UPDATE TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Browser cannot delete reviews" ON public.reviews;
CREATE POLICY "Browser cannot delete reviews" ON public.reviews FOR DELETE TO anon, authenticated USING (false);

INSERT INTO public.categories (id, slug, name_en, name_ru, name_kk, icon_name) VALUES
('10000000-0000-4000-8000-000000000001', 'plumbing', 'Plumbing', 'Сантехника', 'Сантехника', 'droplets'),
('10000000-0000-4000-8000-000000000002', 'electrical', 'Electrical', 'Электрика', 'Электрика', 'zap'),
('10000000-0000-4000-8000-000000000003', 'cleaning', 'Home cleaning', 'Уборка дома', 'Үй тазалау', 'sparkles'),
('10000000-0000-4000-8000-000000000004', 'internet', 'Internet & Wi-Fi', 'Интернет и Wi-Fi', 'Интернет және Wi-Fi', 'wifi'),
('10000000-0000-4000-8000-000000000005', 'assembly', 'Furniture assembly', 'Сборка мебели', 'Жиһаз құрастыру', 'armchair'),
('10000000-0000-4000-8000-000000000006', 'appliances', 'Appliance repair', 'Ремонт техники', 'Техника жөндеу', 'refrigerator'),
('10000000-0000-4000-8000-000000000007', 'maintenance', 'Other maintenance', 'Другие работы', 'Басқа жұмыстар', 'wrench')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.providers (id, slug, name, photo_url, location, bio_en, bio_ru, bio_kk, rating_avg, review_count, response_time, is_verified, availability) VALUES
('20000000-0000-4000-8000-000000000001', 'alex-morgan', 'Alex Morgan', 'https://images.pexels.com/photos/6197118/pexels-photo-6197118.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Almaty', 'Careful, dependable handyman with 9 years of experience making home repairs feel easy.', 'Аккуратный и надежный мастер с 9-летним опытом, который делает ремонт дома простым.', 'Үй жөндеуін жеңілдететін 9 жылдық тәжірибесі бар ұқыпты әрі сенімді шебер.', 4.9, 128, 'Usually replies in 10 min', true, 'Available today'),
('20000000-0000-4000-8000-000000000002', 'sophia-lee', 'Sophia Lee', 'https://images.pexels.com/photos/6196694/pexels-photo-6196694.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Almaty', 'A detail-focused cleaning specialist who leaves every room calm, fresh, and ready for life.', 'Специалист по уборке, который превращает каждую комнату в чистое и уютное пространство.', 'Әр бөлмені таза әрі жайлы ететін ұқыпты тазалық маманы.', 5.0, 94, 'Usually replies in 25 min', true, 'Available this week'),
('20000000-0000-4000-8000-000000000003', 'daniel-ortiz', 'Daniel Ortiz', 'https://images.pexels.com/photos/34734504/pexels-photo-34734504.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Astana', 'Friendly appliance technician known for clear explanations and repairs that last.', 'Дружелюбный мастер по ремонту техники, который понятно объясняет и делает надолго.', 'Түсінікті кеңес беретін және сапалы жөндеу жасайтын тұрмыстық техника шебері.', 4.8, 67, 'Usually replies in 1 hr', true, 'Available tomorrow'),
('20000000-0000-4000-8000-000000000004', 'maria-petrova', 'Maria Petrova', 'https://images.pexels.com/photos/9462636/pexels-photo-9462636.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Almaty', 'A warm, professional cleaning team for regular home care and move-in refreshes.', 'Теплая и профессиональная команда для регулярной уборки и подготовки к переезду.', 'Тұрақты тазалау мен жаңа үйге көшу алдындағы тазалыққа арналған кәсіби команда.', 4.9, 112, 'Usually replies in 40 min', false, 'Available this week'),
('20000000-0000-4000-8000-000000000005', 'ethan-brooks', 'Ethan Brooks', 'https://images.pexels.com/photos/16552844/pexels-photo-16552844.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Astana', 'Skilled maintenance pro for painting, fixes, mounting, and the jobs on your to-do list.', 'Мастер по ремонту, покраске, монтажу и всем задачам из домашнего списка.', 'Жөндеу, бояу және монтаж жұмыстарын атқаратын әмбебап шебер.', 4.7, 83, 'Usually replies in 2 hrs', true, 'Available tomorrow'),
('20000000-0000-4000-8000-000000000006', 'olivia-chen', 'Olivia Chen', 'https://images.pexels.com/photos/6196685/pexels-photo-6196685.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Almaty', 'Consistent, trusted home care with a bright attitude and transparent pricing.', 'Надежный домашний сервис с отличным настроением и понятными ценами.', 'Ашық бағасы мен жақсы көңіл-күйі бар сенімді үй қызметі.', 4.8, 76, 'Usually replies in 30 min', false, 'Available today'),
('20000000-0000-4000-8000-000000000007', 'noah-williams', 'Noah Williams', 'https://images.pexels.com/photos/6195131/pexels-photo-6195131.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Shymkent', 'A reliable two-person team for deep cleans, kitchens, and busy family homes.', 'Надежная команда для генеральной уборки, кухонь и семейных домов.', 'Жалпы тазалау, асүй және отбасылық үйлерге арналған сенімді команда.', 4.9, 58, 'Usually replies in 15 min', true, 'Available this week'),
('20000000-0000-4000-8000-000000000008', 'ava-wilson', 'Ava Wilson', 'https://images.pexels.com/photos/6195899/pexels-photo-6195899.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Karaganda', 'Practical home helper for small repairs, moving day, and thoughtful finishing touches.', 'Практичный помощник для мелкого ремонта, переезда и аккуратных финальных штрихов.', 'Ұсақ жөндеу, көшу және соңғы ұқыпты жұмыстарға көмектесетін шебер.', 4.6, 41, 'Usually replies in 3 hrs', false, 'Available next week'),
('20000000-0000-4000-8000-000000000009', 'liam-turner', 'Liam Turner', 'https://images.pexels.com/photos/6196234/pexels-photo-6196234.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Astana', 'A careful technician for Wi-Fi setup, smart home devices, and everyday troubleshooting.', 'Аккуратный мастер по настройке Wi-Fi, умного дома и устранению неполадок.', 'Wi-Fi, ақылды үй және күнделікті ақауларды баптайтын мұқият техник.', 4.8, 52, 'Usually replies in 20 min', true, 'Available today'),
('20000000-0000-4000-8000-000000000010', 'grace-kim', 'Grace Kim', 'https://images.pexels.com/photos/6196239/pexels-photo-6196239.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Almaty', 'A thoughtful home services partner for recurring care and last-minute help.', 'Внимательный партнер для регулярного ухода за домом и срочной помощи.', 'Үйге тұрақты күтім мен жедел көмекке арналған мұқият қызмет серіктесі.', 4.7, 39, 'Usually replies in 45 min', false, 'Available tomorrow')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.services (id, provider_id, category_id, slug, title_en, title_ru, title_kk, description_en, description_ru, description_kk, price, duration_minutes) VALUES
('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'alex-faucet-repair', 'Faucet & pipe repair', 'Ремонт крана и труб', 'Кран мен құбыр жөндеу', 'Diagnosis and repair for leaks, faucets, and small pipe issues.', 'Диагностика и ремонт протечек, кранов и небольших проблем с трубами.', 'Ағып кету, кран және құбыр мәселелерін анықтау және жөндеу.', 8500, 90),
('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'alex-lighting', 'Lighting installation', 'Установка освещения', 'Жарықтандыру орнату', 'Safe installation of ceiling lights, fixtures, and switches.', 'Безопасная установка светильников, люстр и выключателей.', 'Шамдар, люстра және қосқыштарды қауіпсіз орнату.', 7500, 75),
('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', 'sophia-deep-clean', 'Deep home clean', 'Генеральная уборка', 'Үйді жалпы тазалау', 'A considered clean for kitchens, bathrooms, living spaces, and bedrooms.', 'Тщательная уборка кухни, ванной, гостиной и спален.', 'Асүй, жуынатын бөлме, қонақ бөлме және жатын бөлмені мұқият тазалау.', 18000, 180),
('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 'sophia-wardrobe-assembly', 'Wardrobe assembly', 'Сборка шкафа', 'Шкаф құрастыру', 'Careful assembly with clean-up after the work is complete.', 'Аккуратная сборка с уборкой после работы.', 'Жұмыстан кейін жинақтап, шкафты мұқият құрастыру.', 12000, 120),
('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000006', 'daniel-washing-machine', 'Washing machine repair', 'Ремонт стиральной машины', 'Кір жуғыш машина жөндеу', 'Inspection and repair for common washing machine problems.', 'Диагностика и ремонт распространенных неисправностей стиральной машины.', 'Кір жуғыш машинаның жиі кездесетін ақауларын анықтау және жөндеу.', 9500, 90),
('30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003', 'maria-regular-clean', 'Regular home clean', 'Регулярная уборка', 'Тұрақты үй тазалығы', 'A simple recurring clean to keep your home feeling fresh.', 'Регулярная уборка, чтобы дома всегда было свежо и уютно.', 'Үйді үнемі таза әрі жайлы ұстауға арналған қызмет.', 12000, 120),
('30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000007', 'ethan-wall-mounting', 'Mounting & small repairs', 'Монтаж и мелкий ремонт', 'Монтаж және шағын жөндеу', 'Mounting, hanging, patching, and the small jobs that make a home feel finished.', 'Монтаж, навеска, заделка и мелкий ремонт для дома.', 'Монтаж, ілу, бітеу және үйді жайлы ететін шағын жұмыстар.', 9000, 90),
('30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', 'olivia-fridge-repair', 'Fridge troubleshooting', 'Диагностика холодильника', 'Тоңазытқыш диагностикасы', 'Find the cause of cooling issues and get a clear repair plan.', 'Поиск причины неисправности и понятный план ремонта.', 'Салқындату мәселесін анықтап, жөндеу жоспарын ұсынамыз.', 8000, 75),
('30000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000003', 'noah-family-clean', 'Family home clean', 'Уборка семейного дома', 'Отбасылық үй тазалығы', 'A fresh, detailed clean designed around busy households.', 'Подробная уборка для домов с активной семейной жизнью.', 'Белсенді отбасыларға арналған толық әрі таза қызмет.', 15500, 150),
('30000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000005', 'ava-furniture-assembly', 'Furniture assembly', 'Сборка мебели', 'Жиһаз құрастыру', 'Assembly for flat-pack furniture, shelves, desks, and beds.', 'Сборка мебели, стеллажей, столов и кроватей.', 'Жиһаз, сөре, үстел және кереует құрастыру.', 7000, 90),
('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000004', 'liam-wifi-setup', 'Wi-Fi setup & troubleshooting', 'Настройка и ремонт Wi-Fi', 'Wi-Fi баптау және жөндеу', 'Home network setup, router placement, and connection troubleshooting.', 'Настройка домашней сети, роутера и соединения.', 'Үй желісін, роутерді баптау және байланыс мәселесін шешу.', 10000, 90),
('30000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000007', 'grace-home-refresh', 'Home refresh visit', 'Обновление дома', 'Үйді жаңарту', 'A flexible visit for several small fixes and finishing touches.', 'Гибкий визит для нескольких небольших задач по дому.', 'Үйдегі бірнеше шағын жұмысты орындауға арналған икемді қызмет.', 11000, 90),
('30000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000007', 'alex-home-maintenance', 'Home maintenance visit', 'Домашние работы', 'Үйге техникалық қызмет', 'A practical visit for small repairs, adjustments, and checks.', 'Практичный визит для мелкого ремонта, настроек и проверок.', 'Шағын жөндеу, реттеу және тексеруге арналған қызмет.', 8500, 60),
('30000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000007', 'daniel-installation', 'Appliance installation', 'Установка техники', 'Техника орнату', 'Careful setup and connection for a new home appliance.', 'Аккуратная установка и подключение новой техники.', 'Жаңа тұрмыстық техниканы мұқият орнату және қосу.', 9000, 90),
('30000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'ethan-outlet-check', 'Outlet & switch check', 'Проверка розеток и выключателей', 'Розетка мен қосқышты тексеру', 'A safety-minded check for loose outlets and switches.', 'Проверка розеток и выключателей для спокойствия и безопасности.', 'Босаған розетка мен қосқыштарды қауіпсіз тексеру.', 6500, 60),
('30000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000003', 'olivia-move-clean', 'Move-in clean', 'Уборка перед въездом', 'Көшу алдындағы тазалау', 'A bright reset before the boxes arrive.', 'Свежая уборка перед переездом.', 'Қораптар әкелінбес бұрын жасалатын толық тазалық.', 22000, 240),
('30000000-0000-4000-8000-000000000017', '20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000007', 'noah-balcony-clean', 'Balcony & window care', 'Балкон и окна', 'Балкон мен терезе тазалығы', 'Careful care for windows, balconies, and hard-to-reach places.', 'Аккуратная уборка окон, балкона и труднодоступных мест.', 'Терезе, балкон және жетуі қиын орындарды ұқыпты тазалау.', 13500, 120),
('30000000-0000-4000-8000-000000000018', '20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000007', 'ava-moving-help', 'Moving day help', 'Помощь при переезде', 'Көшуге көмектесу', 'Hands-on help with setup, mounting, and the final details of moving day.', 'Помощь с установкой, монтажом и финальными задачами в день переезда.', 'Көшу күні орнату, монтаж және соңғы жұмыстарға көмек.', 10000, 120),
('30000000-0000-4000-8000-000000000019', '20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000002', 'liam-smart-home', 'Smart home setup', 'Настройка умного дома', 'Ақылды үйді баптау', 'Get your smart devices connected and working together.', 'Подключение умных устройств и настройка сценариев.', 'Ақылды құрылғыларды қосып, бірге жұмыс істеуін баптау.', 12500, 90),
('30000000-0000-4000-8000-000000000020', '20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000001', 'grace-emergency-plumbing', 'Urgent plumbing visit', 'Срочный визит сантехника', 'Жедел сантехник көмегі', 'Quick help for urgent leaks and small plumbing emergencies.', 'Быстрая помощь при протечках и срочных проблемах с сантехникой.', 'Ағып кету және шұғыл сантехника мәселелеріне жедел көмек.', 10000, 60),
('30000000-0000-4000-8000-000000000021', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'maria-router-setup', 'Router setup', 'Настройка роутера', 'Роутер баптау', 'A simple setup for a stable, well-placed home connection.', 'Настройка стабильного домашнего интернета и роутера.', 'Тұрақты үй интернеті мен роутерді баптау.', 8000, 60)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.reviews (id, provider_id, reviewer_name, rating, comment_en, comment_ru, comment_kk, created_at) VALUES
('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Amina K.', 5, 'Alex arrived on time, explained everything clearly, and fixed the leak in one visit.', 'Алекс приехал вовремя, всё объяснил и устранил протечку за один визит.', 'Алекс уақытында келіп, бәрін түсіндіріп, ақауды бір келуде жөндеді.', now() - interval '3 days'),
('40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'Dina S.', 5, 'The clean was detailed without feeling rushed. Our apartment feels brand new.', 'Уборка была очень тщательной, квартира словно стала новой.', 'Тазалау өте мұқият жасалды, пәтеріміз жаңарғандай болды.', now() - interval '5 days'),
('40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 'Timur R.', 5, 'Daniel found the issue quickly and gave us an honest repair plan.', 'Даниэль быстро нашел проблему и честно объяснил план ремонта.', 'Даниэль мәселені тез тауып, жөндеу жоспарын ашық түсіндірді.', now() - interval '7 days'),
('40000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', 'Sofia M.', 5, 'Lovely team, great communication, and every corner was taken care of.', 'Отличная команда, хорошая коммуникация, всё было очень аккуратно.', 'Керемет команда, байланысы жақсы, әр бұрышқа көңіл бөлінді.', now() - interval '9 days'),
('40000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000005', 'Nurlan A.', 4, 'Ethan handled a list of small jobs efficiently and left the space tidy.', 'Итан быстро выполнил список мелких задач и оставил всё чистым.', 'Итан шағын жұмыстар тізімін тиімді орындап, орынды таза қалдырды.', now() - interval '11 days'),
('40000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000006', 'Mira T.', 5, 'Reliable and kind. I would happily book Olivia again.', 'Надежно и доброжелательно. С удовольствием обращусь снова.', 'Сенімді әрі мейірімді. Оливияны қайта шақырамын.', now() - interval '13 days'),
('40000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000007', 'Arman B.', 5, 'They made our busy home feel calm again in a single afternoon.', 'За один день они вернули порядок и спокойствие в наш дом.', 'Бір түстен кейін үйіміз қайтадан жайлы әрі таза болды.', now() - interval '15 days'),
('40000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000008', 'Leila P.', 4, 'Ava was careful with our furniture and very easy to coordinate with.', 'Ава аккуратно работала с мебелью, с ней было легко договориться.', 'Ава жиһазымызға ұқыпты қарап, келісу оңай болды.', now() - interval '17 days'),
('40000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000009', 'Oleg V.', 5, 'Our Wi-Fi is finally stable in every room. Clear and professional service.', 'Теперь Wi-Fi стабильно работает во всех комнатах. Отличный сервис.', 'Wi-Fi барлық бөлмеде тұрақты жұмыс істейді. Кәсіби қызмет.', now() - interval '19 days'),
('40000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000010', 'Karina Z.', 5, 'Grace was thoughtful, quick, and left us with a much more comfortable home.', 'Грейс была внимательной и быстрой, дома стало намного комфортнее.', 'Грейс ұқыпты әрі жылдам жұмыс істеп, үйімізді жайлы етті.', now() - interval '21 days')
ON CONFLICT (id) DO NOTHING;

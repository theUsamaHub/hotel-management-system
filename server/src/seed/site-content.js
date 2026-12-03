import SiteContent from '../models/SiteContent.js';

const sampleContent = [
  { kind: 'home', slug: 'welcome', title: 'Welcome to the demo hotel', summary: 'Demo content — replace this welcome text with the real hotel introduction before publishing the site.', body: 'This welcome section is managed in the admin website editor. Update this text and image to match the property.', image: '/images/hero-hotel.jpg', category: 'Sample welcome', sortOrder: 0 },
  { kind: 'about', slug: 'our-story', title: 'About the demo property', summary: 'Demo content — add the real property story, location and amenities here.', body: 'This is sample website copy created by the demo seed. Replace it with verified details about the hotel.', image: '/images/about-1.jpg', category: 'Sample about page', sortOrder: 0 },
  { kind: 'team', slug: 'sample-profile', title: 'Sample team profile', summary: 'Demo profile — replace with a real team member and approved photo.', body: 'This sample profile is included to show how team pages are managed. It does not describe a real staff member.', image: '/images/avatar-1.jpg', category: 'Demo content', role: 'Sample profile', sortOrder: 0 },
  { kind: 'news', slug: 'sample-hotel-update', title: 'Sample hotel update', summary: 'Demo article — replace with a verified hotel announcement or travel story.', body: 'This article is seeded to demonstrate the website editor and article page. Replace all sample copy before launch.', image: '/images/blog-1.jpg', category: 'Demo content', sortOrder: 0 },
  { kind: 'faq', slug: 'sample-check-in', title: 'What are the check-in and check-out times?', summary: 'Demo answer — confirm the actual hotel policy before publishing.', body: 'This is sample FAQ content. Confirm the property policy and update this answer in Website content.', category: 'Demo content', sortOrder: 0 },
];

export async function seedSiteContent() {
  const now = new Date();
  const result = await SiteContent.bulkWrite(sampleContent.map((content) => ({
    updateOne: {
      filter: { kind: content.kind, slug: content.slug },
      update: { $setOnInsert: { ...content, isPublished: true, publishedAt: now } },
      upsert: true,
    },
  })), { ordered: true });
  return { inserted: result.upsertedCount || 0 };
}

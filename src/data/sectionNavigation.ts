export const landingGroups = [
  {
    key: 'tours', label: 'Tours', url: '/tours/',
    links: [
      ['All Tours', '/tours/all/'],
      ['Featured Tours', '/tours/#featured-section'],
      ['Scheduled Tours', '/tours/#scheduled-tours'],
      ['Private Tours', '/tours/#private-tours'],
      ['Build My Journey', '/tours/#build-my-journey'],
      ['Specialist Services', '/tours/#custom-specialist'],
    ],
  },
  {
    key: 'explore', label: 'Explore', url: '/explore/',
    links: [
      ['Attractions', '/attractions/'],
      ['Experiences', '/experiences/'],
      ['Activities', '/activities/'],
      ['Regions', '/destinations/#regions'],
      ['Provinces', '/destinations/#provinces'],
      ['Hub Cities', '/hubs/'],
    ],
  },
  {
    key: 'plan', label: 'Plan', url: '/plan/',
    links: [
      ['Hotels', '/hotels/'],
      ['Transportation', '/transportation/'],
      ['Visa & Entry', '/visa-entry/'],
      ['FAQs', '/faq/'],
    ],
  },
  {
    key: 'info', label: 'Information', url: '/information/',
    links: [
      ['About', '/about/'],
      ['Safety', '/safety/'],
      ['Policies', '/policies/'],
      ['Contact Us', '/contact/'],
    ],
  },
] as const;

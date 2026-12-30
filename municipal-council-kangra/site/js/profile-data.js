/* ---------------------------------------------------------------------------
   Portfolio & resume content.
   Edit the values below to personalise portfolio.html and resume.html.
   The first project in `projects` is shown as the featured case study.
   --------------------------------------------------------------------------- */

window.PROFILE = {
  name: 'Aditi Singh',
  role: 'Web Developer',
  location: 'Kangra, Himachal Pradesh, India',
  email: 'example@gmail.com',
  summary:
    'I build accessible, bilingual websites and small web applications for public services. I designed and developed the Municipal Council Kangra citizen portal, from the interface and content structure to the Flask backend that stores citizen complaints.',
  focus: ['Bilingual interfaces', 'Accessible design', 'Citizen services', 'Responsive front-end'],
  skills: [
    {
      group: 'Front-end',
      items: ['HTML5', 'CSS3', 'JavaScript (ES6+)', 'Responsive design', 'Bootstrap'],
    },
    {
      group: 'Back-end',
      items: ['Python', 'Flask', 'SQLite', 'REST endpoints'],
    },
    {
      group: 'Practice',
      items: ['UI/UX design', 'Accessibility', 'Git & GitHub'],
    },
  ],
  projects: [
    {
      title: 'Municipal Council Kangra — Citizen Portal',
      role: 'Design & full-stack development',
      period: '2026',
      summary:
        'A bilingual (English/Hindi) municipal portal that helps residents find services, learn about the town and its heritage, and register ward-level complaints that the council office can track.',
      highlights: [
        'Multipage portal: About, Services, Leaders, Tourism, Departments, Gallery and Contact pages connected to the home page',
        'English/Hindi language toggle across every public page, remembered between visits',
        'Complaint form with server-side validation, stored in SQLite with a reference number for citizens',
        'Admin panel to edit home-page content, upload images, and update complaint status',
        'Responsive, keyboard-accessible interface with a carousel, lightbox gallery and skip links',
      ],
      stack: ['Flask', 'SQLite', 'HTML5', 'CSS3', 'JavaScript'],
      image: 'images/portal-preview.jpg',
      link: 'index.html',
      linkLabel: 'Open the live portal',
    },
  ],
  experience: [],
  education: [],
  languages: ['English', 'Hindi'],
};

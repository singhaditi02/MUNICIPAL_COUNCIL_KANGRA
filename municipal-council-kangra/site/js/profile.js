/* Renders portfolio.html and resume.html from window.PROFILE (profile-data.js) */

(function () {
  'use strict';

  const profile = window.PROFILE;
  if (!profile) return;

  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function fillText(key, value) {
    $$('[data-profile="' + key + '"]').forEach((node) => {
      node.textContent = value;
    });
  }

  fillText('name', profile.name);
  fillText('role', profile.role);
  fillText('summary', profile.summary);
  fillText('location', profile.location);
  fillText('email', profile.email);

  $$('[data-profile-email-link]').forEach((link) => {
    link.href = 'mailto:' + profile.email;
    link.setAttribute('aria-label', 'Email ' + profile.name);
  });

  /* ---------- Portfolio page ---------- */

  const focusBox = $('[data-profile-focus]');
  if (focusBox) {
    focusBox.replaceChildren();
    (profile.focus || []).forEach((item) => focusBox.append(el('span', 'tag', item)));
  }

  const skillsBox = $('[data-profile-skills]');
  if (skillsBox) {
    skillsBox.replaceChildren();
    (profile.skills || []).forEach((group) => {
      const card = el('div', 'skill-card');
      card.append(el('h3', '', group.group));
      const tags = el('div', 'tag-row');
      (group.items || []).forEach((item) => tags.append(el('span', 'tag', item)));
      card.append(tags);
      skillsBox.append(card);
    });
  }

  const projects = profile.projects || [];
  const featured = projects[0];
  const featuredSection = $('[data-featured-section]');

  if (featuredSection) {
    if (!featured) {
      featuredSection.hidden = true;
    } else {
      const img = $('[data-featured-image]', featuredSection);
      if (img) {
        img.src = featured.image || '';
        img.alt = 'Preview of ' + featured.title;
      }
      const title = $('[data-featured-title]', featuredSection);
      if (title) title.textContent = featured.title;

      const meta = $('[data-featured-meta]', featuredSection);
      if (meta) {
        meta.replaceChildren();
        [featured.role, featured.period].filter(Boolean).forEach((part) => meta.append(el('span', '', part)));
      }

      const summary = $('[data-featured-summary]', featuredSection);
      if (summary) summary.textContent = featured.summary || '';

      const list = $('[data-featured-highlights]', featuredSection);
      if (list) {
        list.replaceChildren();
        (featured.highlights || []).forEach((point) => {
          const li = el('li');
          const icon = el('i', 'bi bi-check2');
          icon.setAttribute('aria-hidden', 'true');
          li.append(icon);
          li.append(document.createTextNode(point));
          list.append(li);
        });
      }

      const stack = $('[data-featured-stack]', featuredSection);
      if (stack) {
        stack.replaceChildren();
        (featured.stack || []).forEach((tech) => stack.append(el('span', 'tag', tech)));
      }

      const link = $('[data-featured-link]', featuredSection);
      if (link) {
        if (featured.link) {
          link.href = featured.link;
          const label = $('[data-featured-link-label]', link);
          const text = featured.linkLabel || 'View project';
          if (label) label.textContent = text;
          else link.append(document.createTextNode(text));
        } else {
          link.hidden = true;
        }
      }
    }
  }

  const moreSection = $('[data-more-projects-section]');
  const moreBox = $('[data-more-projects]');
  if (moreSection && moreBox) {
    moreBox.replaceChildren();
    const rest = projects.slice(1);
    if (!rest.length) {
      moreSection.hidden = true;
    } else {
      rest.forEach((project) => {
        const cell = el('div', 'cell');
        const card = el('article', 'tile');
        card.append(el('h3', '', project.title));
        if (project.summary) card.append(el('p', '', project.summary));
        const tags = el('div', 'tag-row');
        (project.stack || []).forEach((tech) => tags.append(el('span', 'tag', tech)));
        card.append(tags);
        if (project.link) {
          const a = el('a', 'tile-link link-more', project.linkLabel || 'View project');
          a.href = project.link;
          card.append(a);
        }
        cell.append(card);
        moreBox.append(cell);
      });
    }
  }

  /* ---------- Resume page ---------- */

  const resume = $('[data-resume]');
  if (resume) {
    const contact = $('[data-resume-contact]', resume);
    if (contact) {
      contact.replaceChildren();
      if (profile.location) {
        const loc = el('span');
        const icon = el('i', 'bi bi-geo-alt');
        icon.setAttribute('aria-hidden', 'true');
        loc.append(icon, document.createTextNode(' ' + profile.location));
        contact.append(loc);
      }
      if (profile.email) {
        const mail = el('a');
        mail.href = 'mailto:' + profile.email;
        const icon = el('i', 'bi bi-envelope');
        icon.setAttribute('aria-hidden', 'true');
        mail.append(icon, document.createTextNode(' ' + profile.email));
        contact.append(mail);
      }
      const portfolio = el('span');
      const icon = el('i', 'bi bi-globe2');
      icon.setAttribute('aria-hidden', 'true');
      portfolio.append(icon, document.createTextNode(' Municipal Council Kangra citizen portal'));
      contact.append(portfolio);
    }

    const summary = $('[data-resume-summary]', resume);
    if (summary) summary.textContent = profile.summary || '';

    const resumeSkills = $('[data-resume-skills]', resume);
    if (resumeSkills) {
      resumeSkills.replaceChildren();
      (profile.skills || []).forEach((group) => {
        const row = el('div', 'resume-item');
        const head = el('div', 'resume-item-head');
        head.append(el('b', '', group.group));
        row.append(head);
        const tags = el('div', 'tag-row');
        (group.items || []).forEach((item) => tags.append(el('span', 'tag', item)));
        row.append(tags);
        resumeSkills.append(row);
      });
    }

    const resumeProjects = $('[data-resume-projects]', resume);
    if (resumeProjects) {
      resumeProjects.replaceChildren();
      projects.forEach((project) => {
        const item = el('div', 'resume-item');
        const head = el('div', 'resume-item-head');
        head.append(el('b', '', project.title));
        head.append(el('span', '', [project.role, project.period].filter(Boolean).join(' · ')));
        item.append(head);
        if (project.summary) item.append(el('p', 'resume-org', project.summary));
        if (project.highlights && project.highlights.length) {
          const ul = el('ul', 'check-list');
          project.highlights.forEach((point) => {
            const li = el('li');
            const check = el('i', 'bi bi-check2');
            check.setAttribute('aria-hidden', 'true');
            li.append(check, document.createTextNode(point));
            ul.append(li);
          });
          item.append(ul);
        }
        resumeProjects.append(item);
      });
    }

    const renderTimeline = (key, container) => {
      if (!container) return;
      container.replaceChildren();
      const entries = profile[key] || [];
      entries.forEach((entry) => {
        const item = el('div', 'resume-item');
        const head = el('div', 'resume-item-head');
        head.append(el('b', '', entry.role || entry.degree || entry.title || ''));
        head.append(el('span', '', [entry.period, entry.location].filter(Boolean).join(' · ')));
        item.append(head);
        const org = entry.org || entry.school || entry.institution;
        if (org) item.append(el('p', 'resume-org', org));
        if (entry.points && entry.points.length) {
          const ul = el('ul', 'check-list');
          entry.points.forEach((point) => {
            const li = el('li');
            const check = el('i', 'bi bi-check2');
            check.setAttribute('aria-hidden', 'true');
            li.append(check, document.createTextNode(point));
            ul.append(li);
          });
          item.append(ul);
        }
        container.append(item);
      });
    };

    renderTimeline('experience', $('[data-resume-experience]', resume));
    renderTimeline('education', $('[data-resume-education]', resume));

    const languages = $('[data-resume-languages]', resume);
    if (languages) {
      languages.replaceChildren();
      languages.append(document.createTextNode((profile.languages || []).join(', ')));
    }

    // Hide empty optional sections so the resume stays tidy
    const entriesFor = {
      projects: projects,
      experience: profile.experience || [],
      education: profile.education || [],
      languages: profile.languages || [],
    };
    $$('[data-resume-section]', resume).forEach((section) => {
      const key = section.dataset.resumeSection;
      if (key !== 'summary' && key !== 'skills' && !(entriesFor[key] || []).length) {
        section.hidden = true;
      }
    });
  }
})();

/*
 * Portfolio site script. No dependencies, no storage, no cookies, no tracking.
 * Strict-CSP friendly: no inline handlers, no eval, no dynamic <script>.
 */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* CONFIG                                                              */
  /* ------------------------------------------------------------------ */

  // Contact form delivery.
  // 1) Create a free form at https://formspree.io and paste its URL below, e.g.
  //    'https://formspree.io/f/abcdwxyz'
  // 2) If you use another provider, also add its origin to connect-src and
  //    form-action in the CSP (src/index.html meta tag + src/static/_headers + vercel.json).
  // Leave it empty and the form opens the visitor's email app with a prefilled message.
  const FORM_ENDPOINT = '';

  const EMAIL_USER = 'aishpawar369';
  const EMAIL_HOST = 'gmail.com';

  const LIMITS = { name: 100, email: 254, message: 2000 };
  const COOLDOWN_MS = 30000;
  const PROJECT_LABELS = {
    website: 'Website / Portfolio',
    ai: 'AI / ML Project',
    ui: 'UI / UX Design',
    freelance: 'Freelance Project',
    other: 'Something else',
  };

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  const EMAIL = EMAIL_USER + '@' + EMAIL_HOST;
  const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

  // Remove control + bidi-override characters, trim, enforce max length.
  const clean = (value, max, multiline = false) => {
    let v = String(value == null ? '' : value)
      .normalize('NFC')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/[‪-‮⁦-⁩]/g, '');
    if (!multiline) v = v.replace(/[\r\n\t]+/g, ' ');
    else v = v.replace(/\r\n?/g, '\n');
    return v.trim().slice(0, max);
  };

  /* ------------------------------------------------------------------ */
  /* Email links: address is assembled at runtime so scrapers can't read */
  /* it from the HTML source.                                            */
  /* ------------------------------------------------------------------ */

  document.querySelectorAll('a[data-email]').forEach((a) => {
    a.setAttribute('href', 'mailto:' + EMAIL);
  });

  /* ------------------------------------------------------------------ */
  /* Footer year                                                         */
  /* ------------------------------------------------------------------ */

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());


  /* ------------------------------------------------------------------ */
  /* Public GitHub projects                                               */
  /* ------------------------------------------------------------------ */

  const githubProjects = document.getElementById('github-projects');
  const githubProjectStatus = document.getElementById('github-project-status');

  const renderGithubProject = (repo, index) => {
    const palettes = [
      'bg-[#e6f6f2]',
      'bg-[#e2f1ff]',
      'bg-[#f0e8f5]',
      'bg-[#fff4df]',
      'bg-[#ffe5ef]',
    ];
    const card = document.createElement('article');
    card.className = 'rounded-[24px] ' + palettes[index % palettes.length] + ' p-8 md:p-10 transition hover:-translate-y-2';

    const label = document.createElement('p');
    label.className = 'font-hand text-3xl text-[#754c6d]';
    label.textContent = repo.language || 'GitHub project';

    const heading = document.createElement('h3');
    heading.className = 'mt-3 text-3xl font-bold text-[#182033]';
    heading.textContent = repo.name;

    const description = document.createElement('p');
    description.className = 'mt-4 leading-7 text-gray-600';
    description.textContent = repo.description || (repo.size === 0
      ? 'This public repository is currently empty or has no tracked files.'
      : 'Explore the source code, project structure and development history on GitHub.');

    const tags = document.createElement('div');
    tags.className = 'mt-6 flex flex-wrap gap-2';
    const tagNames = [...new Set([repo.language, ...(Array.isArray(repo.topics) ? repo.topics : [])].filter(Boolean))].slice(0, 4);
    tagNames.forEach((name) => {
      const tag = document.createElement('span');
      tag.className = 'rounded-full bg-white px-3 py-1.5 text-sm';
      tag.textContent = name;
      tags.appendChild(tag);
    });

    const link = document.createElement('a');
    link.href = repo.html_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'mt-7 inline-block font-semibold text-[#754c6d] hover:underline';
    link.textContent = 'View project on GitHub →';

    card.append(label, heading, description, tags, link);
    return card;
  };

  const loadGithubProjects = async () => {
    if (!githubProjects) return;
    try {
      const response = await fetch('https://api.github.com/users/Aish-369/repos?type=public&sort=updated&direction=desc&per_page=100', {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'force-cache',
      });
      if (!response.ok) throw new Error('GitHub returned ' + response.status);
      const repositories = await response.json();
      if (!Array.isArray(repositories)) throw new Error('Unexpected GitHub response');

      const publicProjects = repositories
        .filter((repo) => repo && repo.name !== 'Aishwarya_Portfolio_website-' && repo.name !== 'SoulTalk---AI-Based-Mental-Health-Support-Chatbot' && repo.archived !== true
          && typeof repo.html_url === 'string' && repo.html_url.startsWith('https://github.com/Aish-369/'))
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

      githubProjects.replaceChildren();
      publicProjects.forEach((repo, index) => {
        githubProjects.appendChild(renderGithubProject(repo, index));
      });

      if (githubProjectStatus) {
        githubProjectStatus.textContent = 'Showing ' + publicProjects.length + ' additional public GitHub projects.';
      }
      if (publicProjects.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'rounded-[24px] bg-[#e6f6f2] p-8 leading-7 text-gray-600';
        empty.textContent = 'No public repositories were found.';
        githubProjects.appendChild(empty);
      }
    } catch (error) {
      const message = document.createElement('article');
      message.className = 'rounded-[24px] bg-[#e6f6f2] p-8 md:p-10';
      const heading = document.createElement('h3');
      heading.className = 'text-3xl font-bold text-[#182033]';
      heading.textContent = 'Explore my GitHub';
      const description = document.createElement('p');
      description.className = 'mt-4 leading-7 text-gray-600';
      description.textContent = 'Projects could not be loaded automatically right now. Visit my GitHub profile to see all public repositories.';
      const link = document.createElement('a');
      link.href = 'https://github.com/Aish-369?tab=repositories';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'mt-7 inline-block font-semibold text-[#754c6d] hover:underline';
      link.textContent = 'View all repositories →';
      message.append(heading, description, link);
      githubProjects.replaceChildren(message);
      if (githubProjectStatus) githubProjectStatus.textContent = 'Could not load GitHub projects. A profile link is available.';
    }
  };

  loadGithubProjects();

  /* ------------------------------------------------------------------ */
  /* Contact form                                                        */
  /* ------------------------------------------------------------------ */

  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  if (!form || !statusEl) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  let lastSent = 0;
  let sending = false;

  const STATUS_CLASS = {
    ok: 'mt-4 text-center text-sm font-semibold text-green-700',
    error: 'mt-4 text-center text-sm font-semibold text-red-700',
  };

  const showStatus = (type, text) => {
    statusEl.textContent = text; // textContent only: never innerHTML
    statusEl.className = STATUS_CLASS[type];
  };

  const setBusy = (busy) => {
    sending = busy;
    if (submitBtn) submitBtn.disabled = busy;
    form.setAttribute('aria-busy', busy ? 'true' : 'false');
  };

  const readForm = () => {
    const fd = new FormData(form);
    const project = clean(fd.get('project'), 20);
    return {
      name: clean(fd.get('name'), LIMITS.name),
      email: clean(fd.get('email'), LIMITS.email),
      project: Object.prototype.hasOwnProperty.call(PROJECT_LABELS, project) ? project : '',
      message: clean(fd.get('message'), LIMITS.message, true),
      honeypot: clean(fd.get('website'), 200),
    };
  };

  const validate = (d) => {
    if (!d.name) return 'Please enter your name.';
    if (!d.email || !EMAIL_RE.test(d.email)) return 'Please enter a valid email address.';
    if (!d.message) return 'Please write a short message.';
    return '';
  };

  const sendViaEndpoint = async (d) => {
    const url = new URL(FORM_ENDPOINT);
    if (url.protocol !== 'https:') throw new Error('Form endpoint must use https');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url.href, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: d.name,
          email: d.email,
          project: PROJECT_LABELS[d.project] || 'Not specified',
          message: d.message,
        }),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('Request failed: ' + res.status);
    } finally {
      clearTimeout(timer);
    }
  };

  const sendViaMailto = (d) => {
    const subject = 'Portfolio message from ' + d.name;
    const body =
      d.message +
      '\n\n---\nName: ' + d.name +
      '\nEmail: ' + d.email +
      '\nLooking for: ' + (PROJECT_LABELS[d.project] || 'Not specified');
    window.location.href =
      'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;

    const data = readForm();

    // Honeypot: real people never see this field. Pretend success, send nothing.
    if (data.honeypot) {
      form.reset();
      showStatus('ok', 'Thanks! Your message has been sent.');
      return;
    }

    const problem = validate(data);
    if (problem) {
      showStatus('error', problem);
      return;
    }

    const wait = COOLDOWN_MS - (Date.now() - lastSent);
    if (wait > 0) {
      showStatus('error', 'Please wait ' + Math.ceil(wait / 1000) + ' seconds before sending another message.');
      return;
    }

    setBusy(true);
    try {
      if (FORM_ENDPOINT) {
        await sendViaEndpoint(data);
        lastSent = Date.now();
        form.reset();
        showStatus('ok', 'Thanks! Your message has been sent.');
      } else {
        sendViaMailto(data);
        lastSent = Date.now();
        showStatus('ok', 'Opening your email app to send the message…');
      }
    } catch (err) {
      showStatus('error', 'Sorry, something went wrong. Please email me directly instead.');
    } finally {
      setBusy(false);
    }
  });
})();

import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

// Runs the existing Spring Boot JAR with an isolated in-memory test database.
// No backend source, database installation, user data or environment file is changed.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jar = resolve(root, '../backend/target/backend-0.0.1-SNAPSHOT.jar');
const h2 =
  process.env.H2_JAR ||
  resolve(
    process.env.USERPROFILE || process.env.HOME,
    '.m2/repository/com/h2database/h2/2.5.252/h2-2.5.252.jar',
  );
const chrome = process.env.BROWSER_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!existsSync(jar) || !existsSync(h2) || !existsSync(chrome))
  throw new Error(
    'Prérequis manquant : JAR Spring Boot existant, pilote H2 local ou navigateur Chrome. Voir README.',
  );
const artifacts = resolve(root, '.cache/live');
mkdirSync(artifacts, { recursive: true });
const backendOrigin = 'http://127.0.0.1:18080';
const frontendOrigin = 'http://127.0.0.1:5174';
const password = randomBytes(24).toString('base64url');
const adminEmail = `admin-${randomUUID()}@example.invalid`;
const backendLogs = [];
const frontendLogs = [];
let browser;
const results = [];
const childEnvironment = {
  ...process.env,
  SPRING_PROFILES_ACTIVE: 'test',
  TEST_JWT_SECRET: randomBytes(32).toString('base64'),
  APP_JWT_SECRET: randomBytes(32).toString('base64'),
  SERVER_PORT: '18080',
  APP_ADMIN_EMAIL: adminEmail,
  APP_ADMIN_PASSWORD: password,
  APP_STORAGE_TYPE: 'local',
  APP_STORAGE_LOCAL_PATH: resolve(artifacts, 'resumes'),
  APP_CORS_ALLOWED_ORIGINS: frontendOrigin,
};
const backend = spawn(
  'java',
  [`-Dloader.path=${h2}`, '-cp', jar, 'org.springframework.boot.loader.launch.PropertiesLauncher'],
  { cwd: root, env: childEnvironment, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
);
backend.stdout.on('data', (data) => backendLogs.push(data.toString()));
backend.stderr.on('data', (data) => backendLogs.push(data.toString()));
const frontend = spawn(
  process.execPath,
  [
    resolve(root, 'node_modules/vite/bin/vite.js'),
    '--host',
    '127.0.0.1',
    '--port',
    '5174',
    '--strictPort',
    '--bypass-lock',
  ],
  {
    cwd: root,
    env: { ...process.env, VITE_API_BASE_URL: `${backendOrigin}/api` },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
frontend.stdout.on('data', (data) => frontendLogs.push(data.toString()));
frontend.stderr.on('data', (data) => frontendLogs.push(data.toString()));
async function waitReady(url, child, log) {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null)
      throw new Error(`Le serveur s’est arrêté avant de démarrer. ${log.join('').slice(-3000)}`);
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      /* Startup polling. */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Démarrage trop long : ${url}`);
}
async function api(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${backendOrigin}/api${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`API ${method} ${path}: HTTP ${response.status}`);
  return response.status === 204 ? null : response.json();
}
async function check(name, run) {
  await run();
  results.push({ name, status: 'passed' });
  console.log(`OK ${name}`);
}
async function createPdf() {
  const document = await browser.newPage();
  try {
    await document.setContent(`<!doctype html><html lang="fr"><meta charset="utf-8">
      <title>CV fictif de démonstration</title>
      <style>body{font:14px Arial,sans-serif;color:#302c2a;padding:32px;line-height:1.7}h1{color:#73263b}h2{margin-top:28px}a{color:#73263b}</style>
      <h1>Étudiant de démonstration</h1>
      <p>CV fictif pour tester l’import sur PFE Campus.</p>
      <p><a href="mailto:cv@example.invalid">cv@example.invalid</a><br>
      <a href="https://portfolio.example.invalid">Portfolio de démonstration</a><br>
      <a href="tel:+212600000000">Téléphone fictif : +212 600 000 000</a></p>
      <h2>Projet de fin d’études</h2><p>Développement d’une application web avec Java, Spring Boot et React.</p>
      <h2>Compétences</h2><p>API REST, TypeScript, MySQL, Git et tests automatisés.</p>
      <h2>Formation</h2><p>Cycle ingénieur en informatique — établissement fictif.</p></html>`);
    return await document.pdf({
      format: 'A4',
      path: resolve(artifacts, 'cv-liens-demonstration.pdf'),
    });
  } finally {
    await document.close();
  }
}
async function login(page, email) {
  await page.goto(`${frontendOrigin}/connexion`);
  await page.getByLabel(/^Adresse e-mail/).fill(email);
  await page.getByLabel(/^Mot de passe/).fill(password);
  await page.getByRole('button', { name: /Se connecter/ }).click();
  await expect(page.getByRole('heading', { name: /Bonjour,/ })).toBeVisible();
}
async function clickNav(page, name) {
  const open = page.getByRole('button', { name: 'Ouvrir le menu' });
  if (await open.isVisible()) await open.click();
  await page
    .getByRole('navigation', { name: 'Navigation de l’espace' })
    .getByRole('link', { name, exact: true })
    .click();
}
async function confirm(page) {
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmer', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
try {
  await Promise.all([
    waitReady(`${backendOrigin}/actuator/health`, backend, backendLogs),
    waitReady(frontendOrigin, frontend, frontendLogs),
  ]);
  browser = await chromium.launch({ headless: true, executablePath: chrome });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await check('Accueil desktop et mobile sans débordement horizontal', async () => {
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(frontendOrigin);
      await expect(page.getByRole('heading', { name: /Votre PFE.*prend forme/ })).toBeVisible();
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth))
        throw new Error(`Débordement à ${width}px`);
      await page.screenshot({ path: resolve(artifacts, `accueil-${width}.png`), fullPage: true });
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
  });
  const studentEmail = `student-${randomUUID()}@example.invalid`;
  const companyEmail = `company-${randomUUID()}@example.invalid`;
  const supervisorEmail = `supervisor-${randomUUID()}@example.invalid`;
  await check('Inscription étudiant par le formulaire React', async () => {
    await page.goto(`${frontendOrigin}/inscription/etudiant`);
    await page.getByLabel(/^Nom complet/).fill('Étudiant de vérification');
    await page.getByLabel(/^Adresse e-mail/).fill(studentEmail);
    await page.getByLabel(/^Mot de passe/).fill(password);
    await page.getByLabel(/^Confirmer le mot de passe/).fill(password);
    await page.getByRole('button', { name: /Créer mon compte/ }).click();
    await expect(
      page.getByRole('heading', { name: 'Votre prochain chapitre se prépare.' }),
    ).toBeVisible();
  });
  const company = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Entreprise de vérification', email: companyEmail, password, role: 'COMPANY' },
  });
  const administrator = await api('/auth/login', {
    method: 'POST',
    body: { email: adminEmail, password },
  });
  const token = administrator.accessToken;
  const directory = await api('/admin/users', { token });
  const student = directory.content.find((u) => u.email === studentEmail);
  await check('Connexion ADMIN et validation réelle des deux comptes', async () => {
    await login(page, adminEmail);
    for (const id of [student.id, company.id]) {
      await clickNav(page, 'Utilisateurs');
      await page
        .getByRole('link', {
          name: `Consulter le compte de ${id === student.id ? 'Étudiant' : 'Entreprise'} de vérification`,
        })
        .click();
      await page.getByRole('button', { name: 'Valider le compte', exact: true }).click();
      await confirm(page);
      await expect(page.getByText('Actif', { exact: true }).first()).toBeVisible();
    }
  });
  await check('Création du compte encadrant par le formulaire ADMIN', async () => {
    await clickNav(page, 'Encadrants');
    await page.getByRole('link', { name: 'Créer un encadrant', exact: true }).click();
    await page.getByLabel(/^Nom complet/).fill('Encadrant de vérification');
    await page.getByLabel(/^Adresse e-mail/).fill(supervisorEmail);
    await page.getByLabel(/^Mot de passe initial/).fill(password);
    await page.getByLabel(/^Confirmer le mot de passe/).fill(password);
    await page.getByRole('button', { name: 'Créer le compte encadrant', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Encadrant de vérification', exact: true }),
    ).toBeVisible();
  });
  await check('Déconnexion et connexion entreprise', async () => {
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await login(page, companyEmail);
  });
  let offerId;
  await check('Création d’une offre et mise en attente de validation', async () => {
    await clickNav(page, 'Mes offres de stage');
    await page.getByRole('link', { name: 'Créer une offre', exact: true }).click();
    await page.getByLabel(/^Intitulé du stage/).fill('Stage PFE — vérification complète');
    await page.getByLabel(/^Lieu du stage/).fill('Ville fictive');
    await page.getByLabel(/^Spécialisation recherchée/).fill('Java');
    await page.getByLabel(/^Date limite de candidature/).fill('2099-12-31');
    await page
      .getByLabel(/^Description du stage/)
      .fill(
        'Offre fictive créée exclusivement pour la vérification de l’intégration React et Spring Boot.',
      );
    await page.getByRole('button', { name: /Soumettre à la validation/ }).click();
    await expect(
      page.getByRole('heading', { name: 'Stage PFE — vérification complète' }),
    ).toBeVisible();
    offerId = Number(new URL(page.url()).pathname.split('/').pop());
  });
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await login(page, adminEmail);
  await check('Publication de l’offre via la modération ADMIN', async () => {
    await clickNav(page, 'Offres de stage');
    await page
      .getByRole('heading', { name: 'Stage PFE — vérification complète' })
      .getByRole('link')
      .click();
    await page.getByRole('button', { name: 'Valider et publier' }).click();
    await confirm(page);
    await expect(page.getByText('Publiée', { exact: true })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await login(page, studentEmail);
  await check('Dépôt et téléchargement privés du CV PDF', async () => {
    await clickNav(page, 'Mon CV');
    await page
      .getByLabel('Choisir un CV PDF')
      .setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: await createPdf() });
    await page.getByRole('button', { name: 'Enregistrer mon CV', exact: true }).click();
    await expect(page.getByText('cv.pdf', { exact: true })).toBeVisible();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Télécharger', exact: true }).click();
    await downloaded;
  });
  await check('Recherche d’offre et dépôt de candidature', async () => {
    await clickNav(page, 'Explorer les offres');
    await page.getByLabel('Rechercher une offre').fill('vérification');
    await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
    await page
      .getByRole('heading', { name: 'Stage PFE — vérification complète' })
      .getByRole('link')
      .click();
    await page.getByLabel(/^Votre motivation/).fill('Motivation fictive de vérification.');
    await page.getByRole('button', { name: /Envoyer ma candidature/ }).click();
    await expect(
      page.getByRole('heading', { name: 'Mes candidatures', exact: true }),
    ).toBeVisible();
  });
  await check('Protection des routes de rôle et expiration au rechargement', async () => {
    await page.evaluate(() => {
      history.pushState({}, '', '/admin/utilisateurs');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(
      page.getByRole('heading', { name: 'Cet espace n’est pas accessible.' }),
    ).toBeVisible();
    await page.reload();
    await page.goto(`${frontendOrigin}/etudiant`);
    await expect(page.getByRole('heading', { name: 'Heureux de vous retrouver.' })).toBeVisible();
  });
  await login(page, companyEmail);
  await check('Consultation et acceptation d’une candidature entreprise', async () => {
    await clickNav(page, 'Candidatures reçues');
    await page.getByRole('link', { name: /Consulter la candidature/ }).click();
    await page.getByRole('button', { name: 'Accepter la candidature', exact: true }).click();
    await confirm(page);
    await expect(page.getByText('Acceptée', { exact: true })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await login(page, adminEmail);
  await check('Affectation réelle d’un encadrant au stage créé', async () => {
    await clickNav(page, 'Stages & affectations');
    await page.getByRole('link', { name: /Consulter le stage/ }).click();
    await page
      .getByLabel('Encadrant actif')
      .selectOption({ label: `Encadrant de vérification — ${supervisorEmail}` });
    await page.getByRole('button', { name: 'Affecter cet encadrant', exact: true }).click();
    await confirm(page);
    await expect(
      page.getByText('Encadrant de vérification', { exact: true }).first(),
    ).toBeVisible();
  });
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await login(page, supervisorEmail);
  await check('Suivi encadrant : étudiant affecté, observation et avancement', async () => {
    await clickNav(page, 'Mes étudiants');
    await page
      .getByRole('link', { name: 'Consulter le parcours de Étudiant de vérification' })
      .click();
    await page.getByRole('link', { name: /Consulter le suivi/ }).click();
    await page
      .getByLabel(/^Votre observation/)
      .fill('Observation de vérification : le projet progresse.');
    await page.getByRole('button', { name: 'Enregistrer l’observation', exact: true }).click();
    await expect(
      page.getByText('Observation de vérification : le projet progresse.', { exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Démarrer le stage', exact: true }).click();
    await confirm(page);
    await expect(page.getByText('En cours', { exact: true }).first()).toBeVisible();
  });
  await check('Navigation mobile de l’espace connecté', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
    await page
      .getByRole('navigation', { name: 'Navigation de l’espace' })
      .getByRole('link', { name: 'Vue d’ensemble', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Bonjour, Encadrant de vérification.' }),
    ).toBeVisible();
    await expect
      .poll(() => page.locator('.sidebar').evaluate((node) => node.getBoundingClientRect().right))
      .toBeLessThanOrEqual(0);
    await page.waitForLoadState('networkidle');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      throw new Error('Débordement mobile du tableau de bord');
    await page.screenshot({ path: resolve(artifacts, 'espace-mobile.png'), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: resolve(artifacts, 'espace-encadrant.png'), fullPage: true });
  });
  await check('Aucune erreur JavaScript navigateur', async () => {
    if (pageErrors.length) throw new Error(pageErrors.join('; '));
  });
  writeFileSync(
    resolve(artifacts, 'report.json'),
    JSON.stringify(
      {
        backend: 'Spring Boot 4.2.1 réel, profil test H2 isolé',
        frontend: frontendOrigin,
        date: new Date().toISOString(),
        results,
        offerId,
      },
      null,
      2,
    ),
  );
  console.log(`Vérification réelle réussie : ${results.length} scénarios.`);
} catch (error) {
  writeFileSync(
    resolve(artifacts, 'report.json'),
    JSON.stringify({ results, error: error.message }, null, 2),
  );
  console.error(error.message);
  if (browser) {
    for (const ctx of browser.contexts())
      for (const page of ctx.pages())
        await page
          .screenshot({ path: resolve(artifacts, 'failure.png'), fullPage: true })
          .catch(() => {});
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  backend.kill();
  frontend.kill();
}

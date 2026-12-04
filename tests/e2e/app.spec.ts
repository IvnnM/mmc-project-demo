import { expect, test, type Page } from '@playwright/test';
import QRCode from 'qrcode';

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nWQAAAAASUVORK5CYII=';

async function login(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'pgd:seed:v1:baseline',
      JSON.stringify({
        projects: [],
        packages: [],
        items: [],
        deliveries: [],
        stockTransactions: [],
      }),
    );
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
}

async function createProject(page: Page) {
  await page.getByTestId('add-project').click();
  const dialog = page.getByRole('dialog', { name: 'Add Project' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Reference No.').fill('REF-E2E-001');
  await dialog.getByLabel('Project Name').fill('E2E Road Project');
  await dialog.getByLabel('Agency').fill('DPWH');
  await dialog.getByLabel('Contract Amount').fill('1000000');
  await dialog.getByLabel('Approved Budget for the Contract (ABC)').fill('900000');
  await dialog.getByLabel('Start Date').fill('2026-01-01');
  await dialog.getByLabel('End Date').fill('2026-12-31');
  await dialog.getByTestId('save-project').click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText('REF-E2E-001', { exact: true })).toBeVisible();
}

async function openPackages(page: Page) {
  await page
    .getByTestId('project-row-1')
    .getByRole('link', { name: 'Packages' })
    .click();
  await expect(page.getByRole('heading', { name: 'Packages & Items' })).toBeVisible();
}

async function createPackageAndItem(page: Page) {
  await page.getByTestId('add-package').click();
  const dialog = page.getByRole('dialog', { name: 'Add Package' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Package Number').fill('1');
  await dialog.getByLabel('Width').fill('10');
  await dialog.getByLabel('Height').fill('10');
  await dialog.getByLabel('Length').fill('10');
  await dialog.getByTestId('save-package').click();
  await expect(dialog).toBeHidden();

  const packageRow = page.getByTestId('package-row-1');
  await expect(packageRow).toBeVisible();
  await packageRow.getByRole('button', { name: 'View' }).click();

  await page.getByLabel('Item Name').fill('Cement');
  await page.getByLabel('Unit', { exact: true }).fill('bags');
  await page.getByLabel('Qty / Package', { exact: true }).fill('100');
  await page.getByLabel('Unit Cost', { exact: true }).fill('250');
  await page.getByTestId('save-item').click();

  await expect(page.getByText('Cement', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Package QR' })).toBeVisible();
}

async function createProjectWithInventory(page: Page) {
  await login(page);
  await createProject(page);
  await openPackages(page);
  await createPackageAndItem(page);
}

async function recordStockIn(page: Page, packageCount: string, reference: string) {
  await page.getByRole('link', { name: 'Scan Package' }).click();
  await expect(page.getByRole('heading', { name: 'Scan Package QR' })).toBeVisible();

  await page.getByTestId('manual-package-input').fill('1');
  await page.getByTestId('load-package').click();
  await expect(page.getByRole('heading', { name: 'Package #1' })).toBeVisible();

  await page.getByTestId('stock-type').selectOption('IN');
  await page.getByTestId('stock-package-count').fill(packageCount);
  await page.getByTestId('stock-reference').fill(reference);
  await page.getByTestId('record-stock').click();
  await expect(page.getByText(/Stock in recorded for/)).toBeVisible();
}

test('closing a form keeps its draft until it is saved or discarded', async ({ page }) => {
  await login(page);

  await page.getByTestId('add-project').click();
  let dialog = page.getByRole('dialog', { name: 'Add Project' });
  await dialog.getByLabel('Reference No.').fill('REF-DRAFT-001');
  await dialog.getByLabel('Project Name').fill('Draft Project');
  await dialog.locator('.modal-footer').getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();

  await page.getByTestId('add-project').click();
  dialog = page.getByRole('dialog', { name: 'Add Project' });
  await expect(dialog.getByText('Unsaved draft restored.', { exact: false })).toBeVisible();
  await expect(dialog.getByLabel('Reference No.')).toHaveValue('REF-DRAFT-001');
  await expect(dialog.getByLabel('Project Name')).toHaveValue('Draft Project');
  await dialog.getByRole('button', { name: 'Discard' }).click();
  await expect(dialog).toBeHidden();

  await page.getByTestId('add-project').click();
  dialog = page.getByRole('dialog', { name: 'Add Project' });
  await expect(dialog.getByLabel('Reference No.')).toHaveValue('');
  await expect(dialog.getByLabel('Project Name')).toHaveValue('');
  await dialog.locator('.modal-footer').getByRole('button', { name: 'Close' }).click();

  await createProject(page);
  await openPackages(page);

  await page.getByTestId('add-package').click();
  let packageDialog = page.getByRole('dialog', { name: 'Add Package' });
  await packageDialog.getByLabel('Package Number').fill('9');
  await packageDialog.getByLabel('Width').fill('3');
  await packageDialog.locator('.modal-footer').getByRole('button', { name: 'Close' }).click();
  await expect(packageDialog).toBeHidden();

  await page.getByTestId('add-package').click();
  packageDialog = page.getByRole('dialog', { name: 'Add Package' });
  await expect(packageDialog.getByText('Unsaved draft restored.', { exact: false })).toBeVisible();
  await expect(packageDialog.getByLabel('Package Number')).toHaveValue('9');
  await expect(packageDialog.getByLabel('Width')).toHaveValue('3');
  await packageDialog.getByRole('button', { name: 'Discard' }).click();
  await expect(packageDialog).toBeHidden();

  await createPackageAndItem(page);

  await page.getByLabel('Item Name').fill('Draft Item');
  await page.getByLabel('Unit', { exact: true }).fill('pcs');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByTestId('package-row-1').getByRole('button', { name: 'View' }).click();
  await expect(page.getByLabel('Item Name')).toHaveValue('Draft Item');
  await expect(page.getByText('Unsaved draft restored.', { exact: false })).toBeVisible();
  await page.locator('.alert').getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByLabel('Item Name')).toHaveValue('');

  await page.getByRole('link', { name: 'Deliveries' }).click();
  await page.getByTestId('add-delivery').click();
  let deliveryDialog = page.getByRole('dialog', { name: 'Add Delivery' });
  await deliveryDialog
    .getByLabel('Project')
    .selectOption({ label: 'REF-E2E-001 · E2E Road Project' });
  await deliveryDialog.getByLabel('Delivery No.').fill('DEL-DRAFT-001');
  await deliveryDialog.locator('.modal-footer').getByRole('button', { name: 'Close' }).click();
  await expect(deliveryDialog).toBeHidden();

  await page.getByTestId('add-delivery').click();
  deliveryDialog = page.getByRole('dialog', { name: 'Add Delivery' });
  await expect(
    deliveryDialog.getByText('Unsaved draft restored.', { exact: false }),
  ).toBeVisible();
  await expect(deliveryDialog.getByLabel('Delivery No.')).toHaveValue('DEL-DRAFT-001');
  await expect(deliveryDialog.getByLabel('Project')).toHaveValue('1');
  await deliveryDialog.getByRole('button', { name: 'Discard' }).click();
  await expect(deliveryDialog).toBeHidden();
});

test('logout warns before resetting user data and drafts', async ({ page }) => {
  await login(page);
  await createProject(page);

  await page.getByTestId('add-project').click();
  const draftDialog = page.getByRole('dialog', { name: 'Add Project' });
  await draftDialog.getByLabel('Reference No.').fill('DRAFT-ERASE-001');
  await draftDialog.locator('.modal-footer').getByRole('button', { name: 'Close' }).click();
  await expect(draftDialog).toBeHidden();

  await page.getByTestId('logout').click();
  let dialog = page.getByRole('dialog', { name: 'Logout and reset data?' });
  await expect(dialog.getByText(/permanently delete the changes/i)).toBeVisible();
  await expect(dialog.getByText(/initial demo data will be restored/i)).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep data' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('REF-E2E-001', { exact: true })).toBeVisible();

  await page.getByTestId('logout').click();
  dialog = page.getByRole('dialog', { name: 'Logout and reset data?' });
  await dialog.getByTestId('confirm-logout').click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

  expect(
    await page.evaluate(() => ({
      projects: JSON.parse(localStorage.getItem('pgd:v1:projects') ?? '[]'),
      drafts: Object.keys(localStorage).filter((key) =>
        key.startsWith('pgd:draft:v1:'),
      ),
    })),
  ).toEqual({ projects: [], drafts: [] });

  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('No projects found')).toBeVisible();
  await page.getByTestId('add-project').click();
  await expect(
    page.getByRole('dialog', { name: 'Add Project' }).getByLabel('Reference No.'),
  ).toHaveValue('');
});

test('initial demo data is restored after logout', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await expect(page.getByText('Bayanihan Elementary Supplies', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Valley Public School Infrastructure', { exact: true }),
  ).toBeVisible();

  await createProject(page);

  await page.getByTestId('logout').click();
  const dialog = page.getByRole('dialog', { name: 'Logout and reset data?' });
  await dialog.getByTestId('confirm-logout').click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await expect(page.getByText('Bayanihan Elementary Supplies', { exact: true })).toBeVisible();
  await expect(page.getByText('REF-E2E-001', { exact: true })).toHaveCount(0);
});

test('manual package entry uses the displayed package number', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

  await page.getByRole('link', { name: 'Scan Package' }).click();
  await page.getByTestId('manual-package-input').fill('201');
  await page.getByTestId('load-package').click();

  await expect(page.getByRole('heading', { name: 'Package #201' })).toBeVisible();
  await expect(page.getByRole('cell', { name: /Notebook/ })).toBeVisible();
});

test('add delivery uses per-package quantity and reports package shortages', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

  await page.getByRole('link', { name: 'Deliveries' }).click();
  await page.getByTestId('add-delivery').click();

  const dialog = page.getByRole('dialog', { name: 'Add Delivery' });
  await dialog
    .getByLabel('Project')
    .selectOption({ label: 'DEP-2024-032 · Pacyum Elementary Teaching Materials' });
  await dialog.getByRole('checkbox', { name: /Package #201/ }).check();

  const quantity = dialog.getByTestId('delivery-package-qty-7');
  await expect(quantity).toHaveValue('1');
  await quantity.fill('2');
  await dialog.getByTestId('save-delivery').click();

  await expect(
    dialog.getByText(
      'Insufficient stock for Package #201. Need 2 packages, only 0 available.',
    ),
  ).toBeVisible();
});

test('full flow: login, project, package, QR stock, delivery, and anonymous confirmation', async ({
  page,
  context,
}) => {
  await createProjectWithInventory(page);

  await recordStockIn(page, '2', 'DR-001');
  await expect(page.getByTestId('item-on-hand-1')).toHaveText('200');

  await page.getByRole('link', { name: 'Deliveries' }).click();
  await expect(page.getByRole('heading', { name: 'Deliveries' })).toBeVisible();

  await page.getByTestId('add-delivery').click();
  const dialog = page.getByRole('dialog', { name: 'Add Delivery' });
  await expect(dialog).toBeVisible();

  await dialog
    .getByLabel('Project')
    .selectOption({ label: 'REF-E2E-001 · E2E Road Project' });
  await dialog.locator('input[type="checkbox"]').first().check();
  await dialog.getByTestId('save-delivery').click();
  await expect(dialog).toBeHidden();

  const deliveryRow = page.getByTestId('delivery-row-1');
  await expect(deliveryRow).toBeVisible();
  await deliveryRow.getByRole('button', { name: 'QR' }).click();

  const confirmationUrl = await page
    .getByRole('link', { name: /Open confirmation page/ })
    .getAttribute('href');
  if (!confirmationUrl) throw new Error('Confirmation URL was not rendered.');

  await page.evaluate(() => localStorage.removeItem('pgd:v1:session'));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

  const confirmationPage = await context.newPage();
  await confirmationPage.goto(confirmationUrl);
  await expect(
    confirmationPage.getByRole('heading', { name: 'Delivery Tracking' }),
  ).toBeVisible();
  expect(
    await confirmationPage.evaluate(() => localStorage.getItem('pgd:v1:session')),
  ).toBeNull();

  await confirmationPage.getByTestId('submit-confirmation').click();
  await expect(
    confirmationPage.getByText('At Warehouse', { exact: true }),
  ).toBeVisible();

  await confirmationPage.getByTestId('submit-confirmation').click();
  await expect(
    confirmationPage.getByText('Out for Delivery', { exact: true }),
  ).toBeVisible();

  await confirmationPage.getByTestId('confirmation-photo').setInputFiles({
    name: 'proof.png',
    mimeType: 'image/png',
    buffer: Buffer.from(PNG_BASE64, 'base64'),
  });
  await confirmationPage.getByTestId('submit-confirmation').click();

  await expect(
    confirmationPage.getByText('Delivery confirmed', { exact: true }),
  ).toBeVisible();
  await expect(confirmationPage.getByText('Confirmed', { exact: true })).toBeVisible();
  await confirmationPage.close();

  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await page.getByRole('link', { name: 'Deliveries' }).click();
  await expect(page.getByTestId('delivery-row-1').locator('select')).toHaveValue(
    'Confirmed',
  );

  await page.getByRole('link', { name: 'Scan Package' }).click();
  await page.getByTestId('manual-package-input').fill('1');
  await page.getByTestId('load-package').click();
  await expect(page.getByRole('heading', { name: 'Package #1' })).toBeVisible();
  await expect(page.getByTestId('item-on-hand-1')).toHaveText('100');
});

test('manual package number lookup records stock in, stock out, and rejects overdraw', async ({
  page,
}) => {
  await createProjectWithInventory(page);
  await recordStockIn(page, '2', 'DR-1');
  await expect(page.getByTestId('item-on-hand-1')).toHaveText('200');

  await page.getByTestId('stock-type').selectOption('OUT');
  await page.getByTestId('stock-package-count').fill('1');
  await page.getByTestId('stock-reference').fill('REQ-1');
  await page.getByTestId('record-stock').click();

  await expect(page.getByText(/Stock out recorded for 1 package/)).toBeVisible();
  await expect(page.getByTestId('item-on-hand-1')).toHaveText('100');

  await page.getByTestId('stock-package-count').fill('9999');
  await page.getByTestId('record-stock').click();

  await expect(page.getByText(/Insufficient stock/)).toBeVisible();
  await expect(page.getByTestId('item-on-hand-1')).toHaveText('100');
});

test('Viewer is read-only, persists after refresh, and write routes are guarded', async ({
  page,
}) => {
  await login(page);

  await page.getByTestId('role-switch').selectOption('Viewer');
  await expect(page.getByText('Read-only', { exact: true }).first()).toBeVisible();
  await expect(page.getByTestId('add-project')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Scan Package' })).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId('role-switch')).toHaveValue('Viewer');
  await expect(page.getByText('Read-only', { exact: true }).first()).toBeVisible();

  await page.goto('/#/scan');
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

  await page.goto('/#/confirm');
  await expect(
    page.getByRole('heading', { name: 'Invalid or missing confirmation link' }),
  ).toBeVisible();

  await page.goto('/#/confirm?deliveryId=999&token=bad');
  await expect(
    page.getByRole('heading', { name: 'Invalid or missing confirmation link' }),
  ).toBeVisible();
});

test('upload QR image loads package and records stock in', async ({ page }) => {
  await createProjectWithInventory(page);

  const qrDataUrl = await QRCode.toDataURL('PKG-1');
  const base64 = qrDataUrl.split(',')[1];
  const buffer = Buffer.from(base64, 'base64');

  await page.getByRole('link', { name: 'Scan Package' }).click();
  await expect(page.getByRole('heading', { name: 'Scan Package QR' })).toBeVisible();

  await page.getByTestId('upload-qr-file').setInputFiles({
    name: 'package-qr.png',
    mimeType: 'image/png',
    buffer,
  });

  await expect(page.getByRole('heading', { name: 'Package #1' })).toBeVisible();
  await expect(page.getByRole('cell', { name: /Cement/ })).toBeVisible();

  await page.getByTestId('stock-type').selectOption('IN');
  await page.getByTestId('stock-package-count').fill('2');
  await page.getByTestId('stock-reference').fill('UPLOAD-1');
  await page.getByTestId('record-stock').click();
  await expect(page.getByText(/Stock in recorded for/)).toBeVisible();
  await expect(page.getByTestId('item-on-hand-1')).toHaveText('200');
});

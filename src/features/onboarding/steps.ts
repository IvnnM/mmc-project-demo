export interface TourStep {
  selector: string;
  title: string;
  description: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export function getSteps(route: string): TourStep[] {
  const m = route.match(/^\/projects\/([^/]+)\/overview$/);
  if (m) {
    const id = m[1];
    return [
      { selector: `a[href="#/projects/${id}/packages"]`, title: 'Packages', description: 'View and manage a project\'s packages.', placement: 'bottom' },
      { selector: 'a.btn-outline-primary[href="#/deliveries"]', title: 'Deliveries', description: 'Track deliveries across projects.', placement: 'bottom' },
      { selector: '[data-testid="overview-progress"]', title: 'Delivery progress', description: 'See overall delivery completion at a glance.', placement: 'bottom' },
    ];
  }
  const mp = route.match(/^\/projects\/([^/]+)\/packages$/);
  if (mp) {
    return [
      { selector: '[data-testid="add-package"]', title: 'Add Package', description: 'Create a package to group items.', placement: 'bottom' },
      { selector: '[data-testid^="package-row-"] button', title: 'View a package', description: 'Open a package to see its QR code and items.', placement: 'right' },
      { selector: '[data-testid="save-item"]', title: 'Add Item', description: 'Add items to the selected package.', placement: 'bottom' },
      { selector: 'a[download]', title: 'Download QR', description: 'Download the package QR code.', placement: 'bottom' },
    ];
  }
  if (route === '/projects') {
    return [
      { selector: '[data-testid="add-project"]', title: 'Add Project', description: 'Create your first procurement project.', placement: 'bottom' },
      { selector: '#project-search', title: 'Search', description: 'Filter projects by reference, name, or agency.', placement: 'bottom' },
      { selector: '[data-testid^="project-row-"] .btn-outline-primary', title: 'Open a project', description: 'Tap Overview to see a project\'s packages and deliveries.', placement: 'right' },
    ];
  }
  if (route === '/deliveries') {
    return [
      { selector: '[data-testid="add-delivery"]', title: 'Add Delivery', description: 'Create a delivery record.', placement: 'bottom' },
      { selector: '[data-testid^="delivery-row-"] button', title: 'View delivery QR', description: 'Open a delivery to see its confirmation QR and link.', placement: 'right' },
    ];
  }
  if (route === '/scan') {
    return [
      { selector: '[data-testid="scanner-start"]', title: 'Start scanner', description: 'Scan a package QR code with your camera.', placement: 'bottom' },
      { selector: '[data-testid="upload-qr-image"]', title: 'Upload QR', description: 'Upload an image containing a QR code.', placement: 'bottom' },
      { selector: '[data-testid="manual-package-input"]', title: 'Manual entry', description: 'Enter a package code manually.', placement: 'bottom' },
      { selector: '[data-testid="record-stock"]', title: 'Record stock', description: 'Record stock movement for the loaded package.', placement: 'bottom' },
    ];
  }
  return [];

}

export function isTourRoute(route: string) {
  return getSteps(route).length > 0;
}

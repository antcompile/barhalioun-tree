export interface SiteMenuItem {
  label: string;
  handler: string;
}

export const SITE_MENU_GROUPS: SiteMenuItem[][] = [
  [
    { label: 'Update the website now', handler: 'menuUpdateWebsite' },
    { label: 'Set the website token', handler: 'menuSetWebsiteToken' },
  ],
  [
    { label: 'Review suggestions', handler: 'menuReviewSuggestions' },
    { label: 'Undo last apply', handler: 'menuUndoLastApply' },
  ],
];

export const SITE_NOT_BUILT = 'This item belongs to the family website, which is not set up yet.';

export function siteOnChange_(_event: unknown): void {}

export function siteOnEdit_(_event: unknown): void {}

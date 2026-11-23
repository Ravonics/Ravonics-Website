/** Draft WCAG 2.1 A/AA conformance record for the public site (Ravonics/Ravonics-Website#11).
 * "Not Evaluated" marks criteria awaiting manual review; this draft uses it beyond VPAT's AAA-only
 * meaning on purpose, so that no criterion claims more than the evidence behind it. */
export type ConformanceLevel =
  'Supports' | 'Partially Supports' | 'Does Not Support' | 'Not Applicable' | 'Not Evaluated';

export interface ConformanceCriterion {
  id: string;
  name: string;
  level: 'A' | 'AA';
  conformance: ConformanceLevel;
  remarks: string;
}

export const acrEvaluatedOn = '2026-11-22';

export const acrCriteria: ConformanceCriterion[] = [
  {
    id: '1.1.1',
    name: 'Non-text Content',
    level: 'A',
    conformance: 'Supports',
    remarks:
      'Automated: axe image-alt, input-image-alt, svg-img-alt and role-img-alt pass on every published route. Manual review of alternative-text quality pending.'
  },
  {
    id: '1.2.1',
    name: 'Audio-only and Video-only (Prerecorded)',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks:
      'The home page overview video has an audio track; whether it needs a transcript is pending manual review.'
  },
  {
    id: '1.2.2',
    name: 'Captions (Prerecorded)',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks:
      'The home page overview video ships an English captions track (WebVTT). Caption accuracy review pending.'
  },
  {
    id: '1.2.3',
    name: 'Audio Description or Media Alternative (Prerecorded)',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Home page overview video: manual review pending.'
  },
  {
    id: '1.2.4',
    name: 'Captions (Live)',
    level: 'AA',
    conformance: 'Not Applicable',
    remarks: 'The site has no live audio or video.'
  },
  {
    id: '1.2.5',
    name: 'Audio Description (Prerecorded)',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Home page overview video: manual review pending.'
  },
  {
    id: '1.3.1',
    name: 'Info and Relationships',
    level: 'A',
    conformance: 'Supports',
    remarks:
      'Automated: axe list, listitem, definition-list, heading-order, label and table rules pass on every route; each route has one main landmark and one h1. Manual review pending.'
  },
  {
    id: '1.3.2',
    name: 'Meaningful Sequence',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '1.3.3',
    name: 'Sensory Characteristics',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '1.3.4',
    name: 'Orientation',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'No orientation lock is set in site CSS; manual verification pending.'
  },
  {
    id: '1.3.5',
    name: 'Identify Input Purpose',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks:
      'Automated: axe autocomplete-valid passes. Manual review of autocomplete coverage on the contact and RFP forms pending.'
  },
  {
    id: '1.4.1',
    name: 'Use of Color',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Automated: axe link-in-text-block passes. Manual review pending.'
  },
  {
    id: '1.4.2',
    name: 'Audio Control',
    level: 'A',
    conformance: 'Supports',
    remarks: 'The only media (home page overview video) never autoplays and has native player controls.'
  },
  {
    id: '1.4.3',
    name: 'Contrast (Minimum)',
    level: 'AA',
    conformance: 'Partially Supports',
    remarks:
      'Automated: axe color-contrast passes on every route except /company/about.html (fact labels) and the eight /reports/ pages (report cover and page numbers). A fix is in design review on issue #14.'
  },
  {
    id: '1.4.4',
    name: 'Resize Text',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '1.4.5',
    name: 'Images of Text',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '1.4.10',
    name: 'Reflow',
    level: 'AA',
    conformance: 'Partially Supports',
    remarks:
      'Automated: every route is loaded at 320 CSS pixels wide. Publication pages, contact, doing business, trust and this report reflow without sideways scrolling. 46 older template pages (capabilities, solutions, industries, most insights articles, the home and RFP pages) scroll sideways by 3 to 900 pixels because of template grid gutters, carousels and fixed-width galleries; a fix is planned.'
  },
  {
    id: '1.4.11',
    name: 'Non-text Contrast',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '1.4.12',
    name: 'Text Spacing',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '1.4.13',
    name: 'Content on Hover or Focus',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'The navigation mega menus open on click or keyboard; manual review pending.'
  },
  {
    id: '2.1.1',
    name: 'Keyboard',
    level: 'A',
    conformance: 'Supports',
    remarks:
      'Automated: on the home, contact, RFP, doing business, insights, trust and this report pages, the Tab key reaches every visible link, button and form field, and the publication mega menu opens from the keyboard. Manual review of the remaining pages pending.'
  },
  {
    id: '2.1.2',
    name: 'No Keyboard Trap',
    level: 'A',
    conformance: 'Supports',
    remarks:
      'Automated: on the same pages, focus moves past the last control and out of the page. Manual review of the home page overview video player pending.'
  },
  {
    id: '2.1.4',
    name: 'Character Key Shortcuts',
    level: 'A',
    conformance: 'Not Applicable',
    remarks: 'The site defines no single-character keyboard shortcuts.'
  },
  {
    id: '2.2.1',
    name: 'Timing Adjustable',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending, including the home page carousel.'
  },
  {
    id: '2.2.2',
    name: 'Pause, Stop, Hide',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks:
      'Manual review pending, including the home page carousel and animations; the site honors reduced-motion preferences.'
  },
  {
    id: '2.3.1',
    name: 'Three Flashes or Below Threshold',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '2.4.1',
    name: 'Bypass Blocks',
    level: 'A',
    conformance: 'Supports',
    remarks: 'Automated: axe bypass and region rules pass; every route has exactly one main landmark.'
  },
  {
    id: '2.4.2',
    name: 'Page Titled',
    level: 'A',
    conformance: 'Supports',
    remarks:
      'Automated: axe document-title passes and the route contract requires a non-empty title on every route.'
  },
  {
    id: '2.4.3',
    name: 'Focus Order',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '2.4.4',
    name: 'Link Purpose (In Context)',
    level: 'A',
    conformance: 'Supports',
    remarks: 'Automated: axe link-name passes on every route. Manual review of link text pending.'
  },
  {
    id: '2.4.5',
    name: 'Multiple Ways',
    level: 'AA',
    conformance: 'Supports',
    remarks:
      'Every page is reachable from the primary navigation, the visual sitemap (/sitemap.html) and the XML sitemap.'
  },
  {
    id: '2.4.6',
    name: 'Headings and Labels',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '2.4.7',
    name: 'Focus Visible',
    level: 'AA',
    conformance: 'Partially Supports',
    remarks:
      'Automated: the site header, navigation menus and form text fields show a focus indicator. Most in-page and footer links, and some buttons, show no visible change when focused, because the site stylesheet removes the link outline; a fix is planned.'
  },
  {
    id: '2.5.1',
    name: 'Pointer Gestures',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '2.5.2',
    name: 'Pointer Cancellation',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '2.5.3',
    name: 'Label in Name',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Automated: axe label-content-name-mismatch passes. Manual review pending.'
  },
  {
    id: '2.5.4',
    name: 'Motion Actuation',
    level: 'A',
    conformance: 'Not Applicable',
    remarks: 'No function is operated by device motion.'
  },
  {
    id: '3.1.1',
    name: 'Language of Page',
    level: 'A',
    conformance: 'Supports',
    remarks: 'Automated: axe html-has-lang and html-lang-valid pass on every route (lang="en").'
  },
  {
    id: '3.1.2',
    name: 'Language of Parts',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '3.2.1',
    name: 'On Focus',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '3.2.2',
    name: 'On Input',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '3.2.3',
    name: 'Consistent Navigation',
    level: 'AA',
    conformance: 'Supports',
    remarks: 'One shared site header and navigation is rendered on every route from a single source.'
  },
  {
    id: '3.2.4',
    name: 'Consistent Identification',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '3.3.1',
    name: 'Error Identification',
    level: 'A',
    conformance: 'Not Evaluated',
    remarks: 'Contact and RFP form error messages: manual review pending.'
  },
  {
    id: '3.3.2',
    name: 'Labels or Instructions',
    level: 'A',
    conformance: 'Supports',
    remarks:
      'Automated: axe label and select-name rules pass on the contact and RFP forms. Manual review pending.'
  },
  {
    id: '3.3.3',
    name: 'Error Suggestion',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Manual review pending.'
  },
  {
    id: '3.3.4',
    name: 'Error Prevention (Legal, Financial, Data)',
    level: 'AA',
    conformance: 'Not Applicable',
    remarks: 'The forms create no legal commitment or financial transaction and change no stored user data.'
  },
  {
    id: '4.1.1',
    name: 'Parsing',
    level: 'A',
    conformance: 'Supports',
    remarks: 'WCAG 2.2 removed this criterion and treats it as always satisfied for WCAG 2.1 conformance.'
  },
  {
    id: '4.1.2',
    name: 'Name, Role, Value',
    level: 'A',
    conformance: 'Supports',
    remarks:
      'Automated: axe aria-*, button-name and nested-interactive rules pass on every route. Manual screen-reader review pending.'
  },
  {
    id: '4.1.3',
    name: 'Status Messages',
    level: 'AA',
    conformance: 'Not Evaluated',
    remarks: 'Form submission status messages: manual review pending.'
  }
];

// ═══════════════════════════════════════════════════════════════════════════
// The privacy policy: the ONE place its text is written. The app shows it in
// Help → Privacy (and at /Kalculator/#privacy, the address given to Google's
// consent screen); vite.config.js also writes it into index.html as a
// <noscript> block, so a crawler or reviewer that does not run scripts reads
// the same words. Plain data only (no imports), so Node can load it.
//
// Paragraphs are strings, or arrays mixing strings, { href, text } links and
// { text, consent: true }, a button that reopens the cookie bar. A section may
// carry an id so other pages can link to it.
// House style: no dashes in visible text. There is deliberately no "last
// updated" date: it would be one more thing to keep true.
// ═══════════════════════════════════════════════════════════════════════════
export const PRIVACY_CONTACT = 'kiarashfa@gmail.com';

export const PRIVACY = [
  {
    title: 'In short',
    text: [
      'Kalculator has no server and no accounts. Your calculations, documents and profile stay in your browser. They go somewhere else only if you download a save file or connect your own Google Drive or Dropbox.',
    ],
  },
  {
    title: 'Your profile and save file',
    text: [
      'Your name and picture are stored on your device. Your save file is a plain file you download. It holds your documents and profile, so keep it private. Kalculator never uploads it.',
    ],
  },
  {
    id: 'cloud-save',
    title: 'Cloud save',
    text: [
      [
        'Cloud save is optional. If you connect Google Drive or Dropbox, Kalculator keeps one file in a private app folder of your own account, straight from your browser and never through a server of ours. It sees nothing else there, and you can disconnect at any time. Use of information received from Google APIs follows the ',
        {
          href: 'https://developers.google.com/terms/api-services-user-data-policy',
          text: 'Google API Services User Data Policy',
        },
        ', including the Limited Use requirements.',
      ],
      [
        "It also reads the name and email of the account you connect, only to show who is connected. To disconnect, choose Disconnect in your profile. To delete the file, remove Kalculator's data in ",
        { href: 'https://myaccount.google.com/connections', text: 'your Google account' },
        ' or its folder in Dropbox. Signing out removes everything from this browser.',
      ],
    ],
  },
  {
    title: 'Analytics',
    text: [
      [
        'If you accept analytics in the cookie bar, Google Analytics counts visits to this site: the page, which part of the world you visit from and your browser type. It never receives your calculations, documents and profile, and if you decline it is not loaded at all. One answer covers every project on kiarashfa.github.io. You can change it at any time: ',
        { text: 'Cookie settings', consent: true },
        '.',
      ],
    ],
  },
  {
    title: 'Contact',
    text: [
      [
        'Questions about privacy? Open an issue on ',
        { href: 'https://github.com/kiarashfa/Kalculator/issues', text: 'GitHub' },
        ` or write to ${PRIVACY_CONTACT}.`,
      ],
    ],
  },
];

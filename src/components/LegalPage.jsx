import Brand from './Brand.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const PAGES = {
  privacy: {
    title: 'Privacy Policy',
    note: 'Draft. This describes the preview website only. Replace it with a reviewed policy before launching accounts or an AI service.',
    sections: [
      ['The preview website', 'This site runs no analytics and loads no third-party scripts or fonts. If you switch between light and dark mode, that choice is saved in your browser’s local storage.'],
      ['The demo conversation', 'The demo runs entirely in your browser with pre-written replies. Text you type is not sent anywhere or saved. If you attach a file, only its name is shown on screen; the file is not opened or uploaded.'],
      ['The sign-up screen and workspace', 'The sign-up, sign-in and workspace screens are a preview. What you type in the workspace chat is sent to Neonic’s server (api.agentosys.in) to be answered; attached files are not sent. In a Genie test call, what the caller says is sent to the same server with that agent’s business details and answers. Nothing else you enter there is sent anywhere. Chats, projects, groups, ideas, voice agents, workflows, workspaces and shared context you create in the workspace are saved in this browser’s local storage until you delete them. The browser also remembers which tip cards you have seen. Sign-up details, attached files and voice memos are not saved. If you sign in with Google, Microsoft, GitHub, Facebook or Apple, that company tells Neonic your name, email address and account number; they are kept in a signed cookie in your browser for up to seven days, and are not stored on Neonic’s server. A short-lived cookie protects the sign-in while it happens. What you give an Autonomy agent, and the results of its last five runs, are saved there too. Your profile details, photo and settings are also saved in this browser only. If you press Speak in a Genie test call, your browser’s speech recognition handles the audio and may send it to the browser’s maker. Where your browser has no natural Telugu or Odia voice, it downloads one (from Hugging Face, jsDelivr and cdnjs, which receive your IP address) and speaks on your device; the voices are Piper’s, trained on AI4Bharat and Rasa recordings, CC BY 4.0. Neonic reads with Indian voices; where your browser only has online ones, the text being read is sent to the browser’s maker. Where your browser has no suitable voice and the site has an online one set up, the text being read aloud is sent to Microsoft’s speech service to be turned into audio. Audiobooks stream from the Internet Archive, which receives your IP address when you play one; your place in each book is saved in this browser.'],
      ['API access requests', 'The API & Pricing page has a form to ask for API access. If you use it, the email address you type, and the note about what you will build if you add one, are sent to Neonic’s server and passed on to the Neonic team so they can reply. They are not saved in your browser and are used only to answer that request.'],
      ['Hosting', 'The company that hosts this website may keep standard server logs, such as IP address and time of visit.']
    ]
  },
  terms: {
    title: 'Terms of Service',
    note: 'Draft. These notes cover the preview website only. Replace them with reviewed terms before launching accounts or an AI service.',
    sections: [
      ['A preview, not a service', 'This website introduces Neonic. It does not currently offer accounts, subscriptions or access to an AI model.'],
      ['Demo content', 'Conversations shown on the site are pre-written illustrations of how Neonic is intended to work. They are not professional advice.'],
      ['Changes', 'Features, availability and pricing described here may change before launch. Full terms will be published with the service.']
    ]
  }
};

export default function LegalPage({ page }) {
  const { title, note, sections } = PAGES[page];
  return (
    <>
      <header className="site-header scrolled">
        <nav className="nav container" aria-label="Primary">
          <Brand href="index.html" />
          <ThemeToggle />
        </nav>
      </header>
      <main className="legal">
        <h1>{title}</h1>
        <p className="draft">{note}</p>
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{body}</p>
          </section>
        ))}
        <p><a href="index.html">Back to Neonic</a></p>
      </main>
    </>
  );
}

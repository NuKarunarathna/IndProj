import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore'

// ── Training data — all 5 personas ───────────────────────────────────────────
const TRAINING = {
  'Security-Conscious Defender': {
    color: '#2dd4bf', bg: 'rgba(45,212,191,0.08)', border: 'rgba(45,212,191,0.25)', icon: '🛡️',
    intro: 'Your assessment places you at the top tier of cybersecurity awareness. These advanced modules will sharpen your expert-level skills and keep you ahead of emerging threats.',
    modules: [
      {
        id: 'vm1', title: 'Spear Phishing — When YOU Are the Target', duration: '9 min',
        theory: [
          'Spear phishing is a targeted attack on a specific individual using personal OSINT research to craft convincing messages — unlike mass phishing it is tailored specifically to you.',
          'Attackers spend weeks studying your LinkedIn, GitHub, company website, and social media before sending a single email referencing your real projects and colleagues by name.',
          'Whaling targets senior executives specifically — CEOs and CFOs — because they have the highest access privileges and can authorise large financial transactions.',
          '91% of all targeted cyberattacks begin with a spear phishing email according to the Trend Micro 2023 Threat Report.',
          'Even technically expert people fall for spear phishing because it exploits context and trust rather than technical ignorance — your guard is lower when something seems familiar.',
        ],
        takeaway: 'Verify any communication that requests action — even when it references real details about you. Specificity is the attack, not the proof of legitimacy.',
        video: { title: 'Spear Phishing Deep Dive', channel: 'John Hammond', url: 'https://www.youtube.com/watch?v=XBkzBrXlle0', thumb: 'https://img.youtube.com/vi/XBkzBrXlle0/hqdefault.jpg', duration: '24 min' },
        scenario: 'An email arrives referencing your specific GitHub repository, your manager by name, and invites you to a cybersecurity conference via a link to "blackhat-speakers.secure-portal.net/login"',
        question: 'What is the correct action?',
        options: [
          { text: 'The details are too specific to be fake — click the link', correct: false, feedback: 'Incorrect. Specific details came from your public GitHub and LinkedIn. The domain is NOT blackhat.com.' },
          { text: 'Navigate directly to blackhat.com to verify the invitation independently', correct: true, feedback: 'Correct. The domain tells the truth. Always navigate to the official site independently regardless of how convincing the email content is.' },
          { text: 'Reply asking them to confirm', correct: false, feedback: 'Incorrect. Replying confirms your address is active and continues the attack chain.' },
          { text: 'It is too detailed to be automated — probably safe', correct: false, feedback: 'Incorrect. Spear phishing IS manually crafted using research. Detail is the weapon not the proof.' },
        ],
      },
      {
        id: 'vm2', title: 'Zero Trust Security Model', duration: '10 min',
        theory: [
          'Zero Trust operates on one principle: never trust, always verify — no user, device, or network is trusted by default even inside the corporate perimeter.',
          'Traditional castle-and-moat security assumed everything inside the VPN was safe. Zero Trust assumes breach has already happened and verifies every access request.',
          'The three pillars: verify explicitly using all available signals, use least privilege access, and assume breach by minimising blast radius.',
          'Identity is the new perimeter — every access request must prove who is asking, from what device, from where, and whether that request is appropriate.',
          'Google implemented BeyondCorp after a nation-state attack in 2010 and proved that zero trust is deployable at enterprise scale without sacrificing productivity.',
        ],
        takeaway: 'Advocate for MFA everywhere, least privilege access reviews, and network micro-segmentation in your organisation. These are the three practical pillars of zero trust.',
        video: { title: 'Zero Trust Architecture Explained', channel: 'David Bombal', url: 'https://www.youtube.com/watch?v=qwA6MmbeGNo', thumb: 'https://img.youtube.com/vi/qwA6MmbeGNo/hqdefault.jpg', duration: '26 min' },
        scenario: 'Your organisation currently trusts all traffic inside the VPN perimeter. A junior dev says "stronger VPN = no need for internal access controls." Your CISO asks your assessment.',
        question: 'What is the most accurate response?',
        options: [
          { text: 'The developer is right — a strong perimeter is sufficient', correct: false, feedback: 'Incorrect. This is castle-and-moat thinking. If the perimeter is breached or an insider threat exists there are zero internal controls to limit damage.' },
          { text: 'VPN reduces risk but does not address insider threats or lateral movement — zero trust internal controls are required', correct: true, feedback: 'Correct. Zero trust limits blast radius when breach occurs. Even authenticated users must prove they need specific resources.' },
          { text: 'Focus on VPN now and add internal controls next year', correct: false, feedback: 'Incorrect. Every day without internal controls is a day fully exposed to insider threats and lateral movement.' },
          { text: 'Internal controls only matter for large enterprises', correct: false, feedback: 'Incorrect. Small organisations are frequently targeted because attackers assume weaker internal controls.' },
        ],
      },
      {
        id: 'vm3', title: 'OSINT Reconnaissance — See Through an Attacker\'s Eyes', duration: '10 min',
        theory: [
          'OSINT (Open Source Intelligence) is the first phase of the MITRE ATT&CK framework — attackers gather everything publicly available before touching your systems.',
          'Shodan.io reveals internet-exposed devices and services. A single search can show your company\'s exposed cameras, printers, and misconfigured cloud storage.',
          'Your company\'s job postings are an attacker\'s roadmap — "Required: Cisco ASA, Splunk SIEM, AWS" tells them exactly which vulnerabilities to research.',
          'Google Dorking uses advanced operators to find exposed files: site:company.com filetype:pdf confidential — try this on your own organisation.',
          'Certificate Transparency logs at crt.sh reveal every subdomain your organisation has registered — often exposing forgotten dev and staging environments.',
        ],
        takeaway: 'Run a 30-minute OSINT exercise on your own organisation using Shodan, crt.sh, and Google Dorking. What you find in half an hour is what attackers find in minutes.',
        video: { title: 'OSINT Techniques and Tools', channel: 'HackerSploit', url: 'https://www.youtube.com/watch?v=gqhpbMYfbmE', thumb: 'https://img.youtube.com/vi/gqhpbMYfbmE/hqdefault.jpg', duration: '28 min' },
        scenario: 'Your company is posting a Senior Security Engineer role listing every security tool with exact version numbers. A colleague says candidates need this to know if they are qualified.',
        question: 'What is the security concern?',
        options: [
          { text: 'No concern — this is standard in job postings', correct: false, feedback: 'Incorrect. Listing specific tools and versions is a complete blueprint of your security stack for any attacker who reads it.' },
          { text: 'Replace specific tool names with functional descriptions like "enterprise SIEM"', correct: true, feedback: 'Correct. Candidates can demonstrate skills without knowing the exact stack. Discuss specifics only with final-stage candidates under NDA.' },
          { text: 'Only remove the firewall vendor name', correct: false, feedback: 'Incorrect. Every tool in the stack has known vulnerabilities. All specific vendor names should be removed.' },
          { text: 'Post internally only', correct: false, feedback: 'Incorrect. The fix is redacting vendor names not limiting distribution.' },
        ],
      },
      {
        id: 'vm4', title: 'Dark Web Monitoring', duration: '8 min',
        theory: [
          'The dark web hosts active markets where breached credentials are sold within hours of a breach occurring — not days or weeks.',
          'haveibeenpwned.com is a free legitimate service covering over 12 billion records from hundreds of data breaches. Check it for every email address you use.',
          'Attackers buy "fullz" — complete identity packages containing name, email, password hash, date of birth, address, and card details — for targeted attacks.',
          'Corporate dark web monitoring tools like Recorded Future and SpyCloud alert security teams when employee credentials appear in breach data.',
          'Credentials sold on dark web markets remain listed and actively used for years after the original breach — old breaches are still active threats.',
        ],
        takeaway: 'Check haveibeenpwned.com for all your email addresses right now. Enable monitoring alerts. Any breached password must be changed immediately on every site where it was used.',
        video: { title: 'Dark Web and Breach Intelligence', channel: 'NetworkChuck', url: 'https://www.youtube.com/watch?v=aEmXfmRN3Bw', thumb: 'https://img.youtube.com/vi/aEmXfmRN3Bw/hqdefault.jpg', duration: '19 min' },
        scenario: 'Your security team discovers 47 employee credential pairs from a third-party breach 8 months ago are actively being sold on a dark web market. Employees were not notified because it was a third-party breach.',
        question: 'What is the correct response?',
        options: [
          { text: 'It was the third party\'s breach — their responsibility to notify', correct: false, feedback: 'Incorrect. Your employees\' corporate credentials are at risk right now regardless of where the breach originated.' },
          { text: 'Force immediate password resets for all 47 accounts and notify the employees', correct: true, feedback: 'Correct. Credentials are actively being sold and potentially used. Immediate forced resets limit the window of exposure.' },
          { text: 'Monitor those accounts for suspicious activity without notifying employees', correct: false, feedback: 'Incorrect. Monitoring while known breached credentials remain active is insufficient. Employees need to update passwords everywhere.' },
          { text: 'The breach is 8 months old — the damage is done', correct: false, feedback: 'Incorrect. Dark web markets list credentials for years. 8 months old means 8 months of ongoing potential compromise.' },
        ],
      },
      {
        id: 'vm5', title: 'Incident Response — The NIST Framework', duration: '9 min',
        theory: [
          'The NIST incident response framework defines four phases: Preparation, Detection and Analysis, Containment and Eradication, and Recovery.',
          'Preparation is where most organisations fail — having a documented IR plan, defined roles, communication channels, and tools ready before any incident occurs.',
          'Detection: the average time to detect a breach is 197 days according to IBM Cost of a Data Breach 2023. Improving this number is the highest-value investment in security.',
          'Containment: isolate affected systems from the network but do NOT power them off. Volatile memory contains forensic evidence — encryption keys, running processes, network connections — that is destroyed on shutdown.',
          'Post-incident lessons learned is the most overlooked phase. Every incident is a free penetration test showing exactly where your defences failed.',
        ],
        takeaway: 'Push for a documented incident response plan and run tabletop exercises with your team before a real incident. The worst time to build your IR process is during an active breach.',
        video: { title: 'Incident Response Framework Deep Dive', channel: 'Professor Messer', url: 'https://www.youtube.com/watch?v=ZXFYT-BG2So', thumb: 'https://img.youtube.com/vi/ZXFYT-BG2So/hqdefault.jpg', duration: '25 min' },
        scenario: 'At 2am monitoring alerts show unusual outbound traffic from a server to an unknown Eastern European IP. A junior analyst says "shut it down immediately to stop the breach."',
        question: 'What is the correct immediate action?',
        options: [
          { text: 'Shut the server down — stopping data transfer is the priority', correct: false, feedback: 'Incorrect. Shutting down destroys volatile memory containing forensic evidence — encryption keys, attacker tools, network connections.' },
          { text: 'Isolate the server from the network, capture memory forensics, then begin IR process', correct: true, feedback: 'Correct. Network isolation stops exfiltration without destroying evidence. Memory forensics first, then systematic eradication.' },
          { text: 'Watch for another hour to gather more information', correct: false, feedback: 'Incorrect. Active exfiltration means data is leaving right now. Isolate immediately, investigate after.' },
          { text: 'Block the destination IP at the firewall', correct: false, feedback: 'Incorrect. Attacker will use different IPs. Full isolation of the affected server is required.' },
        ],
      },
    ],
  },

  'Credential Security Risk': {
    color: '#60a5fa', bg: 'rgba(96,165,250,0.08)', border: 'rgba(96,165,250,0.25)', icon: '📘',
    intro: 'You show good security instincts but your assessment reveals inconsistency across different areas. These modules will build strong reliable habits that become second nature.',
    modules: [
      {
        id: 'cn1', title: 'Building Your Cybersecurity Routine', duration: '6 min',
        theory: [
          'Effective cybersecurity is not about constant vigilance — it is about a small number of strong habits applied consistently every single day.',
          'Daily non-negotiables: lock screen every time you leave your desk, check sender domain before clicking any link, never reuse passwords across different sites.',
          'Weekly habits: check for pending software updates, review haveibeenpwned.com for your email addresses, review which accounts you have not used recently.',
          'The biggest security risk is the gap between knowing what to do and actually doing it. Routine eliminates that gap by making good choices automatic.',
          'Enable automatic updates everywhere — most successful attacks exploit vulnerabilities that already have patches available that users simply have not applied.',
        ],
        takeaway: 'Pick three habits from today\'s module and practise them every single day this week until they require no conscious thought. Start with screen locking — Win+L or Cmd+Ctrl+Q.',
        video: { title: 'Cybersecurity Habits That Actually Work', channel: 'NetworkChuck', url: 'https://www.youtube.com/watch?v=aEmXfmRN3Bw', thumb: 'https://img.youtube.com/vi/aEmXfmRN3Bw/hqdefault.jpg', duration: '16 min' },
        scenario: 'Your colleague found their email in a data breach on haveibeenpwned.com on Monday. They say "I will change that password this weekend — it is only one breach."',
        question: 'What advice would you give?',
        options: [
          { text: 'Fine to wait — one breach is not serious', correct: false, feedback: 'Incorrect. Breached credentials are sold and used within hours not days. Waiting gives attackers a full week of access.' },
          { text: 'Change it immediately and update it everywhere that password was reused', correct: true, feedback: 'Correct. Immediate action is essential. Every site where the same password was used is at risk right now.' },
          { text: 'Just add a number to the end of the existing password', correct: false, feedback: 'Incorrect. Predictable variations of a known breached password are the first thing attackers try.' },
          { text: 'Delete the notification — it might be phishing itself', correct: false, feedback: 'Incorrect. haveibeenpwned.com is a legitimate widely trusted security service. The notification must be acted on.' },
        ],
      },
      {
        id: 'cn2', title: 'Password Managers — Setup and Daily Use', duration: '7 min',
        theory: [
          'A password manager stores all your passwords in an encrypted vault protected by a single strong master passphrase — you only ever need to remember one.',
          'Bitwarden is the recommended option: free, open source, independently security-audited, available as browser extension, desktop app, and mobile app.',
          'The password generator creates truly random passwords like "Xk9#mP2!vL@qR7" for every site — passwords that no human could ever guess or dictionary-attack.',
          'Bitwarden\'s browser extension will not auto-fill on phishing sites with different domains — adding an extra layer of protection automatically.',
          'Import existing passwords from Chrome or Firefox: go to Settings then Import Data in Bitwarden — it takes 2 minutes and immediately improves your security posture.',
        ],
        takeaway: 'Install Bitwarden today at bitwarden.com. Set a master passphrase of 4+ random words. Enable MFA on the vault itself. Let it generate new random passwords as you update each account.',
        video: { title: 'Bitwarden Complete Setup Guide', channel: 'NetworkChuck', url: 'https://www.youtube.com/watch?v=aEmXfmRN3Bw', thumb: 'https://img.youtube.com/vi/aEmXfmRN3Bw/hqdefault.jpg', duration: '20 min' },
        scenario: 'Your password manager generates "Xk9#mP2!vL@qR7nB" for a new account. Your colleague says "You will never remember that — how is it better than something memorable?"',
        question: 'What is the correct response?',
        options: [
          { text: 'They are right — a memorable password used consistently is better', correct: false, feedback: 'Incorrect. A memorable password is almost always a guessable one. Memorability and strength are opposites.' },
          { text: 'You do not need to remember it — the manager remembers and auto-fills it for you', correct: true, feedback: 'Correct. You only remember one master passphrase. Every other password is random, unique, and secure without any effort.' },
          { text: 'Write it in a notebook as backup', correct: false, feedback: 'Incorrect. A physical notebook of passwords is a serious physical security risk. Use the manager\'s own secure backup.' },
          { text: '16 characters is overkill for most sites', correct: false, feedback: 'Incorrect. Since the manager handles remembering it there is no downside to maximum length and complexity.' },
        ],
      },
      {
        id: 'cn3', title: 'Public WiFi and VPN Protection', duration: '7 min',
        theory: [
          'Public WiFi networks share traffic with hundreds of strangers — coffee shops, airports, hotels — and that traffic can potentially be monitored.',
          'Evil twin attacks position a fake hotspot with a convincing name like "Airport Free WiFi" next to the real one. Your device connects automatically and all traffic is intercepted.',
          'HTTPS encrypts the content of web traffic but a VPN encrypts everything — the destination, DNS queries, and all app traffic — preventing even network-level monitoring.',
          'A VPN creates an encrypted tunnel from your device to a VPN server so anyone on the same network sees only encrypted traffic going to one destination.',
          'For work always use your organisation\'s VPN when accessing company resources remotely. For personal use: ProtonVPN and Mullvad are reputable privacy-focused options.',
        ],
        takeaway: 'Use a VPN on any network you do not personally control. If your organisation provides one use it for all remote work. Never access banking or work systems on public WiFi without a VPN.',
        video: { title: 'VPNs and Public WiFi Security Explained', channel: 'David Bombal', url: 'https://www.youtube.com/watch?v=qwA6MmbeGNo', thumb: 'https://img.youtube.com/vi/qwA6MmbeGNo/hqdefault.jpg', duration: '18 min' },
        scenario: 'At an airport you need to approve a work payment. You have airport free WiFi and your phone hotspot available. Your VPN is installed but slows your connection.',
        question: 'What is the most secure approach?',
        options: [
          { text: 'Use airport WiFi — it is official and managed by the airport', correct: false, feedback: 'Incorrect. Official does not mean secure. Airport WiFi is still a shared public network where evil twin attacks are possible.' },
          { text: 'Use airport WiFi with VPN enabled — the speed trade-off is worth it', correct: true, feedback: 'Correct. The VPN encrypts your work traffic on the public network. Slower connection for sensitive work is always the right choice.' },
          { text: 'Use personal hotspot without VPN — your own hotspot is safe', correct: false, feedback: 'A personal hotspot is safer than airport WiFi but you should still use VPN for company systems per your organisation\'s policy.' },
          { text: 'Wait until you get home', correct: false, feedback: 'Situationally this may apply but the technical answer is VPN on personal hotspot or VPN on public WiFi for any sensitive access.' },
        ],
      },
      {
        id: 'cn4', title: 'Software Updates — Why Every Patch Matters', duration: '6 min',
        theory: [
          'When a company releases a security patch they often publish details of the vulnerability — which tells attackers exactly what to exploit on every unpatched system.',
          'WannaCry ransomware in 2017 infected 200,000 computers across 150 countries by exploiting a Windows vulnerability that had been fully patched 2 months earlier.',
          'Zero-day vulnerabilities are unknown to the software maker and cannot be patched. Once a patch is released the previously secret vulnerability becomes public knowledge — patch immediately.',
          'Third-party software — PDF readers, media players, browser extensions — is frequently the entry point because users forget these need updating too.',
          'The single most impactful action on any device is enabling automatic updates. Every pending update notification is a known vulnerability actively being exploited somewhere.',
        ],
        takeaway: 'Enable automatic updates on your operating system, browser, and all applications right now. If your work device needs IT approval for updates flag them to IT immediately — do not ignore notifications.',
        video: { title: 'Why Software Updates Are Your Best Defence', channel: 'Professor Messer', url: 'https://www.youtube.com/watch?v=ZXFYT-BG2So', thumb: 'https://img.youtube.com/vi/ZXFYT-BG2So/hqdefault.jpg', duration: '12 min' },
        scenario: 'Your laptop has shown "Windows Update pending — restart required" for 12 days. You keep clicking "remind me later" because you are busy.',
        question: 'What should you do?',
        options: [
          { text: 'Keep deferring — 12 days is not that long', correct: false, feedback: 'Incorrect. Every day unpatched is a day the known vulnerability is exploitable. 12 days is significant exposure.' },
          { text: 'Schedule the update for your next break today', correct: true, feedback: 'Correct. Apply the update at the next available opportunity. Waiting 12 days is already too long for a security patch.' },
          { text: 'Ask IT to disable update notifications', correct: false, feedback: 'Incorrect. Update notifications are a security control. Disabling them removes a critical prompt to maintain your security posture.' },
          { text: 'Updates only matter for home computers', correct: false, feedback: 'Incorrect. Unpatched work devices are a risk to the entire network. It is both a personal and organisational responsibility.' },
        ],
      },
      {
        id: 'cn5', title: 'Recognising Subtle Phishing', duration: '8 min',
        theory: [
          'Modern phishing is grammatically perfect, professionally designed, and personalised with your name, role, and recent activity — obvious fakes are now rare.',
          'Lookalike domains are registered to deceive: amazon-support.com, paypal-verify.co.uk, microsoft-account-security.com. Always read the full domain character by character.',
          'Hover over any link before clicking — the URL preview at the bottom of your browser shows the actual destination. The visible text can say anything.',
          'QR code phishing is growing — malicious QR codes in emails or physical environments link to credential harvesting sites. Use a QR reader that previews the URL before opening.',
          'Calendar invite phishing bypasses email filters because it arrives through calendar systems — malicious links embedded in meeting invitations look completely normal.',
        ],
        takeaway: 'The test for every link is simple: hover and read the full URL. If it does not exactly match the official domain of the company in question do not click it under any circumstances.',
        video: { title: 'Advanced Phishing Techniques You Need to Know', channel: 'John Hammond', url: 'https://www.youtube.com/watch?v=XBkzBrXlle0', thumb: 'https://img.youtube.com/vi/XBkzBrXlle0/hqdefault.jpg', duration: '22 min' },
        scenario: 'A calendar invite from your manager for "Q4 Strategy Review" includes: "Pre-read at https://sharepoint-ciphercorp.verify-docs.com/Q4Review.pdf"',
        question: 'What is suspicious?',
        options: [
          { text: 'Nothing — it came from your manager', correct: false, feedback: 'Incorrect. The domain "verify-docs.com" is not Microsoft or your company. Legitimate SharePoint is sharepoint.com or your company domain.' },
          { text: 'The domain "verify-docs.com" is not a Microsoft or company domain — this is phishing', correct: true, feedback: 'Correct. The domain reveals the truth regardless of who the invite appears to come from. Contact your manager directly to verify.' },
          { text: 'The meeting subject seems unusual', correct: false, feedback: 'The subject is normal. The red flag is specifically the link domain.' },
          { text: 'Pre-read documents are unusual', correct: false, feedback: 'Pre-reads are common professionally. The red flag is the suspicious domain in the link.' },
        ],
      },
    ],
  },

  'Phishing-Susceptible User': {
    color: '#fb923c', bg: 'rgba(251,146,60,0.08)', border: 'rgba(251,146,60,0.25)', icon: '⚠️',
    intro: 'Your assessment shows significant risk from weak passwords and phishing susceptibility. These foundational modules will build the security habits that most directly reduce your risk of causing a breach.',
    modules: [
      {
        id: 'cc1', title: 'Why Your Passwords Are Getting You Hacked', duration: '8 min',
        theory: [
          'Password cracking tools like Hashcat test billions of combinations per second using GPU power — an 8-character password regardless of complexity can be cracked in under an hour.',
          'Dictionary attacks try every word in every language plus common substitutions: p@ssw0rd, S3cur1ty, pa$$word — these variations are in every attacker\'s wordlist.',
          'Credential stuffing is automated — when a breach occurs, bots immediately try those credentials on hundreds of other sites within hours. Password reuse multiplies your exposure massively.',
          'In 2024 the most common password globally was still "123456" appearing in over 3 million accounts in a single breach. The second most common was "password".',
          'Length is far more important than complexity. "CorrectHorseBatteryStaple" — 4 random words — is exponentially stronger than "P@ss1!" and infinitely more memorable.',
        ],
        takeaway: 'Your password for each account must be unique and at least 12 characters. The only practical way to achieve this across many accounts is a password manager. Install Bitwarden today — it is free.',
        video: { title: 'How Hackers Crack Passwords — And How to Stop Them', channel: 'NetworkChuck', url: 'https://www.youtube.com/watch?v=aEmXfmRN3Bw', thumb: 'https://img.youtube.com/vi/aEmXfmRN3Bw/hqdefault.jpg', duration: '14 min' },
        scenario: 'Sarah uses "Fluffy2020" across 12 accounts because her cat is named Fluffy and she started in 2020. A gaming site she uses was breached and passwords posted to the dark web.',
        question: 'What is the most immediate risk?',
        options: [
          { text: 'The gaming site might charge her account again', correct: false, feedback: 'Incorrect. The immediate and serious risk is automated credential stuffing across her email, banking, and work accounts.' },
          { text: 'Bots will automatically try her credentials on her email, bank, and work accounts within hours', correct: true, feedback: 'Correct. Credential stuffing is fully automated. Every site where she reused that password is compromised right now.' },
          { text: 'The password was probably not cracked', correct: false, feedback: 'Incorrect. "Fluffy2020" — pet name plus year — is one of the first patterns tried. It would be cracked in seconds.' },
          { text: 'Change the gaming password and everything is fine', correct: false, feedback: 'Incorrect. She must change the password on every site where she used the same or similar password immediately.' },
        ],
      },
      {
        id: 'cc2', title: 'Spotting Phishing Emails Every Time', duration: '7 min',
        theory: [
          'Always check the actual sender domain — not just the display name. "PayPal Security alerts@paypa1-verify.com" is fake. The display name can show anything.',
          'Urgency is the attacker\'s most powerful tool. "Your account will be suspended in 24 hours" is designed to bypass your rational thinking and force immediate action.',
          'Hover over links before clicking — the URL preview shows the real destination. paypal.com.verify-now.ru is NOT PayPal regardless of how the link text reads.',
          'Legitimate organisations will never ask for your password, full card number, or PIN via email under any circumstances — ever.',
          'Domain tricks to memorise: rn can look like m, paypa1 vs paypal, micros0ft vs microsoft, arnazon vs amazon. Check every character in important domains.',
        ],
        takeaway: 'When any email makes you feel urgent, scared, or excited — that emotional response is the attack. Pause, check the sender domain character by character, hover over every link before clicking.',
        video: { title: 'Phishing Emails — How to Spot Every One', channel: 'John Hammond', url: 'https://www.youtube.com/watch?v=XBkzBrXlle0', thumb: 'https://img.youtube.com/vi/XBkzBrXlle0/hqdefault.jpg', duration: '18 min' },
        scenario: 'From: security@micros0ft-alert.com | "URGENT: Your Microsoft 365 account shows suspicious activity. Click here to verify your identity within 12 hours or your account will be permanently suspended."',
        question: 'What should you do?',
        options: [
          { text: 'Click quickly — account suspension is serious', correct: false, feedback: 'Incorrect. The urgency is the attack mechanism. "micros0ft-alert.com" uses a zero instead of O — this is not Microsoft.' },
          { text: 'Reply asking if it is legitimate', correct: false, feedback: 'Incorrect. Replying to phishing confirms your email is active and invites more targeted attacks.' },
          { text: 'Check the domain — micros0ft-alert.com is not microsoft.com — report and delete', correct: true, feedback: 'Correct. The domain has a zero instead of an O. Report it to your IT team and delete it without clicking anything.' },
          { text: 'Forward it to colleagues to warn them', correct: false, feedback: 'Incorrect. Forwarding distributes the malicious link. Report through official channels instead.' },
        ],
      },
      {
        id: 'cc3', title: 'What Actually Happens When You Click a Bad Link', duration: '8 min',
        theory: [
          'Drive-by downloads execute malware just from loading a malicious webpage — you do not need to download or agree to anything. Simply visiting is enough on unpatched browsers.',
          'Credential harvesting pages are pixel-perfect copies of real login pages. You enter your credentials, it says "wrong password try again," and you log into the real site while your credentials are already stolen.',
          'Ransomware can begin encrypting every file on your device and network shares within seconds of execution — by the time you notice, thousands of files are already locked.',
          'Malware often stays dormant for weeks before activating to avoid detection — your device can look and feel completely normal while being fully compromised.',
          'One click on a connected work device can compromise your entire organisation\'s network through lateral movement — the cost is not just your device.',
        ],
        takeaway: 'If you clicked something suspicious: disconnect from WiFi or unplug the ethernet cable immediately, do not restart or try to fix it yourself, report to IT security straight away. Speed limits the damage.',
        video: { title: 'What Happens After You Click a Phishing Link', channel: 'HackerSploit', url: 'https://www.youtube.com/watch?v=gqhpbMYfbmE', thumb: 'https://img.youtube.com/vi/gqhpbMYfbmE/hqdefault.jpg', duration: '16 min' },
        scenario: 'You accidentally clicked a link in an email that looked like it was from HR. A page opened briefly then closed. Your computer looks completely normal.',
        question: 'What is the correct response?',
        options: [
          { text: 'Nothing happened visibly — it was probably a broken link', correct: false, feedback: 'Incorrect. Malware gives no visible indication. A page opening and closing is exactly what a successful drive-by download looks like.' },
          { text: 'Run a quick antivirus scan and if clean you are fine', correct: false, feedback: 'Incorrect. Antivirus cannot detect all malware especially novel zero-day threats. This must be reported to IT regardless.' },
          { text: 'Disconnect from the network immediately and report to IT security', correct: true, feedback: 'Correct. Disconnecting limits network spread. Report to IT so they can forensically investigate the device properly.' },
          { text: 'Restart your computer to clear any issues', correct: false, feedback: 'Incorrect. Restarting does not remove malware. Many types are specifically designed to survive reboots and persist on the system.' },
        ],
      },
      {
        id: 'cc4', title: 'Setting Up a Password Manager Today', duration: '6 min',
        theory: [
          'Bitwarden is free, open source, and independently security audited — it stores your passwords in an encrypted vault that only you can unlock with your master passphrase.',
          'The built-in password generator creates 16+ character random unique passwords for every site — completely different, completely unguessable, and you never need to remember any of them.',
          'Your master passphrase should be 4+ random words strung together: "correct horse battery staple" — long, memorable, and never used anywhere else.',
          'Bitwarden\'s browser extension auto-fills credentials on the correct site and refuses to fill on look-alike phishing domains — it is checking the domain for you automatically.',
          'Setup takes 20 minutes. Install at bitwarden.com, create your vault, install the browser extension, and import your existing passwords from Chrome or Firefox under Settings then Import.',
        ],
        takeaway: 'Stop what you are doing after this module and install Bitwarden. It is free, it takes 20 minutes, and it is the single most impactful security action you can take today.',
        video: { title: 'Password Manager — Why You Need One Right Now', channel: 'NetworkChuck', url: 'https://www.youtube.com/watch?v=aEmXfmRN3Bw', thumb: 'https://img.youtube.com/vi/aEmXfmRN3Bw/hqdefault.jpg', duration: '12 min' },
        scenario: 'Your manager asks everyone to use unique strong passwords for all 23 work accounts. A colleague suggests adding a number to the end of one password for each system.',
        question: 'Why is this a bad approach?',
        options: [
          { text: 'It is a good idea — all passwords are different', correct: false, feedback: 'Incorrect. Predictable incremental patterns are the first thing tried after discovering one password from that person.' },
          { text: 'It creates a guessable pattern — if one is discovered all others are compromised within seconds', correct: true, feedback: 'Correct. If password1 is found then password2 through password23 are immediately compromised. Only genuinely random unique passwords are safe.' },
          { text: 'The passwords are too long to remember', correct: false, feedback: 'Incorrect. The problem is the predictable pattern not the length. A password manager handles remembering them.' },
          { text: 'It is fine for low-security systems', correct: false, feedback: 'Incorrect. Attackers do not distinguish between systems. A low-security breach gives them the pattern to crack everything else.' },
        ],
      },
      {
        id: 'cc5', title: 'Multi-Factor Authentication — Your Last Line of Defence', duration: '6 min',
        theory: [
          'Multi-factor authentication requires something you know (password) AND something you have (your phone) to log in. Both are required — having the password alone is not enough.',
          'Microsoft reports that MFA blocks over 99.9% of automated account compromise attacks. It is the single highest-impact security action available to any user.',
          'Authenticator apps (Google Authenticator, Microsoft Authenticator, Authy) generate a time-based 6-digit code every 30 seconds that is cryptographically tied to your specific device.',
          'SMS-based MFA is better than nothing but weaker — attackers can intercept SMS codes via SIM swapping where they convince your carrier to transfer your number to their SIM.',
          'Hardware keys like YubiKey are the strongest MFA available — they require physical touch and are impossible to phish because they cryptographically verify the site domain.',
        ],
        takeaway: 'Enable MFA on every account that supports it starting with email, banking, and work systems. Use an authenticator app not SMS wherever possible. Do this today not tomorrow.',
        video: { title: 'Multi-Factor Authentication — Everything You Need to Know', channel: 'Professor Messer', url: 'https://www.youtube.com/watch?v=ZXFYT-BG2So', thumb: 'https://img.youtube.com/vi/ZXFYT-BG2So/hqdefault.jpg', duration: '10 min' },
        scenario: 'You receive a text: "Your verification code is 847291. Never share this." Then a call from "IT support" asking for the code to fix a security issue.',
        question: 'What should you do?',
        options: [
          { text: 'Give them the code — IT called and this is a security emergency', correct: false, feedback: 'Incorrect. Legitimate IT staff will NEVER ask for your MFA code. This is a real-time phishing attack called OTP interception.' },
          { text: 'Hang up, do not share the code, report the call to IT security', correct: true, feedback: 'Correct. No legitimate service will ever ask for your authentication code. Hang up immediately and report.' },
          { text: 'Ask them to prove they are from IT first then give the code', correct: false, feedback: 'Incorrect. Attackers can fake credentials convincingly. Even if they persuade you the code gives them full account access.' },
          { text: 'Give them the first three digits as a compromise', correct: false, feedback: 'Incorrect. Never share any portion of your MFA code with anyone under any circumstances.' },
        ],
      },
    ],
  },

  'File Security Risk': {
    color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.25)', icon: '🎣',
    intro: 'You have strong technical security habits but your assessment shows vulnerability to human manipulation tactics. These modules focus on the psychological side of security — the hardest part to defend.',
    modules: [
      {
        id: 'sev1', title: 'The Psychology of Social Engineering', duration: '8 min',
        theory: [
          'Social engineering exploits human psychology not technical vulnerabilities. Attackers study six psychological triggers: authority, urgency, scarcity, social proof, likability, and reciprocity.',
          'Authority: people comply with instructions from perceived authority figures without questioning. An attacker impersonating an IT admin, CEO, or auditor gets compliance that a stranger would not.',
          'Urgency: time pressure causes people to skip their normal verification habits. "I need this in the next 10 minutes or the audit fails" is specifically designed to prevent careful thought.',
          'The setup phase of a social engineering attack often takes weeks — building familiarity through casual conversation before making the actual malicious request.',
          'Technically competent people are not immune — in fact their confidence in their own judgement can make them more vulnerable to well-researched targeted attacks.',
        ],
        takeaway: 'Whenever you feel pressure to act quickly on an unusual request — that emotional pressure is the attack mechanism. Slow down. Any legitimate request can wait 5 minutes for verification.',
        video: { title: 'Social Engineering — The Human Hack', channel: 'HackerSploit', url: 'https://www.youtube.com/watch?v=lc7scxvKQOo', thumb: 'https://img.youtube.com/vi/lc7scxvKQOo/hqdefault.jpg', duration: '20 min' },
        scenario: 'A caller claims to be from your external audit firm, mentions your CEO by first name, references a real project, and urgently needs your department credentials to complete the audit by 5pm today.',
        question: 'What is the correct response?',
        options: [
          { text: 'Provide credentials — they know too much to be fake', correct: false, feedback: 'Incorrect. Every detail they mentioned is available on LinkedIn and your company website. Knowledge is not identity verification.' },
          { text: 'Call them back using the number on the audit firm\'s official website', correct: true, feedback: 'Correct. Independent verification through a channel you control is the only reliable method. Legitimate auditors expect this.' },
          { text: 'Ask them to email instead', correct: false, feedback: 'Partially better but the attack can continue via email. The only correct step is independent verification through official contact details.' },
          { text: 'Check with your manager and if they approve provide credentials', correct: false, feedback: 'Closer but insufficient — your manager should also verify through official channels before approving, not just accept the caller\'s story.' },
        ],
      },
      {
        id: 'sev2', title: 'CEO Fraud and Business Email Compromise', duration: '7 min',
        theory: [
          'Business Email Compromise (BEC) costs organisations $2.7 billion per year — more than ransomware. It works by exploiting trust in authority not by breaking technology.',
          'Attackers register domains that look like the real one — yourcompany-mail.com instead of yourcompany.com — or compromise the actual executive email account.',
          'The request always has three features: urgent, confidential, and bypasses normal approval processes. These three together should be an immediate red flag.',
          'Gift card requests are a hallmark of BEC. No legitimate executive will ever request gift cards for business purposes — this is always fraud without exception.',
          'The average BEC loss per incident is $125,000. Some organisations have lost tens of millions from a single email chain that bypassed normal wire transfer controls.',
        ],
        takeaway: 'Any financial request or sensitive action requested via email from a senior person must be verified by calling them directly on a number you already have — never use contact details in the email.',
        video: { title: 'CEO Fraud — Business Email Compromise Exposed', channel: 'John Hammond', url: 'https://www.youtube.com/watch?v=RvFMGxbdZ_E', thumb: 'https://img.youtube.com/vi/RvFMGxbdZ_E/hqdefault.jpg', duration: '15 min' },
        scenario: 'Email from ceo@yourcompany-mail.com: "Urgently purchase 10 x £200 Amazon gift cards for a client gift and send the codes. Keep this quiet for now — it is a surprise."',
        question: 'What should you do?',
        options: [
          { text: 'Buy the gift cards — the CEO needs them urgently', correct: false, feedback: 'Incorrect. Gift card requests are the definitive sign of BEC fraud. The domain "yourcompany-mail.com" is not your company domain.' },
          { text: 'Call the CEO directly on their known work number before doing anything', correct: true, feedback: 'Correct. Phone verification on a known number is the only reliable confirmation for any financial request. The secrecy request is a major red flag.' },
          { text: 'Reply to the email asking for confirmation', correct: false, feedback: 'Incorrect. Replying to a fraudulent email continues the attack. The attacker will provide convincing additional detail.' },
          { text: 'Buy one gift card as a test', correct: false, feedback: 'Incorrect. Any purchase sends real money to the attacker. There is no safe test amount. Verify first always.' },
        ],
      },
      {
        id: 'sev3', title: 'Vishing — When Attackers Call', duration: '7 min',
        theory: [
          'Vishing (voice phishing) is particularly effective because humans are naturally trusting in conversation and feel social pressure to be helpful to someone on a call.',
          'Common pretexts: "I\'m from IT and need your password to fix an urgent system error" — legitimate IT never needs your password because they have admin access on their own side.',
          'Attackers research targets before calling — they will know your name, manager, current projects, and even the ticket number for a real ongoing issue you have raised.',
          'Caller ID can be completely spoofed — a call appearing from your IT department\'s exact number can be the attacker. Caller ID proves nothing about identity.',
          'The push back test: legitimate requesters accept verification delays gracefully. Attackers become impatient, escalate urgency, or try guilt-tripping when you ask to verify.',
        ],
        takeaway: 'Legitimate IT will NEVER ask for your password. If anyone calls asking for it — regardless of who they claim to be, regardless of what caller ID shows — the answer is always no, hang up, and report.',
        video: { title: 'Phone Phishing — Vishing Attacks Explained', channel: 'NetworkChuck', url: 'https://www.youtube.com/watch?v=lc7scxvKQOo', thumb: 'https://img.youtube.com/vi/lc7scxvKQOo/hqdefault.jpg', duration: '18 min' },
        scenario: '"Hi this is Dave from IT. We have detected unusual login activity on your account and need your current password to check the logs." Caller ID shows the IT department number.',
        question: 'What is the correct response?',
        options: [
          { text: 'Give the password — caller ID confirms it is IT', correct: false, feedback: 'Incorrect. Caller ID can be spoofed trivially. More importantly legitimate IT staff never need and never ask for your password.' },
          { text: 'Give username but refuse to give password', correct: false, feedback: 'Incorrect. You should not engage at all. Hang up and call IT directly using the number from the company directory.' },
          { text: 'Hang up and call IT directly using a number from the company directory', correct: true, feedback: 'Correct. Hang up and use a number you found independently. Also report the suspicious call — it may be part of a coordinated attack.' },
          { text: 'Ask them to email instead then provide the information', correct: false, feedback: 'Incorrect. This just moves the social engineering to email. No one should ever receive your password through any channel.' },
        ],
      },
      {
        id: 'sev4', title: 'OSINT — What Attackers Know About You', duration: '9 min',
        theory: [
          'Before attacking you an attacker may spend days building a detailed profile from public sources alone — without ever interacting with you or your organisation\'s systems.',
          'From LinkedIn: your full name, job title, employer, specific colleagues, technologies you use, projects you are working on, and career history — all publicly visible by default.',
          'From company websites and job postings: the software stack, team structure, internal processes, employee names, and email format — often inadvertently published.',
          'From social media: your location patterns, family members, upcoming travel, where you bank, what events you attend — information that makes pretexting calls highly convincing.',
          'Every piece of public information about you is a potential element in a social engineering attack. The more an attacker knows, the more convincingly they can impersonate trusted contacts.',
        ],
        takeaway: 'Google yourself and your company right now. Check what LinkedIn, social media, and your company\'s job postings reveal. Tighten privacy settings and think carefully before posting work-related information publicly.',
        video: { title: 'OSINT — What Hackers Know About You Before Attacking', channel: 'David Bombal', url: 'https://www.youtube.com/watch?v=qwA6MmbeGNo', thumb: 'https://img.youtube.com/vi/qwA6MmbeGNo/hqdefault.jpg', duration: '22 min' },
        scenario: 'A LinkedIn message from a "recruiter" compliments your specific recent project, mentions your manager by name, and asks you to complete a form with your work email, salary, and contact number.',
        question: 'What is the primary risk?',
        options: [
          { text: 'The recruiter might share your details with competitors', correct: false, feedback: 'Incorrect. The immediate risk is that this is a spear phishing attack using OSINT-gathered information to appear credible.' },
          { text: 'This is likely spear phishing using OSINT research — verify the recruiter and company independently before providing anything', correct: true, feedback: 'Correct. The specific references were gathered via OSINT to build credibility. Verify through LinkedIn\'s official profile and the company\'s actual website.' },
          { text: 'The form might contain a virus', correct: false, feedback: 'Possible but the more likely attack is credential and information harvesting via the form itself.' },
          { text: 'Too many specific details to be fake', correct: false, feedback: 'Incorrect. Specific details are the result of OSINT research. They make attacks convincing, not legitimate.' },
        ],
      },
      {
        id: 'sev5', title: 'Verification — Building It Into Every Decision', duration: '6 min',
        theory: [
          'The golden rule of verification: never use contact information provided by the person making the request to verify that person. Always find it independently.',
          'For email requests: look up the sender\'s official email on the company website and compare character by character. Do not reply to the suspect email to verify.',
          'For phone requests: hang up then call the organisation back using a number from their official website or a previous communication you initiated.',
          'For in-person requests: ask for ID, then call their organisation using a number from your own records to confirm they are who they say they are before granting any access.',
          'Verification is not rudeness — it is professional security practice. Any legitimate requester will understand, expect, and respect it without complaint.',
        ],
        takeaway: 'Build one rule into every unusual request you receive: find and use contact details you sourced independently. Anyone who pushes back on this process is almost certainly an attacker.',
        video: { title: 'Identity Verification in Security — Practical Guide', channel: 'Professor Messer', url: 'https://www.youtube.com/watch?v=ZXFYT-BG2So', thumb: 'https://img.youtube.com/vi/ZXFYT-BG2So/hqdefault.jpg', duration: '12 min' },
        scenario: 'A person arrives at reception in uniform with a clipboard claiming to be from your CCTV maintenance company and requesting access to the server room.',
        question: 'What is the correct process?',
        options: [
          { text: 'The uniform and clipboard look official — let them in', correct: false, feedback: 'Incorrect. Uniforms and clipboards are extremely easy to fake. This is a classic physical social engineering impersonation attack.' },
          { text: 'Ask for ID and if it looks real let them in', correct: false, feedback: 'Incorrect. ID can be forged. Call the CCTV company using a number from your own records — not any number they provide.' },
          { text: 'Ask them to wait, call the CCTV company on a number from your own records, only grant access after confirmation', correct: true, feedback: 'Correct. Independent verification through your own records is the only reliable method. A legitimate engineer will wait without complaint.' },
          { text: 'Escort them and stay present the entire time', correct: false, feedback: 'Incorrect. Supervision reduces but does not eliminate the risk. An unverified person should not access secure areas regardless.' },
        ],
      },
    ],
  },

  'Foundational Security Learner': {
    color: '#c084fc', bg: 'rgba(192,132,252,0.08)', border: 'rgba(192,132,252,0.25)', icon: '⛔',
    intro: 'Your assessment shows good password and phishing awareness but significant risk in how you handle data and files. These modules focus entirely on data responsibility — the area that most directly affects your organisation\'s compliance and legal exposure.',
    modules: [
      {
        id: 'ni1', title: 'Data Classification — What the Labels Actually Mean', duration: '7 min',
        theory: [
          'Data classification labels communicate the exact protection level a piece of data requires from everyone who handles it — not just the person who created it.',
          'PUBLIC: freely shareable with anyone inside or outside the organisation. Press releases, public pricing, job postings.',
          'INTERNAL: for employees only. Internal policies, meeting notes, project plans. Do not share externally without explicit approval.',
          'CONFIDENTIAL: sensitive business information. Financial reports, strategic plans, HR records. Restricted to those with a specific documented need to know.',
          'RESTRICTED or TOP SECRET: the highest sensitivity. Customer personal data, encryption keys, merger documents. Absolute minimum access, maximum protection controls required.',
        ],
        takeaway: 'When you are unsure of a file\'s classification always err upward — treat it as one level more sensitive than you think until you confirm otherwise. It is always safer to over-protect.',
        video: { title: 'Data Classification and Handling — Full Guide', channel: 'Professor Messer', url: 'https://www.youtube.com/watch?v=ZXFYT-BG2So', thumb: 'https://img.youtube.com/vi/ZXFYT-BG2So/hqdefault.jpg', duration: '14 min' },
        scenario: 'You need to share a Q4 financial report marked CONFIDENTIAL with an external accounting firm for an audit. A colleague says "Just email it — they are trustworthy accountants."',
        question: 'What is the correct method?',
        options: [
          { text: 'Email it as an attachment — accountants sign NDAs', correct: false, feedback: 'Incorrect. CONFIDENTIAL files must never transit unencrypted email regardless of who the recipient is. Email is not a secure channel.' },
          { text: 'Use the organisation\'s approved secure file transfer method with written authorisation first', correct: true, feedback: 'Correct. CONFIDENTIAL data must travel through approved secure channels with proper authorisation and an audit trail.' },
          { text: 'Upload it to a shared Google Drive folder', correct: false, feedback: 'Incorrect. Personal cloud storage is outside your organisation\'s security controls for CONFIDENTIAL data regardless of sharing settings.' },
          { text: 'Print it and hand it over — no digital trail', correct: false, feedback: 'Incorrect. Printed CONFIDENTIAL documents have their own strict handling requirements. Avoiding a digital trail is not the objective — proper handling is.' },
        ],
      },
      {
        id: 'ni2', title: 'USB Drives — A Physical Threat', duration: '7 min',
        theory: [
          'USB drives can execute malware automatically on insertion without you opening a single file — autorun attacks require no user interaction beyond plugging in the device.',
          'A USB drive found in a car park or meeting room is almost always a deliberate plant. Research shows 48% of people in controlled studies plugged in unknown USB drives they found out of curiosity.',
          'Rubber Ducky and similar devices look identical to regular USB drives but act as keyboards — typing thousands of malicious commands per minute the moment they are inserted.',
          'Data exfiltration via USB is one of the most common insider threat methods — copying sensitive files to a personal drive and physically removing them from the premises.',
          'Even charging cables are now a threat vector — O.MG cables look identical to standard phone cables but contain a wireless chip capable of executing remote commands.',
        ],
        takeaway: 'Never plug in a USB drive you did not personally purchase from a trusted retailer. If you find a USB device anywhere hand it to IT security without plugging it in — even out of curiosity.',
        video: { title: 'USB Drop Attacks — How They Work and How to Avoid Them', channel: 'NetworkChuck', url: 'https://www.youtube.com/watch?v=aEmXfmRN3Bw', thumb: 'https://img.youtube.com/vi/aEmXfmRN3Bw/hqdefault.jpg', duration: '16 min' },
        scenario: 'You find a USB drive in the office kitchen labelled "Salary Review 2024 — CONFIDENTIAL." You wonder if you should plug it in to find the owner and return it.',
        question: 'What should you do?',
        options: [
          { text: 'Plug it in briefly to see who it belongs to', correct: false, feedback: 'Incorrect. The label is engineered to trigger your curiosity. Plugging it in could immediately compromise your device and the network.' },
          { text: 'Leave it where you found it', correct: false, feedback: 'Incorrect. Someone else will plug it in. The correct action is to secure it and hand it to IT without connecting it to any device.' },
          { text: 'Hand it directly to IT security without plugging it in anywhere', correct: true, feedback: 'Correct. IT security can analyse it safely in a controlled environment. The enticing label is the attack vector.' },
          { text: 'Put it in a drawer in case the owner comes to find it', correct: false, feedback: 'Incorrect. It remains an active security risk in the drawer. IT security must investigate it properly.' },
        ],
      },
      {
        id: 'ni3', title: 'Why Personal Channels Cause Data Breaches', duration: '7 min',
        theory: [
          'Personal email, WhatsApp, personal cloud storage, and Telegram are not under your organisation\'s security controls — they have different encryption, retention, and access policies.',
          'When you send a CONFIDENTIAL file via personal email it is now stored on servers your organisation cannot audit, control, modify, or delete. It has permanently left your security perimeter.',
          'WhatsApp automatically backs up messages and attachments to Google Drive or iCloud — both completely outside your organisation\'s control and subject to legal discovery requests.',
          'GDPR Article 33 requires organisations to report personal data breaches to the supervisory authority within 72 hours. Using personal channels with personal data triggers this automatically.',
          'Personal email accounts have dramatically weaker security than corporate accounts — no advanced threat protection, no DLP scanning, no monitoring, no automatic expiry controls.',
        ],
        takeaway: 'The 2 minutes of convenience saved by using WhatsApp instead of the approved method could result in a GDPR-reportable breach, significant regulatory fines, and serious consequences for your career.',
        video: { title: 'Insider Threats and Data Leakage — The Real Risk', channel: 'HackerSploit', url: 'https://www.youtube.com/watch?v=gqhpbMYfbmE', thumb: 'https://img.youtube.com/vi/gqhpbMYfbmE/hqdefault.jpg', duration: '18 min' },
        scenario: 'Your work laptop is at home and a client urgently needs a contract document in 20 minutes. Your colleague suggests forwarding it to your personal Gmail to send it from there.',
        question: 'What should you do?',
        options: [
          { text: 'Forward to personal Gmail — the client urgently needs it', correct: false, feedback: 'Incorrect. This creates a GDPR-reportable data breach. The contract contains personal data that cannot legally transit personal email.' },
          { text: 'Access the company server via VPN and send from your work email', correct: true, feedback: 'Correct. VPN remote access keeps the file entirely within your organisation\'s security controls and maintains a proper audit trail.' },
          { text: 'Call the client to delay by 30 minutes', correct: false, feedback: 'While this avoids the breach, the better answer is VPN remote access — which is exactly what it exists for.' },
          { text: 'Upload to personal Dropbox and share the link', correct: false, feedback: 'Incorrect. Personal Dropbox has exactly the same problem as personal Gmail — it is outside your organisation\'s security perimeter.' },
        ],
      },
      {
        id: 'ni4', title: 'Clean Desk and Physical Security', duration: '6 min',
        theory: [
          'A clean desk policy requires that no sensitive documents, credentials, or confidential information is visible or accessible when you leave your workspace — even briefly.',
          'Screen locking is non-negotiable: Windows Win+L, Mac Cmd+Ctrl+Q. Every time you leave your desk, even for 30 seconds, without exception. One unlocked screen in the wrong hands causes a breach.',
          'Shoulder surfing — reading someone\'s screen over their shoulder — is a real documented attack in open offices, coffee shops, trains, and any public space.',
          'Tailgating is when an unauthorised person follows you through a secure door. Holding the door open for someone behind you is a security violation regardless of how rude refusing feels.',
          'Printed sensitive documents must be collected from the printer immediately — documents sitting in printer trays are one of the most common and easily overlooked sources of data exposure.',
        ],
        takeaway: 'Lock your screen the instant you leave your desk. Win+L or Cmd+Ctrl+Q. Build it into your muscle memory. It takes one second and it closes a significant physical security gap.',
        video: { title: 'Physical Security Fundamentals — Clean Desk and Beyond', channel: 'Professor Messer', url: 'https://www.youtube.com/watch?v=ZXFYT-BG2So', thumb: 'https://img.youtube.com/vi/ZXFYT-BG2So/hqdefault.jpg', duration: '11 min' },
        scenario: 'You are working from a coffee shop with a customer spreadsheet open on your screen. You need to get coffee from the counter — just 2 minutes away and you can see the table.',
        question: 'What should you do before stepping away?',
        options: [
          { text: 'It is only 2 minutes and you can see the table', correct: false, feedback: 'Incorrect. 2 minutes is enough to photograph your screen, copy files to a USB drive, or install a keylogger. You cannot guarantee continuous line of sight.' },
          { text: 'Lock the screen and take the laptop to the counter with you', correct: true, feedback: 'Correct. Lock the screen AND physically secure the device. Laptop theft happens in seconds in public spaces.' },
          { text: 'Lock the screen and leave the laptop on the table', correct: false, feedback: 'Better than unlocked but in public spaces your device can be physically stolen while locked. Take it with you.' },
          { text: 'Minimise the window so the data is not visible', correct: false, feedback: 'Incorrect. Minimising is not locking. One trackpad touch reveals your open files. Use Win+L or Cmd+Ctrl+Q.' },
        ],
      },
      {
        id: 'ni5', title: 'How to Report a Data Incident Correctly', duration: '6 min',
        theory: [
          'A data incident is any event where data may have been exposed, lost, or accessed by unauthorised parties — including accidental sends, lost devices, and unlocked screens in public.',
          'GDPR Article 33 requires notification to the supervisory authority within 72 hours of becoming aware of a breach involving personal data. The clock starts when you know, not when IT knows.',
          'The most damaging thing after a data incident is not the incident itself — it is concealment. Employees who self-report early are almost never disciplined. Those who hide incidents face serious consequences.',
          'When reporting document: exactly what happened, when it happened, what data was involved, who may have seen it, and what immediate action you took.',
          'If your device is lost or stolen report it immediately — IT can remotely wipe it before any data is accessed, but only if they know within the available window.',
        ],
        takeaway: 'Report data incidents immediately, even if you are uncertain whether it is serious. The right question is not "was this a breach?" — the right question is "could this have been a breach?" If yes, report it now.',
        video: { title: 'Data Breach Response — What To Do In The First Hour', channel: 'David Bombal', url: 'https://www.youtube.com/watch?v=qwA6MmbeGNo', thumb: 'https://img.youtube.com/vi/qwA6MmbeGNo/hqdefault.jpg', duration: '20 min' },
        scenario: 'You accidentally sent a spreadsheet containing 200 customer names and email addresses to the wrong external address. You notice 10 minutes later.',
        question: 'What is the correct immediate response?',
        options: [
          { text: 'Email the wrong recipient asking them to delete it', correct: false, feedback: 'Incorrect. While contacting them may be part of the response this must be reported to your data protection officer immediately as a potential GDPR breach.' },
          { text: 'Report to your data protection officer and IT security immediately and document exactly what happened', correct: true, feedback: 'Correct. This is a GDPR-reportable personal data breach. Immediate notification starts the 72-hour regulatory clock correctly.' },
          { text: 'Wait to see if the recipient replies — if not no harm done', correct: false, feedback: 'Incorrect. Silence from the recipient does not mean the data is safe. The breach must be reported regardless of what the recipient does.' },
          { text: 'Delete the sent email from outbox then report it', correct: false, feedback: 'Incorrect. Deleting the sent copy does not recall the already-delivered email. Do not alter any evidence — report immediately as-is.' },
        ],
      },
    ],
  },
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Training() {
  const { token, persona } = useGameStore()
  const navigate = useNavigate()

  const [activeModule, setActiveModule] = useState(0)
  const [section,      setSection]      = useState('learn')  // 'learn' | 'video' | 'quiz'
  const [selected,     setSelected]     = useState(null)
  const [answered,     setAnswered]     = useState(false)
  const [completed,    setCompleted]    = useState([])
  const [allDone,      setAllDone]      = useState(false)

  useEffect(() => { if (!token) navigate('/') }, [])

  const key     = persona || 'Credential Security Risk'
  const td      = TRAINING[key] || TRAINING['Credential Security Risk']
  const modules = td.modules
  const mod     = modules[activeModule]
  const progress = Math.round((completed.length / modules.length) * 100)
  const C = td.color; const BG = td.bg; const BD = td.border

  const handleAnswer = (idx) => { if (answered) return; setSelected(idx); setAnswered(true) }

  const handleNext = () => {
    if (section === 'learn') { setSection('video'); return }
    if (section === 'video') { setSection('quiz');  return }
    if (section === 'quiz') {
      const nc = [...completed, mod.id]
      setCompleted(nc)
      if (activeModule + 1 < modules.length) {
        setActiveModule(activeModule + 1)
        setSection('learn')
        setSelected(null)
        setAnswered(false)
      } else {
        setAllDone(true)
      }
    }
  }

  const canNext = section !== 'quiz' || answered

  // ── ALL DONE SCREEN ───────────────────────────────────────────────────────
  if (allDone) return (
    <div style={{ minHeight:'100vh', background:'#080c18', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'Plus Jakarta Sans',sans-serif", padding:'2rem' }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap')`}</style>
      <div style={{ maxWidth:460, width:'100%', background:'#0f1628', border:`0.5px solid ${BD}`, borderRadius:20, padding:40, textAlign:'center' }}>
        <div style={{ fontSize:56, marginBottom:16 }}>🎓</div>
        <div style={{ fontSize:9, color:C, letterSpacing:3, fontFamily:'JetBrains Mono,monospace', marginBottom:8 }}>TRAINING COMPLETE</div>
        <div style={{ fontSize:22, fontWeight:800, color:'#e2e8f0', marginBottom:8 }}>All 5 modules finished</div>
        <div style={{ fontSize:13, color:'#475569', marginBottom:6 }}>You completed the full training track for</div>
        <div style={{ fontSize:16, fontWeight:700, color:C, marginBottom:24 }}>{key}</div>
        <div style={{ background:BG, border:`0.5px solid ${BD}`, borderRadius:12, padding:16, marginBottom:28, fontSize:12, color:'#94a3b8', lineHeight:1.7 }}>
          Your progress has been recorded. Return to the dashboard and replay the assessment modules to see if your persona has changed after completing this training.
        </div>
        <button onClick={() => navigate('/post-assessment')}
          style={{ width:'100%', padding:14, background:C, color:'#030712', border:'none', borderRadius:12, fontWeight:700, cursor:'pointer', fontSize:14, fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
          Take Final Assessment →
        </button>
      </div>
    </div>
  )

  // ── MAIN TRAINING SCREEN ──────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', height:'100vh', background:'#080c18', fontFamily:"'Plus Jakarta Sans',sans-serif", color:'#e2e8f0', overflow:'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
        * { box-sizing:border-box }
        ::-webkit-scrollbar { width:4px } ::-webkit-scrollbar-thumb { background:#1a2744; border-radius:2px }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
        .opt { width:100%; text-align:left; border-radius:10px; padding:12px 16px; font-size:13px; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif; transition:all 0.15s; border:0.5px solid #1a2744; background:#0f1628; color:#94a3b8; }
        .opt:hover:not(:disabled) { border-color:${C}; color:#e2e8f0 }
        .opt:disabled { cursor:default }
        .nav-row { display:flex; align-items:flex-start; gap:10px; padding:10px 18px; cursor:default; border-left:2px solid transparent; transition:all 0.15s; }
        .nav-row.done { cursor:pointer } .nav-row.done:hover { background:rgba(255,255,255,0.03) }
        .nav-row.active { background:${BG}; border-left-color:${C} }
      `}</style>

      {/* ── SIDEBAR ────────────────────────────────────────────────────────── */}
      <div style={{ width:260, minWidth:260, background:'#060a14', borderRight:'0.5px solid #1a2744', display:'flex', flexDirection:'column' }}>

        {/* Persona header */}
        <div style={{ padding:'20px 18px 16px', borderBottom:'0.5px solid #1a2744' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:BG, border:`0.5px solid ${BD}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>{td.icon}</div>
            <div>
              <div style={{ fontSize:9, color:'#334155', letterSpacing:3, fontFamily:'JetBrains Mono,monospace' }}>TRAINING TRACK</div>
              <div style={{ fontSize:12, fontWeight:700, color:C, marginTop:2 }}>{key}</div>
            </div>
          </div>
          <div style={{ height:4, background:'#1a2744', borderRadius:99, overflow:'hidden' }}>
            <div style={{ width:`${progress}%`, height:'100%', background:C, borderRadius:99, transition:'width 0.5s' }}/>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:9, color:'#334155', marginTop:4, fontFamily:'JetBrains Mono,monospace' }}>
            <span>PROGRESS</span><span>{completed.length}/{modules.length} modules</span>
          </div>
        </div>

        {/* Module list */}
        <nav style={{ flex:1, overflowY:'auto', paddingTop:8 }}>
          {modules.map((m, i) => {
            const done = completed.includes(m.id)
            const cur  = i === activeModule
            return (
              <div key={m.id} className={`nav-row${done ? ' done' : ''} ${cur ? 'active' : ''}`}
                onClick={() => { if (done) { setActiveModule(i); setSection('learn'); setSelected(null); setAnswered(false) } }}>
                <div style={{ width:22, height:22, borderRadius:'50%', background:done?C:cur?`${C}33`:'#1a2744', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:done?'#030712':cur?C:'#334155', fontWeight:700, flexShrink:0, marginTop:1 }}>
                  {done ? '✓' : i + 1}
                </div>
                <div>
                  <div style={{ fontSize:11, fontWeight:600, color:cur?'#e2e8f0':done?'#64748b':'#475569', lineHeight:1.4 }}>{m.title}</div>
                  <div style={{ fontSize:9, color:'#334155', marginTop:2, fontFamily:'JetBrains Mono,monospace' }}>{m.duration}</div>
                </div>
              </div>
            )
          })}
        </nav>

        <div style={{ padding:'14px 18px', borderTop:'0.5px solid #1a2744' }}>
          <button onClick={() => navigate('/dashboard')}
            style={{ width:'100%', padding:8, background:'transparent', border:'0.5px solid #1a2744', color:'#475569', borderRadius:8, cursor:'pointer', fontSize:11, fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
            ← Back to Dashboard
          </button>
        </div>
      </div>

      {/* ── MAIN PANEL ────────────────────────────────────────────────────── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Top bar */}
        <div style={{ padding:'14px 28px', borderBottom:'0.5px solid #1a2744', background:'#060a14', display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
          <div>
            <div style={{ fontSize:9, color:'#334155', letterSpacing:2, fontFamily:'JetBrains Mono,monospace' }}>MODULE {activeModule+1} OF {modules.length}</div>
            <div style={{ fontSize:16, fontWeight:700, color:'#e2e8f0', marginTop:2 }}>{mod.title}</div>
          </div>
          <div style={{ display:'flex', gap:6 }}>
            {['learn','video','quiz'].map((s) => (
              <div key={s} style={{ padding:'5px 12px', borderRadius:6, fontSize:10, fontWeight:500, background:section===s?`${C}22`:'transparent', color:section===s?C:'#334155', border:`0.5px solid ${section===s?BD:'transparent'}`, fontFamily:'JetBrains Mono,monospace' }}>
                {s==='learn'?'📘 Learn':s==='video'?'🎥 Watch':'🧪 Quiz'}
              </div>
            ))}
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{ flex:1, overflowY:'auto', padding:'28px' }}>

          {/* ── LEARN ── */}
          {section === 'learn' && (
            <div style={{ maxWidth:720, animation:'fadeUp 0.3s ease' }}>
              <div style={{ background:BG, border:`0.5px solid ${BD}`, borderRadius:14, padding:'20px 24px', marginBottom:24 }}>
                <div style={{ fontSize:9, color:C, letterSpacing:3, fontFamily:'JetBrains Mono,monospace', marginBottom:8 }}>📘 LEARN</div>
                <div style={{ fontSize:18, fontWeight:700, color:'#e2e8f0' }}>{mod.title}</div>
                <div style={{ fontSize:12, color:'#64748b', marginTop:6, lineHeight:1.6 }}>{td.intro}</div>
              </div>

              <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:24 }}>
                {mod.theory.map((point, i) => (
                  <div key={i} style={{ display:'flex', gap:14, alignItems:'flex-start', background:'#0f1628', border:'0.5px solid #1a2744', borderRadius:12, padding:'16px 18px', animation:'fadeUp 0.3s ease', animationDelay:`${i*0.05}s`, animationFillMode:'both' }}>
                    <div style={{ width:26, height:26, borderRadius:8, background:BG, border:`0.5px solid ${BD}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:C, flexShrink:0, marginTop:1 }}>{i+1}</div>
                    <div style={{ fontSize:13, color:'#94a3b8', lineHeight:1.7 }}>{point}</div>
                  </div>
                ))}
              </div>

              <div style={{ background:'#0f2117', border:'0.5px solid #166534', borderRadius:12, padding:'16px 20px' }}>
                <div style={{ fontSize:9, color:'#22c55e', letterSpacing:3, fontFamily:'JetBrains Mono,monospace', marginBottom:6 }}>💡 KEY TAKEAWAY</div>
                <div style={{ fontSize:13, color:'#4ade80', lineHeight:1.7, fontWeight:500 }}>{mod.takeaway}</div>
              </div>
            </div>
          )}

          {/* ── VIDEO ── */}
          {section === 'video' && (
            <div style={{ maxWidth:720, animation:'fadeUp 0.3s ease' }}>
              <div style={{ background:BG, border:`0.5px solid ${BD}`, borderRadius:14, padding:'20px 24px', marginBottom:24 }}>
                <div style={{ fontSize:9, color:C, letterSpacing:3, fontFamily:'JetBrains Mono,monospace', marginBottom:8 }}>🎥 WATCH</div>
                <div style={{ fontSize:18, fontWeight:700, color:'#e2e8f0' }}>Recommended video for this module</div>
              </div>

              <div style={{ background:'#0f1628', border:'0.5px solid #1a2744', borderRadius:14, overflow:'hidden', marginBottom:20 }}>
                <div style={{ position:'relative', cursor:'pointer' }} onClick={() => window.open(mod.video.url, '_blank')}>
                  <img src={mod.video.thumb} alt={mod.video.title} style={{ width:'100%', display:'block', maxHeight:320, objectFit:'cover' }} onError={e => { e.target.style.display='none' }}/>
                  <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.45)' }}>
                    <div style={{ width:64, height:64, borderRadius:'50%', background:'rgba(255,0,0,0.9)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:26 }}>▶</div>
                  </div>
                </div>
                <div style={{ padding:'16px 20px' }}>
                  <div style={{ fontSize:14, fontWeight:700, color:'#e2e8f0', marginBottom:6 }}>{mod.video.title}</div>
                  <div style={{ display:'flex', gap:14, fontSize:11, color:'#475569', fontFamily:'JetBrains Mono,monospace', marginBottom:14 }}>
                    <span>📺 {mod.video.channel}</span><span>⏱ {mod.video.duration}</span>
                  </div>
                  <a href={mod.video.url} target='_blank' rel='noopener noreferrer'
                    style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'9px 18px', background:'#ff0000', color:'#fff', borderRadius:8, fontSize:12, fontWeight:700, textDecoration:'none', fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
                    ▶ Watch on YouTube
                  </a>
                </div>
              </div>

              <div style={{ background:'#111827', border:'0.5px solid #1a2744', borderRadius:12, padding:'14px 18px', fontSize:12, color:'#475569', lineHeight:1.6 }}>
                💡 Watch the video to reinforce the theory, then take the quiz to test your understanding before moving to the next module.
              </div>
            </div>
          )}

          {/* ── QUIZ ── */}
          {section === 'quiz' && (
            <div style={{ maxWidth:720, animation:'fadeUp 0.3s ease' }}>
              <div style={{ background:BG, border:`0.5px solid ${BD}`, borderRadius:14, padding:'20px 24px', marginBottom:24 }}>
                <div style={{ fontSize:9, color:C, letterSpacing:3, fontFamily:'JetBrains Mono,monospace', marginBottom:8 }}>🧪 SCENARIO QUIZ</div>
                <div style={{ fontSize:18, fontWeight:700, color:'#e2e8f0' }}>Apply what you have learned</div>
              </div>

              <div style={{ background:'#0f1628', border:'0.5px solid #1a2744', borderRadius:12, padding:'18px 20px', marginBottom:20 }}>
                <div style={{ fontSize:9, color:'#475569', letterSpacing:2, fontFamily:'JetBrains Mono,monospace', marginBottom:8 }}>SITUATION</div>
                <div style={{ fontSize:13, color:'#94a3b8', lineHeight:1.8 }}>{mod.scenario}</div>
              </div>

              <div style={{ fontSize:14, fontWeight:700, color:'#e2e8f0', marginBottom:14 }}>{mod.question}</div>

              <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:20 }}>
                {mod.options.map((opt, idx) => {
                  let border = '#1a2744', bg = '#0f1628', color = '#94a3b8'
                  if (answered) {
                    if (opt.correct)                        { border='#166534'; bg='#0f2117'; color='#4ade80' }
                    else if (idx === selected && !opt.correct) { border='#991b1b'; bg='#2d0a0a'; color='#f87171' }
                    else                                    { border='#1a2744'; bg='#070b14'; color='#334155' }
                  } else if (selected === idx) { border=C; bg=BG; color=C }
                  return (
                    <button key={idx} className='opt' onClick={() => handleAnswer(idx)} disabled={answered}
                      style={{ border:`0.5px solid ${border}`, background:bg, color }}>
                      <span style={{ fontFamily:'JetBrains Mono,monospace', fontSize:10, marginRight:10, opacity:0.5 }}>{String.fromCharCode(65+idx)}.</span>
                      {opt.text}
                    </button>
                  )
                })}
              </div>

              {answered && (
                <div style={{ background:mod.options[selected].correct?'#0f2117':'#2d0a0a', border:`0.5px solid ${mod.options[selected].correct?'#166534':'#991b1b'}`, borderRadius:12, padding:'16px 18px', animation:'fadeUp 0.3s ease' }}>
                  <div style={{ fontSize:13, fontWeight:700, color:mod.options[selected].correct?'#4ade80':'#f87171', marginBottom:6 }}>
                    {mod.options[selected].correct ? '✓ Correct!' : '✗ Not quite.'}
                  </div>
                  <div style={{ fontSize:12, color:mod.options[selected].correct?'#4ade80':'#f87171', lineHeight:1.7, opacity:0.85 }}>
                    {mod.options[selected].feedback}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom bar */}
        <div style={{ padding:'14px 28px', borderTop:'0.5px solid #1a2744', background:'#060a14', display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
          <div style={{ fontSize:11, color:'#334155', fontFamily:'JetBrains Mono,monospace' }}>
            {section==='learn' ? '📘 Read through the lesson then continue'
              : section==='video' ? '🎥 Watch the video then take the quiz'
              : answered ? '✓ Continue to the next module'
              : '❓ Answer the question to continue'}
          </div>
          <button onClick={handleNext} disabled={!canNext}
            style={{ padding:'11px 28px', background:canNext?C:'#1a2744', color:canNext?'#030712':'#334155', border:'none', borderRadius:10, fontWeight:700, cursor:canNext?'pointer':'not-allowed', fontSize:13, fontFamily:"'Plus Jakarta Sans',sans-serif", transition:'all 0.15s' }}>
            {section==='learn' ? 'Watch Video →'
              : section==='video' ? 'Take Quiz →'
              : activeModule+1 < modules.length ? 'Next Module →'
              : 'Complete Training ✓'}
          </button>
        </div>
      </div>
    </div>
  )
}
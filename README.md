# Voice GG's 🎙️

සම්පූර්ණයෙන්ම නොමිලේ Windows voice changer app එකක්. Account, ads, internet කිසිවක් ඕන නැහැ. ඔයාගේ හඬ PC එකෙන් එළියට යන්නේ නැහැ.

- Voices 118ක් (People / Fun / Scary) + ඔයාම හදලා save කරන voices
- Pitch, Voice size, Deep, Speed, Echo, Reverb, Noise gate, Added noise, 5-band Equalizer
- Live voice mode, record, audio import, text to voice (Windows speech engine)
- MP3 / WAV / M4A export
- Microphone, output device, sample rate තේරීම
- Shortcuts: `Ctrl+R` record, `Ctrl+L` live, `Ctrl+S` save (app window එක open/focus වෙලා තියෙද්දී)

## GitHub Actions වලින් exe එක හදාගන්න

1. https://github.com/new වලින් repository එකක් හදන්න (උදා: `voice-ggs`).
2. මේ zip එක extract කරන්න.
3. Repository page එකේ **uploading an existing file** ඔබලා, `voice-ggs` folder එක **ඇතුළේ තියෙන හැම දෙයක්ම** drag කරලා **Commit changes** ඔබන්න.
4. `.github/workflows/build.yml` file එක upload වුණාද බලන්න. නැත්නම් **Add file → Create new file** ඔබලා, නමට `.github/workflows/build.yml` type කරලා, ඒ file එකේ content එක paste කරන්න.
5. **Actions** tab → **Build Windows EXE** → run එක ඉවර වෙනකම් ඉන්න (run එකක් නැත්නම් **Run workflow** ඔබන්න).
6. Run එක open කරලා, පහළ **Artifacts** වලින් `VoiceGGs-exe` download කරන්න.
   - `VoiceGGs-Setup-1.0.0.exe` : install කරන version එක
   - `VoiceGGs-Portable-1.0.0.exe` : install නොකර කෙලින්ම run වෙන version එක

Exe එක code-sign කරලා නැති නිසා Windows SmartScreen warning එකක් එන්න පුළුවන්. ඔයාම build කරපු file එකක් නම් **More info → Run anyway** ඔබන්න.

## Discord / Games / Zoom වල "Voice GG's" mic එක විදියට තෝරන්න

App එකකට තනියම Windows microphone එකක් හදන්න බැහැ (ඒකට driver එකක් ඕන). ඒ නිසා නොමිලේ ලැබෙන **VB-CABLE** පාවිච්චි කරනවා.

1. https://vb-audio.com/Cable/ වලින් download කරලා, `VBCABLE_Setup_x64.exe` **Run as administrator** කරලා, PC එක restart කරන්න.
2. Voice GG's → **Settings → Output → CABLE Input** තෝරන්න.
3. **Settings → Microphone** එකට ඔයාගේ ඇත්ත mic එක තෝරන්න.
4. Windows Sound settings → **Recording** tab → **CABLE Output** → Properties → නම **Voice GG's** කියලා වෙනස් කරන්න.
5. Home එකේ **Live voice mode → On** කරන්න.
6. Discord (හෝ game එකේ) Input device එකට **Voice GG's** තෝරන්න.

Output එක CABLE Input වෙලා තියෙද්දී ඔයාට ඔයාගේ හඬ ඇහෙන්නේ නැහැ. Record කරලා play කරලා අහන්න නම් Output එක ආයෙ headphones වලට දාන්න.

## දැනගන්න ඕන දේවල්

- Voices හදන්නේ audio effects වලින්. කෙනෙක්ගේ හඬ copy කරන AI voice cloning නෙවෙයි.
- Live mode එකේ පොඩි delay එකක් (තත්පර 0.1ක් විතර) තියෙන්න පුළුවන්.
- Speed slider එක වැඩ කරන්නේ record/import කරපු audio වලට විතරයි.
- Text to voice එක Windows වල install වෙලා තියෙන voices පාවිච්චි කරනවා (සාමාන්‍යයෙන් English).

## Developer

```
npm ci
npx install-electron
npm start
```

අලුත් voice එකක් දාන්න `src/voices.js` එකට line එකක් එකතු කරන්න.

Third-party: lamejs (LGPL-3.0), mp4-muxer (MIT), Inter සහ Space Grotesk fonts (OFL-1.1).

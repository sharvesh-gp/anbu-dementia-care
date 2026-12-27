# Using Anbu with Grandma, in real life

Who does what, in plain steps. (Tamil version below.)

## What you need

| Item | Who | Notes |
|---|---|---|
| A Bee wearable (Frontier or Eclipse) | Grandma wears it | Turn it on with the button; the light shows it is listening |
| The Bee app on a phone with **Developer Mode** | Whoever manages Bee | Developer Mode is documented for **iPhone**. On Android it is not available yet (we asked Bee support). Until then, borrow an iPhone once for step 2 |
| A laptop that stays on most of the day | The family member who sets it up | Runs the Anbu–Bee connector every 15 minutes. Mac now; Windows later |
| A phone or tablet for Grandma | Grandma | Opens Anbu's **Ask** page. A tablet on a stand in her room works best |
| Phones for the family | Children, grandchildren | Anbu's **Family** page shows Grandma's day |

## One-time setup (about 30 minutes)

1. **Agree as a family.** Tell Grandma in Tamil that she wears Bee so Anbu can remind her about her day, and that she can switch it off any time. The family member responsible for her agrees. Switch Bee off for bathing, dressing and doctor visits.
2. **Bee:** install the Bee app, sign in, turn on Developer Mode (Settings → tap *Version* 5 times).
3. **Anbu:** open the Anbu link (after it is published), create the family account (e.g. Meena's), choose தமிழ், set the name to **பாட்டி / Grandma**.
4. **Bee page in Anbu:** complete the household agreement (four ticks and the responsible person's name).
5. **Family page in Anbu:** create the care circle, send the 8-letter code to siblings, switch on **daily update** (only the circle owner can), add the "Call family" phone number.
6. **Laptop:**
   ```bash
   npm install -g @beeai/cli
   bee login                       # approve on the phone
   git clone <anbu repo> && cd anbu && npm ci
   ./scripts/install-connector.sh meena@example.com <backend URL> <publishable key> பாட்டி
   ```
   It asks for the Anbu password once and keeps it in the Mac Keychain. From then on it runs by itself every 15 minutes (`~/.anbu/connector.log` shows what it did).
7. **Grandma's tablet:** open Anbu, sign in with the family account, open **Ask** (🐝 in the bottom menu), and add it to the home screen.

## A normal day

| Time | What happens |
|---|---|
| Morning | Grandma puts on Bee. She talks with Ravi on the phone and has breakfast. |
| Every 15 min | The laptop connector checks Bee for finished conversations, sends capped transcripts to Amazon Bedrock / AgentCore for processing, and stores only short notes ("Ravi will visit on Sunday morning") and two-line moments. The transcript itself is never stored. |
| Any time | Grandma taps the big button and asks, in Tamil: *"யார் என்னைப் பார்க்க வராங்க?"* Anbu answers aloud, with when it was said. |
| If she asks about tablets, money or feels unwell | Anbu does **not** guess: "check your pill box / never share OTP / call 112", with a big call button. |
| Evening | Ravi in Chennai opens **Family** and reads *Grandma's day*: calls, plans, meals, outings, mood. |
| Caregiver's moment | If Bee heard a hard moment ("You took my money!"), the caregiver sees it on **Today** and can practise a calmer reply. |

## Delays and limits to know
- Notes appear **after a conversation ends** and the next connector run (usually within 15–30 minutes), not instantly.
- If the laptop is asleep, nothing is updated; it catches up when it wakes (Bee keeps 7 days of changes).
- Grandma's answers come only from what Bee heard in the last 14 days. If Bee did not hear it, Anbu says it doesn't remember.
- Tamil read-aloud uses the tablet's own Tamil voice; check it is installed (Android: Settings → Text-to-speech → Google, Tamil).
- Not a medical device. Medicines and health stay with the family and the doctor.

## Turning it off
- Grandma: press the Bee button (light off).
- Family: Anbu → Bee → **Stop using Bee** (new notes stop at once). Family → untick daily update.
- Laptop: `./scripts/install-connector.sh --uninstall`.
- Everything: Anbu → Settings → **Delete my account**.

---

# பாட்டியுடன் அன்புவைப் பயன்படுத்துவது எப்படி

## தேவையானவை
- **Bee அணிகலன்:** பாட்டி அணிவார். பொத்தானை அழுத்தினால் ஒளி எரியும் = கேட்கிறது.
- **Bee செயலி, Developer Mode உடன்:** இப்போது iPhone-இல் மட்டும் ஆவணப்படுத்தப்பட்டுள்ளது. Android-க்கு இன்னும் இல்லை; ஒருமுறை iPhone கடன் வாங்கலாம்.
- **பெரும்பாலும் இயங்கும் laptop:** 15 நிமிடத்துக்கு ஒருமுறை இணைப்பி இயங்கும்.
- **பாட்டிக்கு ஒரு phone அல்லது tablet:** அன்புவின் **கேள்** பக்கம்.
- **குடும்பத்தினரின் phones:** **குடும்பம்** பக்கத்தில் பாட்டியின் நாள்.

## ஒருமுறை அமைப்பு
1. **குடும்பமாக ஒப்புக்கொள்ளுங்கள்.** பாட்டியிடம் தமிழில் சொல்லுங்கள். அவர் வேண்டாம் என்றால் நிறுத்துங்கள். குளியல், உடை மாற்றுதல், மருத்துவர் சந்திப்பில் Bee-ஐ அணையுங்கள்.
2. **Bee:** செயலியில் Developer Mode (Settings → Version-ஐ 5 முறை தட்டவும்).
3. **அன்பு:** குடும்பக் கணக்கு, மொழி தமிழ், பெயர் **பாட்டி**.
4. **Bee பக்கம்:** குடும்ப ஒப்புதல் (நான்கு டிக், பொறுப்பானவர் பெயர்).
5. **குடும்பம் பக்கம்:** வட்டம் உருவாக்கி, 8 எழுத்து குறியீட்டை அனுப்புங்கள்; தினசரி தகவலை இயக்குங்கள்; அழைப்பு எண் சேர்க்கவும்.
6. **Laptop:** `bee login`, பிறகு `./scripts/install-connector.sh ...` (மேலே ஆங்கிலப் பகுதியில் உள்ளது).
7. **பாட்டியின் tablet:** **கேள்** பக்கத்தை home screen-இல் சேர்க்கவும்.

## ஒரு நாள்
- காலை: பாட்டி Bee அணிகிறார், ரவியுடன் பேசுகிறார்.
- ஒவ்வொரு 15 நிமிடமும்: laptop உரையாடல்களை செயலாக்கத்திற்கு Amazon Bedrock / AgentCore-க்கு அனுப்பி, சிறு குறிப்புகளையும் இரண்டு வரித் தருணங்களையும் மட்டும் சேமிக்கிறது (முழு உரையாடல் சேமிக்கப்படாது).
- எப்போதும்: பாட்டி பெரிய பொத்தானை அழுத்தி *"யார் என்னைப் பார்க்க வராங்க?"* என்று கேட்கலாம்; அன்பு, எப்போது சொல்லப்பட்டது என்றும் சேர்த்துச் சொல்லும்.
- மாத்திரை, பணம், உடல்நலம்: அன்பு ஊகிக்காது; பாதுகாப்பான பதில், அழைப்பு பொத்தான்.
- மாலை: சென்னையில் உள்ள ரவி **பாட்டியின் நாள்** படிக்கிறார்.

## நிறுத்த
- பாட்டி: Bee பொத்தான் (ஒளி அணையும்).
- குடும்பம்: அன்பு → Bee → **Bee பயன்பாட்டை நிறுத்து**.
- அனைத்தும்: அமைப்புகள் → **என் கணக்கையும் எல்லா தரவையும் நீக்கு**.

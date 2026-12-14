# จับมือ AI · แอปที่ทำในคลิป

แอปทุกตัวในนี้ AI เขียนให้ทั้งหมดจาก prompt เดียว ไม่ได้แก้โค้ดเอง กดลิงก์เล่นได้เลย หรือ copy prompt ไปลองทำเองก็ได้

📲 ทุกแอปติดตั้งลงมือถือได้เหมือนแอปจริง (มีไอคอน เปิดเต็มจอ ใช้ตอนไม่มีเน็ตได้หลังเปิดครั้งแรก)
- iPhone: เปิดลิงก์ใน Safari → ปุ่มแชร์ → เพิ่มไปยังหน้าจอโฮม
- Android: เปิดลิงก์ใน Chrome → เมนู ⋮ → ติดตั้งแอป (หรือ เพิ่มลงในหน้าจอหลัก)

ไอคอน, `manifest.webmanifest` และ `sw.js` ของแต่ละแอปเพิ่มทีหลังเพื่อให้ติดตั้งได้ ส่วนโค้ดแอปเหมือนที่ AI เขียนทุกอย่าง

| คลิป | ลองเล่น | โค้ด | prompt |
|---|---|---|---|
| จับมือทำแอป ตอน 1: นาฬิกาแปรงฟันให้ลูก 🪥 (Gemini Canvas) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/brush/) | [brush/index.html](brush/index.html) | [brush/prompt.txt](brush/prompt.txt) |
| จับมือทำแอป ตอน 2: กระปุกออมเงินให้ลูก 🐷 (Gemini Canvas) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/piggy/) | [piggy/index.html](piggy/index.html) | [piggy/prompt.txt](piggy/prompt.txt) |
| จับมือทำแอป ตอน 3: ตารางงานบ้านสะสมดาวให้ลูก ⭐ (Gemini Canvas) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/chores/) | [chores/index.html](chores/index.html) | [chores/prompt.txt](chores/prompt.txt) |
| จับมือทำแอป ตอน 4: ส่งสลิปให้ AI สรุปรายจ่ายเดือนนี้ 🧾 (Gemini Canvas · สลิปตัวอย่างใน [slips/samples](slips/samples)) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/slips/) | [slips/index.html](slips/index.html) | [slips/prompt.txt](slips/prompt.txt) |
| จับมือทำแอป ตอน 5: แอปเตือนพ่อแม่กินยา 💊 (Gemini Canvas) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/meds/) | [meds/index.html](meds/index.html) | [meds/prompt.txt](meds/prompt.txt) |
| จับมือทำแอป ตอน 6: แอปเก็บใบเสร็จลดหย่อนภาษี 🧾 (Gemini Canvas · ใบเสร็จในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/receipts/) | [receipts/index.html](receipts/index.html) | [receipts/prompt.txt](receipts/prompt.txt) |
| จับมือทำแอป ตอน 7: แอปหารค่าทริปกับเพื่อน 🧳 (Gemini Canvas · ชื่อเพื่อนในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/trip/) | [trip/index.html](trip/index.html) | [trip/prompt.txt](trip/prompt.txt) |
| จับมือทำแอป ตอน 8: แอปจดความดัน 🩺 (Gemini Canvas · ถ่ายรูปหน้าจอเครื่องวัดให้ AI อ่านค่า · รูปและตัวเลขเป็นตัวอย่าง ไม่ใช่การวินิจฉัย) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/bp/) | [bp/index.html](bp/index.html) | [bp/prompt.txt](bp/prompt.txt) · [รูปตัวอย่าง](bp/sample-photos) |
| จับมือทำแอป ตอน 9: แอปตารางเรียนลูก 🎒 (Gemini Canvas · ถ่ายรูปตารางเรียนให้ AI อ่าน · ตารางในคลิปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/timetable/) | [timetable/index.html](timetable/index.html) | [timetable/prompt.txt](timetable/prompt.txt) · [รูปตัวอย่าง](timetable/sample-photos) |
| จับมือทำแอป ตอน 10: แอปบิลค่าน้ำค่าไฟ ⚡💧 (Gemini Canvas · ข้อมูลและตัวเลขในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/bills/) | [bills/index.html](bills/index.html) | [bills/prompt.txt](bills/prompt.txt) |
| จับมือทำแอป ตอน 11: แอปนับแคลอรี่ (Gemini Canvas · ข้อมูลและตัวเลขในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/cal/) | [cal/index.html](cal/index.html) | [cal/prompt.txt](cal/prompt.txt) |
| จับมือทำแอป ตอนพิเศษ: แอปนับแคลอรี่ + ปุ่มสำรอง/กู้คืนข้อมูล 💾 (Gemini Canvas · ตัวเลขในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/calbackup/) | [calbackup/index.html](calbackup/index.html) | [calbackup/prompt.txt](calbackup/prompt.txt) |
| จับมือทำแอป ตามคำขอ: แอปเก็บคะแนนนักเรียน 📝 (Gemini Canvas · ชื่อและคะแนนในแอปเป็นตัวอย่างสมมติ) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/scores/) | [scores/index.html](scores/index.html) | [scores/prompt.txt](scores/prompt.txt) |
| จับมือทำแอป ตอน 13: แอปเตือนวันหมดอายุ ⏰ (Gemini Canvas · รายการและวันที่ในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/expiry/) | [expiry/index.html](expiry/index.html) | [expiry/prompt.txt](expiry/prompt.txt) |
| จับมือทำแอป ตอน 15: แอปจดค่าน้ำมัน ⛽ (Gemini Canvas · ตัวเลขในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/fuel/) | [fuel/index.html](fuel/index.html) | [fuel/prompt.txt](fuel/prompt.txt) |
| จับมือทำแอป ตอนพิเศษวันลอยกระทง: แอปลอยกระทง 🪷 (Gemini Canvas · มีเสียงประกอบ กดเปิดเสียงก่อน) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/kratong/) | [kratong/index.html](kratong/index.html) | [kratong/prompt.txt](kratong/prompt.txt) |
| จับมือทำแอป ตอน 16: แอปจดมิเตอร์น้ำ 💧 (Gemini Canvas · เลขมิเตอร์ในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/meter/) | [meter/index.html](meter/index.html) | [meter/prompt.txt](meter/prompt.txt) |
| จับมือทำแอป ตามคำขอ: แอปรถมาหรือยัง 🚌 ดูรถเมล์/สองแถวแบบสด (มีหน้าคนขับ + ผู้ดูแล · ต้อง deploy บน Vercel วิธีอยู่ใน [bus/README.md](bus/README.md)) | [ดูตัวอย่าง](https://jabmue-bus.vercel.app/demo) · [เล่นเลย](https://jabmue-bus.vercel.app) · [วิธีใช้](https://jabmue-bus.vercel.app/help) | [bus/](bus/) · [เบื้องหลัง](bus/BUILD-STORY.md) | [bus/prompt.txt](bus/prompt.txt) |
| จับมือทำแอป ตอน 17: วันนี้กินอะไรดี? วงล้อสุ่มเมนู 🍽️ (Gemini Canvas · เมนูในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/food/) | [food/index.html](food/index.html) | [food/prompt.txt](food/prompt.txt) |
| จับมือทำแอป ตอน 18: การ์ดวันพ่อ 👔 (Gemini Canvas) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/dadcard/) | [dadcard/index.html](dadcard/index.html) | [dadcard/prompt.txt](dadcard/prompt.txt) |
| จับมือทำแอป ตอน 19: สุ่มคู่แลกของขวัญปีใหม่ 🎁 (Gemini Canvas · ชื่อในแอปเป็นตัวอย่าง) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/giftdraw/) | [giftdraw/index.html](giftdraw/index.html) | [giftdraw/prompt.txt](giftdraw/prompt.txt) |
| จับมือทำ ตอน 3: เกมทายศัพท์ภาษาอังกฤษให้ลูก 🎮 | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/word-game/) | [word-game/index.html](word-game/index.html) | [word-game/prompt.txt](word-game/prompt.txt) |
| จับมือทำ ตอน 4: แอปจดค่าไฟบ้าน ⚡ | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/electric/) | [electric/index.html](electric/index.html) | [electric/prompt.txt](electric/prompt.txt) |
| จับมือทำแอป ตอน 20: เกมใบ้คำ 🎉 (Gemini Canvas) | [เล่นเลย](https://jabmueai.github.io/jabmue-apps/words/) | [words/index.html](words/index.html) | [words/prompt.txt](words/prompt.txt) |
| จับมือทำแอป ตอน 21: ตารางเวรบอกเวลาเข้างาน 📅 (Gemini Canvas · ข้อมูลเวรเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ) | [เล่นเลย (Gemini)](https://share.gemini.google/ChieTYgY6Sj0) | [shift/index.html](shift/index.html) | [shift/prompt.txt](shift/prompt.txt) |
| จับมือทำแอป ตอน 22: จดรายจ่ายรายวัน 💸 (Gemini Canvas · ข้อมูลในแอปเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ) | [เล่นเลย (Gemini)](https://share.gemini.google/9hukQ2W1O7Yn) | [expense/index.html](expense/index.html) | [expense/prompt.txt](expense/prompt.txt) |
| จับมือทำแอป ตอน 23: ตารางจองคิวร้าน 📒 (Gemini Canvas · ชื่อลูกค้าในแอปเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ) | [เล่นเลย (Gemini)](https://share.gemini.google/pbbYqe4VnZ5Z) | [appointments/index.html](appointments/index.html) | [appointments/prompt.txt](appointments/prompt.txt) |
| จับมือทำแอป ตอน 24: รายการซื้อของและเมนูสัปดาห์ 🛒 (Gemini Canvas · ข้อมูลในแอปเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ) | [เล่นเลย (Gemini)](https://share.gemini.google/l0qWNiZdr1Sl) | [shopping/index.html](shopping/index.html) | [shopping/prompt.txt](shopping/prompt.txt) |
| จับมือทำแอป ตอน 25: ค่าเรียนรายเดือน 🧮 (Gemini Canvas · ข้อมูลในแอปเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ) | [เล่นเลย (Gemini)](https://share.gemini.google/LOeb95jsrm3A) | [tuition/index.html](tuition/index.html) | [tuition/prompt.txt](tuition/prompt.txt) |
| จับมือทำแอป ตอน 26: จดวันหมดประกันของใช้ 🛡️ (Gemini Canvas · ข้อมูลในแอปเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ) | [เล่นเลย (Gemini)](https://share.gemini.google/XL1w4xBy3IeX) | [warranty/index.html](warranty/index.html) | [warranty/prompt.txt](warranty/prompt.txt) |
| จับมือทำแอป ตอน 27: จดของกินหมดอายุ ถ่ายรูปให้ AI ช่วยอ่าน 🥫 (Gemini Canvas · ข้อมูลในแอปเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ · ปุ่มถ่ายรูปใช้ได้เฉพาะเมื่อเปิดจาก Gemini และ AI อ่านผิดได้ · ไม่มีแจ้งเตือนมือถือ) | [เล่นเลย (Gemini)](https://share.gemini.google/eiIFHYX0ySBI) | [foodexpiry/index.html](foodexpiry/index.html) | [foodexpiry/prompt.txt](foodexpiry/prompt.txt) |
| จับมือทำแอป ตอน 28: จดนัดประชุม ลงปฏิทินมือถือ 📅 (Gemini Canvas · ข้อมูลในแอปเป็นตัวอย่าง · เปิดเล่นผ่านลิงก์แชร์ของ Gemini ต้องล็อกอิน Google ข้อมูลเก็บในบัญชีของคุณ · แอปเตือนเองไม่ได้ ปุ่มเพิ่มลงปฏิทิน iPhone ทดสอบเบื้องต้น Android ยังไม่นิ่ง ตรวจนัดในปฏิทินทุกครั้ง) | [เล่นเลย (Gemini)](https://share.gemini.google/WPvP4o5T8ZjN) | [meetings/index.html](meetings/index.html) | [meetings/prompt.txt](meetings/prompt.txt) |
| เครื่องคำนวณภาษีเงินได้บุคคลธรรมดา ปีภาษี 2569 🧾 (มนุษย์เงินเดือน · ประมาณการเท่านั้น ไม่ใช่คำแนะนำภาษี · ตัวเลขตรวจแล้วกับเอกสารกรมสรรพากร ดูข้อจำกัดในหน้า) | [เปิดใช้งาน](https://jabmueai.github.io/jabmue-apps/tax/) | [tax/index.html](tax/index.html) | [tax/rules.md](tax/rules.md) (ที่มาของตัวเลข) |
| สมุดภาษี 2569 📒 (จดรายได้และค่าลดหย่อนตลอดปี ดูสิทธิที่เหลือและภาษีที่ลดลง · ประมาณการ ยังไม่ผ่านผู้เชี่ยวชาญภาษี ทดสอบเบื้องต้นจากการจำลองหน้าจอ) | [เปิดใช้งาน](https://jabmueai.github.io/jabmue-apps/taxbook/) | [taxbook/index.html](taxbook/index.html) | [taxbook/rules.md](taxbook/rules.md) (ที่มาของตัวเลข) |

แอปที่กดเล่นจากลิงก์ในนี้ (index.html) เก็บข้อมูลไว้ในเครื่องของคนเล่นเท่านั้น (localStorage) ไม่ส่งไปที่ไหน (ยกเว้นแอปรถมาหรือยัง ที่ต้องส่งตำแหน่งรถผ่านเซิร์ฟเวอร์)

💾 prompt.txt ของแอปที่ต้องจดข้อมูลอัปเดตเป็นแบบใหม่แล้ว: เอา prompt ไปทำใน Gemini Canvas แล้วเปิดจากลิงก์แชร์ของ Gemini ข้อมูลจะเก็บในบัญชี Google ของคุณเอง (ฐานข้อมูลส่วนตัวของ Gemini คนอื่นที่เปิดลิงก์เดียวกันมองไม่เห็น) ปิดแล้วเปิดใหม่ข้อมูลยังอยู่ ส่วน index.html ในนี้ยังเป็นแอปที่ทำจาก prompt เดิม

ทำได้จริง ทำตามได้ทุกคน 🤝 · YouTube [@jabmueai](https://www.youtube.com/@jabmueai) · TikTok [@jabmue.ai](https://www.tiktok.com/@jabmue.ai) · [Facebook](https://www.facebook.com/profile.php?id=61596056038143)

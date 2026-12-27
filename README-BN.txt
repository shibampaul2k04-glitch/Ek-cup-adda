EK CUP ADDA — PIN LOGIN + ONLINE MENU

এই সংস্করণে Phone OTP নেই। Admin PIN সার্ভারের ADMIN_PIN environment variable-এ থাকবে।
ডিফল্ট PIN হিসেবে 2468 সেট করুন। HTML/JavaScript-এর মধ্যে PIN রাখা হয়নি।

গুরুত্বপূর্ণ: এটি শুধু static Vercel Drop হিসেবে deploy করলে API কাজ করবে না। Vercel project-এ এই পুরো folder deploy করতে হবে, যাতে /api/menu.js serverless function চলে।

Vercel Environment Variables (Project Settings > Environment Variables):
1) ADMIN_PIN = 2468
2) FIREBASE_SERVICE_ACCOUNT_JSON = Firebase service account JSON-এর সম্পূর্ণ এক লাইনের JSON

সতর্কতা: Service account JSON কখনও ওয়েবসাইটে, HTML-এ, GitHub public repository-তে বা ChatGPT-তে পাঠাবেন না। শুধু Vercel-এর Environment Variables-এ নিজে বসাবেন।

Firebase:
- Firestore database আগে তৈরি থাকতে হবে।
- Authentication / Phone OTP enable করার প্রয়োজন নেই।
- Firestore Rules-এ client-side read/write বন্ধ রাখুন; API Firebase Admin SDK দিয়ে সার্ভার থেকে কাজ করে:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}

- Firebase Console > Project settings > Service accounts থেকে private key JSON তৈরি করুন। এটি গোপন রাখুন এবং শুধু Vercel env variable-এ যোগ করুন।
- Firebase project-এর Firestore ব্যবহার free quota-র মধ্যে থাকলে খরচ নাও হতে পারে; তবে Firebase/Google-এর quota ও pricing পরিবর্তনশীল, তাই billing/payment যোগ না করেও free quota সীমা যাচাই করুন।

Deploy করার পরে /api/menu endpoint চালু থাকতে হবে। Admin PIN দিয়ে unlock করে item add/edit/delete করলে online Firestore-এ save হবে।
